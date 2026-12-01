// Pure view helpers for the home laptop: how panes tile, what each status looks like, and how terminal text and
// decision cards are split into prose and code. No game rules live here; the sim decides what happens.
import { offRails } from '../../../sim/systems/agents'
import { DAY_START_MIN } from '../../../sim/types'
import type { Agent, AgentStatus, AgentTarget, GameState } from '../../../sim/types'
import { fmtClock } from '../../../sim/util'
import type { Tone } from '../../kit'

export { offRails }

// ---------- the pane grid ----------

export interface GridLayout {
  cols: number
  rows: number
  /** Columns the first pane spans, so the grid has no holes. */
  firstSpan: number
}

/**
 * How `n` panes tile the terminal area. Terminals read best wide, so two panes stack, three put one wide pane
 * over two, and from there the grid grows to three and then four columns. The first pane takes the spare cells.
 */
export function gridLayout(n: number): GridLayout {
  if (n <= 0) return { cols: 1, rows: 1, firstSpan: 1 }
  const cols = n <= 2 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4
  const rows = Math.ceil(n / cols)
  const spare = rows * cols - n
  return { cols, rows, firstSpan: 1 + spare }
}

// ---------- status ----------

export interface StatusView {
  label: string
  /** For narrow panes and the fleet strip. */
  short: string
  tone: Tone
  /** It is waiting on you: the pane breathes. */
  pulse?: boolean
  /** Off the rails: the chip is knocked crooked. */
  tilt?: boolean
}

const STATUS_VIEW: Record<AgentStatus, StatusView> = {
  idle: { label: 'waiting on you', short: 'waiting', tone: 'warn', pulse: true },
  working: { label: 'working', short: 'working', tone: 'good' },
  drifting: { label: 'off the rails', short: 'off rails', tone: 'bad', tilt: true },
  blocked: { label: 'needs permission', short: 'y/n?', tone: 'warn', pulse: true },
  deciding: { label: 'needs a decision', short: 'decide', tone: 'hype', pulse: true },
  limited: { label: 'usage limit', short: 'limit', tone: 'bad' },
  offline: { label: 'offline', short: 'offline', tone: 'neutral' },
}
/** A long-running agent past its run whose output is still positive: on its own, not yet making slop. */
const ON_ITS_OWN: StatusView = { label: 'on its own', short: 'on own', tone: 'info' }
/** A working agent on a wrong turn its stream shows (user, 2026-11-30): a short prompt now steers it back. */
const OFF_COURSE: StatusView = { label: 'off course', short: 'off course', tone: 'warn', pulse: true }
/** A working agent re-reading its context after a message mid-run: it makes nothing for a moment. */
const REREADING: StatusView = { label: 're-reading', short: 're-read', tone: 'info' }


/**
 * What an agent's status looks like once the Status Line is researched (mods.agentVisibility >= 1). A drifting agent
 * is off the rails (red, crooked) only once its output has gone negative, which is when it starts making slop. A
 * working one on a wrong turn is off course: the stream says so at any visibility, the chip only says it louder.
 */
export function statusView(a: Agent): StatusView {
  if (a.status === 'drifting' && !offRails(a)) return ON_ITS_OWN
  if (a.status === 'working' && a.course) return OFF_COURSE
  if (a.status === 'working' && a.rereadLeft > 0) return REREADING
  return STATUS_VIEW[a.status]
}

/** A working agent on a wrong turn. */
export const offCourse = (a: Agent): boolean => a.status === 'working' && a.course !== null

/** Machine slots in use, and agents the sim has put offline for want of one. */
export function slotUse(agents: readonly Agent[]): { used: number; offline: number } {
  const offline = agents.filter((a) => a.status === 'offline').length
  return { used: agents.length - offline, offline }
}

/** The pane the keyboard types into: the focused agent, or the first when focus points at a pane that is gone. */
export function focusedAgent(s: GameState): Agent | null {
  const list = s.agents.list
  return list.find((a) => a.id === s.player.focusAgentId) ?? list[0] ?? null
}

