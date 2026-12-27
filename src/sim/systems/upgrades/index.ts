// Research: buy an upgrade, point an agent's output at it, and it becomes owned (user, 2026-11-30: "requiring manual
// clicks on research options doesn't add much. It's also somewhat confusing.": your clicks went). Owned upgrades are the only source of state.mods (recomputeMods); other systems read mods, never this list.
import type { DaySummary, GameState, Mods, Research, System, UpgradeDef } from '../../types'
import { UPGRADES } from '../../../content/upgrades'
import { TIERS } from '../../../content/tiers'
import { canUse, emit, toast } from '../../util'
import { spend } from '../economy'
import { recordCommits } from '../project'
import { RESEARCH_TUNING } from './tuning'

export { RESEARCH_TUNING }

export const BASE_MODS: Mods = {
  agentBaseRate: 1,
  promptBoost: 1,
  runLengthSec: 22,
  multiAgentFalloff: 0.6,
  minPromptChars: 24,
  fullPromptChars: 90,
  charsPerKey: 3,
  autonomousUnlocked: false,
  workflowUsageMult: 1.4,
  orchestrated: false,
  wrongTurnRate: 1,
  driftRate: 1,
  driftFloor: -0.8,
  offRailsRate: 1,
  permissionRate: 1,
  skipPermissionsUnlocked: false,
  decisionBonus: 0.75,
  puntAccuracy: 0.4,
  usagePerOutput: 1,
  modelMult: 1,
  slopTax: 0.6,
  slopDecay: 0,
  agentVisibility: 0,
  effMeter: false,
  crossAlerts: false,
  feedRadar: 0,
  localSlots: 2,
  maxSelfAccounts: 1,
  autoSwitchAccounts: false,
  cloudBoxCost: 30,
  planDiscount: 1,
  commitVisibility: 1,
  heatGain: 1,
  heatDecay: 0.01,
  issueRate: 1,
  awayGraceSec: 45, // an hour and a half: (user, 2026-12-22) "you *can* get away with sneaking off to vibecode or for lunch"
  autoPresence: false,
  emailTimeMult: 1,
  pingTimeMult: 1,
  delegationsPerDay: 1,
  autoReplyChance: 0,
  phishFilter: 0,
  calloutAutoChance: 0,
  replyCharsPerKey: 4,
  workLoad: 1,
  probeRate: 1,
  containSpeed: 1,
  salaryMult: 1,
  bedtimeBonusMin: 0,
  hungerRate: 1,
  typingMult: 1,
  dropInRate: 1,
  revenuePerDay: 0,
  wishlistRate: 0,
  patreonPerDay: 0,
}

type NumericMod = { [K in keyof Mods]: Mods[K] extends number ? K : never }[keyof Mods]

// Bounds that stacked upgrades may not push a mod past.
const MOD_LIMITS: Partial<Record<NumericMod, readonly [number, number]>> = {
  multiAgentFalloff: [0, 0.95],
  puntAccuracy: [0, 0.95],
  autoReplyChance: [0, 0.9],
  phishFilter: [0, 0.95],
  calloutAutoChance: [0, 0.9],
  feedRadar: [0, 1],
  commitVisibility: [0, 1],
  slopTax: [0, 1],
  agentVisibility: [0, 3],
  driftFloor: [-1, 0.5], // above zero, a drifting agent coasts on instead of making slop
  workflowUsageMult: [1, 3], // a workflow never burns less than a steered agent
}

export function upgradeDef(id: string): UpgradeDef | undefined {
  return UPGRADES.find((u) => u.id === id)
}
export function isOwned(s: GameState, id: string): boolean {
  return s.upgrades.owned.includes(id)
}
export function researchOf(s: GameState, id: string): Research | undefined {
  return s.upgrades.active.find((r) => r.id === id)
}

/**
 * Where an upgrade stands for the player right now, in the order the checks apply.
 * Only 'available' can be bought.
 */
export type UpgradeStatus = 'owned' | 'researching' | 'tierLocked' | 'missingRequires' | 'queueFull' | 'unaffordable' | 'available'

export function upgradeStatus(s: GameState, def: UpgradeDef): UpgradeStatus {
  if (isOwned(s, def.id)) return 'owned'
  if (researchOf(s, def.id)) return 'researching'
  if (s.project.tier < def.tier) return 'tierLocked'
  if (!def.requires.every((id) => isOwned(s, id))) return 'missingRequires'
  if (s.upgrades.active.length >= RESEARCH_TUNING.maxActive) return 'queueFull'
  if (s.economy.money < def.cost) return 'unaffordable'
  return 'available'
}

const REFUSAL: Record<Exclude<UpgradeStatus, 'available'>, (def: UpgradeDef) => string> = {
  owned: (d) => `${d.name} is already yours.`,
  researching: (d) => `${d.name} is already in research.`,
  tierLocked: (d) => `${d.name} unlocks in the ${TIERS[d.tier]?.era ?? `tier ${d.tier}`}.`,
  missingRequires: (d) => `${d.name} needs ${d.requires.map((id) => upgradeDef(id)?.name ?? id).join(' and ')} first.`,
  queueFull: () => `${RESEARCH_TUNING.maxActive} projects in research already. Finish one first.`,
  unaffordable: (d) => `${d.name} costs $${d.cost}. You cannot afford it.`,
}

