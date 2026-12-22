// The sixteen systems: how each one moves between states, how the hackers pick the next one, and how you
// contain and restore them.
//
//   ok --probe--> probed --fall (timer)--> compromised
//                   |                          |
//                 block (contain 1.5 s)      isolate (contain 4 s)
//                   v                          v
//                   ok    <----restore----  isolated (after 40 s)
import { CONTAIN_LABELS } from '../../../content/incident'
import type { GameState, NodeState, SystemNode, Toast } from '../../types'
import { canUse, emit, isLookingAt } from '../../util'
import { chance, pick, randRange } from '../../rng'
import { recordWork } from '../job'
import { addAlert, incidentToast } from './alerts'
import { INCIDENT_TUNING as T } from './tuning'

type Move = 'probe' | 'fall' | 'block' | 'isolate' | 'restore'

interface MoveDef {
  from: NodeState
  to: NodeState
  timer: () => number // the node's timer once it lands
  say: 'probed' | 'compromised' | 'blocked' | 'isolated' | 'restored' // its SOC line and toast
  tone: Toast['tone']
  event?: 'nodeProbed' | 'nodeCompromised' | 'nodeContained'
  work?: 'handled' | 'missed' // how it counts toward today's grade (the breach counts there and nowhere else)
}

const MOVES: Record<Move, MoveDef> = {
  probe: { from: 'ok', to: 'probed', timer: () => T.probeWindowSec, say: 'probed', tone: 'info', event: 'nodeProbed' },
  fall: { from: 'probed', to: 'compromised', timer: () => 0, say: 'compromised', tone: 'bad', event: 'nodeCompromised', work: 'missed' },
  block: { from: 'probed', to: 'ok', timer: () => 0, say: 'blocked', tone: 'good', event: 'nodeContained', work: 'handled' },
  isolate: { from: 'compromised', to: 'isolated', timer: () => T.restoreDelaySec, say: 'isolated', tone: 'good', event: 'nodeContained', work: 'handled' },
  restore: { from: 'isolated', to: 'ok', timer: () => 0, say: 'restored', tone: 'info' },
}

// What holding a containment does, by the node's state. States missing here have nothing to contain.
const CONTAIN: Partial<Record<NodeState, { move: Move; sec: () => number; labels: string[] }>> = {
  probed: { move: 'block', sec: () => T.containProbedSec, labels: CONTAIN_LABELS.probed },
  compromised: { move: 'isolate', sec: () => T.containCompromisedSec, labels: CONTAIN_LABELS.compromised },
}

/** Apply a move to a node in its `from` state, with everything the player sees. False when it does not apply. */
function move(s: GameState, node: SystemNode, m: Move): boolean {
  const def = MOVES[m]
  if (node.state !== def.from) return false
  // (user, 2026-11-27) Response time is the grade: a probe blocked with its whole window left counts as a whole
  // item, one blocked at the last second as half.
  const weight = m === 'block' ? 0.5 + 0.5 * Math.min(1, Math.max(0, node.timer / T.probeWindowSec)) : 1
  node.state = def.to
  node.timer = def.timer()
  if (def.event) emit(s, { type: def.event, nodeId: node.id })
  if (def.event === 'nodeContained') s.stats.nodesContained += 1
  if (def.work) recordWork(s, def.work, weight)
  addAlert(s, def.say, node)
  incidentToast(s, def.say, def.tone, node)
  return true
}

export function findNode(s: GameState, nodeId: string): SystemNode | undefined {
  return s.incident.nodes.find((n) => n.id === nodeId)
}
export function countNodes(s: GameState, state: NodeState): number {
  let n = 0
  for (const node of s.incident.nodes) if (node.state === state) n++
  return n
}

// ---------- probing and spread ----------

function neighbours(nodes: SystemNode[], i: number): SystemNode[] {
  const cols = T.socColumns
  const out: SystemNode[] = []
  if (i % cols > 0) out.push(nodes[i - 1]!)
  if (i % cols < cols - 1 && i + 1 < nodes.length) out.push(nodes[i + 1]!)
  if (i - cols >= 0) out.push(nodes[i - cols]!)
  if (i + cols < nodes.length) out.push(nodes[i + cols]!)
  return out
}