/**
 * The agent Y and N answer: the focused one when it asks for permission, else the only one asking. With several
 * asking and the focused one not, none: the keys wait for you to Tab to one. While anyone asks, Y and N never type
 * (typing the words the answer keys are 1 and 2: homeKeys ANSWER_KEYS).
 */
export function permissionTarget(s: GameState): { agent: Agent | null; asking: number } {
  const asking = s.agents.list.filter((a) => a.status === 'blocked' && a.permission !== null)
  const f = focusedAgent(s)
  const agent = f && asking.includes(f) ? f : asking.length === 1 ? asking[0]! : null
  return { agent, asking: asking.length }
}

/** What the tab bar says Y and N do right now. */
export function permissionHint(s: GameState): string {
  const t = permissionTarget(s)
  if (t.agent) return `answer ${t.agent.name}`
  if (t.asking === 0) return 'permission'
  return `${focusedAgent(s)?.name ?? 'nothing'} has focus, not asking`
}

const agentsWord = (n: number) => `${n} agent${n === 1 ? '' : 's'}`

/** Why no agent can work for want of usage, or null when one can. Public: the usage panel says it too. */
function usageStop(s: GameState): string | null {
  const c = s.compute
  if (c.accounts.length === 0) return 'no Claude account'
  if (c.accounts.every((a) => a.suspended)) return 'card declined, every account suspended'
  if (c.accounts.some((a) => !isSpent(a)) || (c.overage && s.economy.money >= 0)) return null
  return `out of usage until the ${fmtClock(DAY_START_MIN)} reset`
}

/**
 * The menu bar's line about the fleet: what is working, and when agents are stopped, why. Without a status line
 * (visibility 0) it says only what the rest of the screen already shows: the panes, the usage, the slots.
 */
export function fleetLine(s: GameState): string {
  const list = s.agents.list
  if (list.length === 0) return 'no agents'
  const count = (...st: AgentStatus[]) => list.filter((a) => st.includes(a.status)).length
  const offline = count('offline')
  const on = list.length - offline
  const stop = usageStop(s)
  const parts: string[] = []
  if (on > 0 && stop) parts.push(`${agentsWord(on)} stopped: ${stop}`)
  else if (on > 0 && s.mods.agentVisibility < 1) parts.push(`${agentsWord(on)} open`)
  else if (on > 0) {
    const wild = list.filter(offRails).length
    const lost = list.filter(offCourse).length
    const working = count('working', 'drifting') - wild - lost
    const waiting = count('idle', 'blocked', 'deciding')
    const limited = count('limited')
    parts.push(working > 0 ? `${working} working` : 'none working')
    if (lost > 0) parts.push(`${lost} off course`)
    if (wild > 0) parts.push(`${wild} off the rails`)
    if (waiting > 0) parts.push(`${waiting} waiting on you`)
    if (limited > 0) parts.push(`${limited} out of usage`)
  }
  if (offline > 0) parts.push(`${offline} offline, no slot`)
  return parts.join(' · ')
}

/** Why "switch account" would leave this agent where it is, or null when it would move it to usage. */
export function switchBlock(s: GameState, a: Agent): string | null {
  const own = s.compute.accounts.find((x) => x.id === a.accountId)
  if (own && !isSpent(own)) return `${accountTag(s, a.accountId)} still has usage left`
  if (!s.compute.accounts.some((x) => !isSpent(x))) return `every account is spent until ${fmtClock(DAY_START_MIN)}`
  return null
}

/** Agents that need the player: waiting on you, out of usage, off course or off the rails. */
export function needsYou(a: Agent): boolean {
  return a.status === 'idle' || a.status === 'blocked' || a.status === 'deciding' || a.status === 'limited' || offRails(a) || offCourse(a)
}

// ---------- numbers ----------

/** Full scale for the momentum bar: the best a prompt or a right decision can give, and never less than 1.6. */
export function momentumScale(s: GameState): number {
  return Math.max(1.6, s.mods.promptBoost * (1 + s.mods.decisionBonus))
}

/** "acct 2": accounts are numbered by their place in the list, like the tmux status line does. */
export function accountTag(s: GameState, accountId: string | null): string {
  const i = s.compute.accounts.findIndex((x) => x.id === accountId)
  return i < 0 ? 'no acct' : `acct ${i + 1}`
}