/** The agent work an active research still needs. */
export function researchLeft(r: Research): number {
  const def = upgradeDef(r.id)
  return def ? Math.max(0, def.agentWork - r.agentDone) : 0
}

/**
 * Rebuild state.mods from BASE_MODS and every owned upgrade. Call after ownership changes.
 * Effects stack the same whatever order you researched them in: every 'set' first (a number is raised to at
 * least that level, a boolean takes the value), then every 'add', then every 'mul', then MOD_LIMITS.
 */
export function recomputeMods(s: GameState): void {
  const mods: Mods = { ...BASE_MODS }
  const deltas = s.upgrades.owned.flatMap((id) => upgradeDef(id)?.mods ?? [])
  const out = mods as unknown as Record<string, number | boolean>
  for (const op of ['set', 'add', 'mul'] as const) {
    for (const d of deltas) {
      if (d.op !== op) continue
      const cur = out[d.key]
      if (typeof cur === 'boolean' || typeof d.value === 'boolean') {
        if (op === 'set') out[d.key] = d.value
        continue
      }
      if (typeof cur !== 'number') continue
      out[d.key] = op === 'set' ? Math.max(cur, d.value) : op === 'add' ? cur + d.value : cur * d.value
    }
  }
  for (const [key, [lo, hi]] of Object.entries(MOD_LIMITS) as [NumericMod, readonly [number, number]][]) {
    mods[key] = Math.min(hi, Math.max(lo, mods[key]))
  }
  s.mods = mods
}

/** An agent spends output on an upgrade in research. Returns the units the research absorbed. */
export function contributeAgentWork(s: GameState, id: string, units: number): number {
  const r = researchOf(s, id)
  if (!r || !Number.isFinite(units) || units <= 0) return 0 // NaN work from a buggy caller must not finish research
  const used = Math.min(units, researchLeft(r))
  if (used <= 0) return 0
  r.agentDone += used
  recordCommits(s, used) // research work lands in the repo like any other commit
  completeIfDone(s, r)
  return used
}

function completeIfDone(s: GameState, r: Research): void {
  if (researchLeft(r) > 0) return
  const def = upgradeDef(r.id)!
  s.upgrades.active = s.upgrades.active.filter((x) => x !== r)
  s.upgrades.owned.push(r.id)
  s.upgrades.doneToday.push(r.id)
  recomputeMods(s)
  emit(s, { type: 'upgradeDone', id: r.id })
  toast(s, `${def.name} done. ${def.effect}`, 'good', 'home')
}

function buy(s: GameState, id: string): void {
  const def = upgradeDef(id)
  if (!def) return
  const status = upgradeStatus(s, def)
  if (status !== 'available') return toast(s, REFUSAL[status](def), 'bad', 'home')
  if (!spend(s, def.cost, `Research: ${def.name}`)) return toast(s, REFUSAL.unaffordable(def), 'bad', 'home')
  s.upgrades.active.push({ id, agentDone: 0 })
  toast(s, `Researching ${def.name}. Point an agent at it: ${def.agentWork} units of work.`, 'info', 'home')
}

function daySummaryLines(s: GameState, summary: DaySummary): void {
  const names = (ids: string[]) => ids.map((id) => upgradeDef(id)?.name ?? id).join(', ')
  if (s.upgrades.doneToday.length > 0) summary.notes.push({ label: `Research done: ${names(s.upgrades.doneToday)}`, tone: 'good' })
  if (s.upgrades.active.length > 0) summary.notes.push({ label: `Still in research: ${names(s.upgrades.active.map((r) => r.id))}`, tone: 'neutral' })
}

/**
 * (user, 2026-12-22) "you should be pushed to research the stealth commit tech": each time more of the internet notices you,
 * the next thing that would hide you, if it can be had by now.
 */
function pushStealth(s: GameState): void {
  const next = UPGRADES.find((u) => u.category === 'opsec' && !['owned', 'researching', 'tierLocked', 'missingRequires'].includes(upgradeStatus(s, u)))
  if (next) toast(s, `Research can hide you: ${next.name}.`, 'info', 'home')
}

export const upgradesSystem: System = {
  id: 'upgrades',
  init(s) {
    s.upgrades = { owned: [], active: [], doneToday: [] }
    recomputeMods(s)
  },
  onDayStart(s) {
    s.upgrades.doneToday = []
  },
  handle(s, a) {
    if (a.type !== 'upgrades/buy') return false
    if (canUse(s, 'home')) buy(s, a.id)
    return true
  },
  onEvent(s, ev) {
    if (ev.type === 'heatStage' && ev.rising) return pushStealth(s)
    if (ev.type !== 'tierUp') return
    const unlocked = UPGRADES.filter((u) => u.tier === ev.tier).length
    if (unlocked > 0) toast(s, `${unlocked} new research project${unlocked === 1 ? '' : 's'} unlocked.`, 'info', 'home')
  },
  onDayEnd(s, summary) {
    daySummaryLines(s, summary)
  },
}