/** The next system to probe: usually next to one already compromised (lateral movement), else any ok one. */
function probeTarget(s: GameState): SystemNode | null {
  const nodes = s.incident.nodes
  const ok = nodes.filter((n) => n.state === 'ok')
  if (ok.length === 0) return null
  const lateral = nodes.filter((n, i) => n.state === 'ok' && neighbours(nodes, i).some((m) => m.state === 'compromised'))
  if (lateral.length > 0 && chance(s, T.lateralChance)) return pick(s, lateral)
  return pick(s, ok)
}

/** Probe one ok system now. Nothing happens when every system is already hot or offline. */
export function probe(s: GameState): void {
  const target = probeTarget(s)
  if (target) move(s, target, 'probe')
}

/** Hacker seconds until the next probe: faster by stage, by mods.probeRate, by every compromised system, and by
 * every day the breach has been running, up to T.maxDailySpeedup. */
export function probeInterval(s: GameState): number {
  const [lo, hi] = T.probeIntervalSec
  const stage = T.stageProbeSpeed[Math.min(s.incident.stage, T.stageProbeSpeed.length - 1)]!
  const spread = 1 + T.spreadSpeedPerCompromised * countNodes(s, 'compromised')
  const days = 1 + Math.min(T.maxDailySpeedup, T.dailyProbeSpeedup * Math.max(0, s.clock.day - T.startDay))
  return randRange(s, lo, hi) / Math.max(0.05, stage * s.mods.probeRate * spread * days)
}

// ---------- node timers ----------

/** Probed systems run out of time at hacker speed; the one you are containing holds still. */
export function tickNodes(s: GameState, dt: number, speed: number): void {
  const holding = s.incident.containing?.nodeId
  for (const node of s.incident.nodes) {
    if (node.state === 'probed' && node.id !== holding) {
      node.timer -= dt * speed
      if (node.timer <= 0) move(s, node, 'fall')
    } else if (node.state === 'isolated' && node.timer > 0) {
      node.timer = Math.max(0, node.timer - dt)
    }
  }
}

// ---------- containment and restore (player actions) ----------

export function startContain(s: GameState, nodeId: string): void {
  const inc = s.incident
  if (!canUse(s, 'work') || inc.containing) return
  const node = findNode(s, nodeId)
  const plan = node && CONTAIN[node.state]
  if (!plan) return
  const total = plan.sec() / Math.max(0.05, s.mods.containSpeed)
  inc.containing = { nodeId, remaining: total, total }
}

/** Run the containment you are holding. Looking away from the work laptop drops it. */
export function tickContain(s: GameState, dt: number): void {
  const inc = s.incident
  const c = inc.containing
  if (!c) return
  const node = findNode(s, c.nodeId)
  const plan = node && CONTAIN[node.state]
  if (!node || !plan) {
    inc.containing = null
    return
  }
  if (!isLookingAt(s, 'work')) {
    inc.containing = null
    incidentToast(s, 'cancelled', 'info', node)
    return
  }
  c.remaining -= dt
  if (c.remaining > 0) return
  inc.containing = null
  move(s, node, plan.move)
}

export function restore(s: GameState, nodeId: string): void {
  const node = findNode(s, nodeId)
  if (!canUse(s, 'work') || !node || node.state !== 'isolated' || node.timer > 0) return
  move(s, node, 'restore')
}

// ---------- what a tile's button says ----------

export type NodeAction =
  | { kind: 'contain'; label: string; sec: number } // hold this long on the work laptop
  | { kind: 'restore'; label: string; ready: boolean } // ready once the isolation timer runs out
  | null

function labelFor(labels: readonly string[], node: SystemNode): string {
  let h = 0
  for (let i = 0; i < node.id.length; i++) h = (h * 31 + node.id.charCodeAt(i)) | 0
  return labels[Math.abs(h) % labels.length]!
}

/** The button a SOC tile shows right now, for the UI. */
export function nodeAction(s: GameState, node: SystemNode): NodeAction {
  const plan = CONTAIN[node.state]
  if (plan) return { kind: 'contain', label: labelFor(plan.labels, node), sec: plan.sec() / Math.max(0.05, s.mods.containSpeed) }
  if (node.state === 'isolated') return { kind: 'restore', label: labelFor(CONTAIN_LABELS.restore, node), ready: node.timer <= 0 }
  return null
}

/** The progress bar's caption while a containment is held. */
export function containingLabel(s: GameState): string | null {
  const c = s.incident.containing
  const node = c && findNode(s, c.nodeId)
  return node ? labelFor(CONTAIN_LABELS.working, node) : null
}