export function isSpent(acct: { used: number; cap: number; suspended: boolean }): boolean {
  return acct.suspended || acct.used >= acct.cap
}

// ---------- targets ----------

export function sameTarget(a: AgentTarget, b: AgentTarget): boolean {
  return a.kind === b.kind && (a.kind !== 'upgrade' || (b.kind === 'upgrade' && a.id === b.id))
}

/** The short name a pane header shows for what an agent works on. */
export function targetLabel(t: AgentTarget, upgradeName: (id: string) => string | undefined): string {
  if (t.kind === 'game') return 'game'
  if (t.kind === 'refactor') return 'refactor'
  return upgradeName(t.id) ?? t.id
}

// ---------- terminal lines ----------

export interface ToolLine {
  tool: string
  arg: string
  rest: string
}

/** "Edit(src/map/fog.ts) fog applied." -> Edit, src/map/fog.ts, "fog applied." The agents write tools this way. */
export function parseToolLine(text: string): ToolLine | null {
  const m = /^([A-Z][A-Za-z]+)\((.*?)\)(?:\s+(.*))?$/.exec(text)
  return m ? { tool: m[1]!, arg: m[2]!, rest: m[3] ?? '' } : null
}

/** A question on the last line is how an agent that stopped asks for you. */
export function isQuestion(text: string): boolean {
  return /\?\s*$/.test(text)
}

// ---------- decision cards ----------

export type CardBlock =
  | { kind: 'prose'; lines: string[] }
  | { kind: 'code'; lines: string[] }
  | { kind: 'cmd'; cmd: string; output: string[] }

const CODE_START = /^(const|let|var|function|import|export|return|if|for|while|switch|class|type|interface|async|await|def|fn|pub|use|struct|impl)\b/
// Compiler output: "src/hex.ts(14,22): error" or "src/hex.ts:42:5 - error". Not "init.ts:14 just passes...".
const FILE_REF = /^[\w@./-]+\.(ts|tsx|js|mjs|cjs|json|rs|md|css|py|sh|toml|yml|yaml)(\(\d+,\d+\)|:\d+:\d+)/
// Columns of tool output: "findPath (A*)   38,400 calls/turn   13.1 s".
const TABLE = /\S {3,}\S/

/** True for a line of code or tool output inside an agent's message, as opposed to its prose. */
export function isCodeLine(line: string): boolean {
  if (/^(\s{2,}|\t)\S/.test(line)) return true
  const t = line.trim()
  if (CODE_START.test(t) && !/\.\s*$/.test(t)) return true
  if (FILE_REF.test(t) || TABLE.test(t)) return true
  return /^[})\]]/.test(t) || /[;{]$/.test(t)
}

/**
 * Split an agent's message into prose, code and shell blocks, keeping every line break. A `$ command` line starts
 * a shell block; the lines under it are its output until a blank line.
 */
export function cardBlocks(text: string): CardBlock[] {
  const out: CardBlock[] = []
  let cur: CardBlock | null = null
  const close = () => {
    if (cur) out.push(cur)
    cur = null
  }
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\s+$/, '')
    if (line.trim() === '') {
      close()
      continue
    }
    if (line.startsWith('$ ')) {
      close()
      cur = { kind: 'cmd', cmd: line.slice(2), output: [] }
      continue
    }
    const c = cur as CardBlock | null
    if (c?.kind === 'cmd') {
      c.output.push(line)
      continue
    }
    const kind = isCodeLine(line) ? 'code' : 'prose'
    if (c?.kind !== kind) {
      close()
      cur = { kind, lines: [] }
    }
    ;(cur as unknown as { lines: string[] }).lines.push(line)
  }
  close()
  return out
}

/** Split text on `backticks` into plain and code runs. */
export function inlineCode(text: string): { code: boolean; text: string }[] {
  return text
    .split(/(`[^`]+`)/)
    .filter((part) => part !== '')
    .map((part) => (part.length > 2 && part.startsWith('`') && part.endsWith('`') ? { code: true, text: part.slice(1, -1) } : { code: false, text: part }))
}
