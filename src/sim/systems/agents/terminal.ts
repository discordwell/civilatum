// What each terminal pane says. At agentVisibility 0 the last line is all the player has, so every status change
// goes through setStatus, which will not change a status without the line that explains it.
import type { Agent, AgentStatus, GameState, TermLine } from '../../types'
import { DRIFT_LINES, ERAS, IDLE_QUESTIONS, RESEARCH_LINES, WORKING_LINES, WRONG_TURNS, type Era } from '../../../content/chatter'
import { chance, pick, randRange } from '../../rng'
import { emit } from '../../util'
import { upgradeDef } from '../upgrades'
import { cardById } from './deck'
import { AGENT_TUNING as T } from './tuning'

/** Write a line. A line identical to the last one is not repeated. Player-facing remarks go through `note`. */
export function say(a: Agent, text: string, tone: TermLine['tone']): void {
  const last = a.lines.at(-1)
  if (last && last.text === text && last.tone === tone) return
  a.lines.push({ text, tone })
  if (a.lines.length > T.maxLines) a.lines.splice(0, a.lines.length - T.maxLines)
}

/** Change status and write the line that tells the player so. Emits agentStatus when the status changes. */
export function setStatus(s: GameState, a: Agent, status: AgentStatus, line: TermLine): void {
  say(a, line.text, line.tone)
  a.lineIn = T.statusLinePause
  if (a.status === status) return
  const from = a.status
  a.status = status
  emit(s, { type: 'agentStatus', agentId: a.id, status, from })
}

/** At tier t the agents are building tier t + 1, whose era is ERAS[t]. */
export function eraFor(tier: number): Era {
  return ERAS[Math.max(0, Math.min(ERAS.length - 1, tier))]!
}

export function idleQuestion(s: GameState): string {
  return chance(s, T.proceedChance) ? IDLE_QUESTIONS[0]! : pick(s, IDLE_QUESTIONS)
}

export const permissionText = (command: string): string => `Allow Bash(${command})? [y/n]`

export function decisionText(a: Agent): string {
  const card = a.decision ? cardById(a.decision.cardId) : undefined
  const n = card?.options.length ?? 2
  return `Decision needed${card ? `: ${card.question}` : ''} Choose 1-${n}, or let me decide.`
}

export const LIMITED_LINE: TermLine = { text: 'Usage limit reached. Switch account, or wait for the 9:00 AM reset.', tone: 'bad' }
export const OFFLINE_LINE: TermLine = { text: 'Offline: no free machine slot. Rent a cloud box or close a pane.', tone: 'bad' }

/** What a stopped agent is waiting for, as its last line must say. Null for working and drifting agents, whose chatter says it. */
export function waitingLine(a: Agent, status: AgentStatus = a.status): TermLine | null {
  switch (status) {
    case 'idle':
      return { text: IDLE_QUESTIONS[0]!, tone: 'warn' }
    case 'blocked':
      return { text: permissionText(a.permission?.command ?? '...'), tone: 'warn' }
    case 'deciding':
      return { text: decisionText(a), tone: 'warn' }
    case 'limited':
      return LIMITED_LINE
    case 'offline':
      return OFFLINE_LINE
    case 'working':
    case 'drifting':
      return null
  }
}

/**
 * A remark that changes no status, such as a new target. A stopped agent then restates what it is waiting for, so the
 * remark never becomes the last line. Repeating the same remark adds nothing, so mashing a refused button cannot flood the pane.
 */
export function note(a: Agent, text: string, tone: TermLine['tone']): void {
  const waiting = waitingLine(a)
  if (!waiting) return say(a, text, tone)
  if (a.lines.at(-2)?.text === text && a.lines.at(-1)?.text === waiting.text) return
  say(a, text, tone)
  say(a, waiting.text, waiting.tone)
}

/** The line that restates what an agent is doing, for when it comes back from a hold. */
export function restoreLine(a: Agent, status: AgentStatus): TermLine {
  if (status === 'working') return { text: 'Picking up where I left off.', tone: 'out' }
  if (status === 'drifting') return { text: 'Picking up where I left off, on my own.', tone: 'warn' }
  return waitingLine(a, status)!
}

function driftBand(drift: number): keyof typeof DRIFT_LINES {
  return drift >= T.driftSevere ? 'severe' : drift >= T.driftMedium ? 'medium' : 'mild'
}

const TURN_LINES = new Set(WRONG_TURNS.flatMap((w) => [w.turn, ...w.follow]))
/** What the orchestrator says when it catches a wrong turn of a long-running agent it runs. */
export const CAUGHT_LINE = 'Orchestrator: wrong way. Back to the ticket.'
const TURN_ENDS = new Set([...WRONG_TURNS.flatMap((w) => [w.steered, w.landed]), CAUGHT_LINE])
/** How far back up a pane a player's eye goes for a wrong turn. */
const TURN_LOOKBACK = 6

/**
 * True when a working agent's stream, as a player reads it, shows it on a wrong turn: among its last lines, the
 * newest that belongs to a wrong turn is the turn or a line down its path, with no message of yours after it.
 */
export function streamShowsTurn(a: Agent): boolean {
  if (a.status !== 'working') return false
  for (let i = a.lines.length - 1; i >= Math.max(0, a.lines.length - TURN_LOOKBACK); i--) {
    const line = a.lines[i]!
    if (TURN_LINES.has(line.text)) return true
    if (TURN_ENDS.has(line.text) || line.tone === 'user') return false
  }
  return false
}

/** The line a working agent on a wrong turn streams next: further down that path, never the same line twice running. */
function followLine(a: Agent, turnId: string): string | null {
  const follow = WRONG_TURNS.find((w) => w.id === turnId)?.follow ?? []
  const last = a.lines.at(-1)?.text
  return follow.find((l) => l !== last) ?? null
}

/**
 * What a working agent narrates: the era's work on the game, or the research it is aimed at, by name, so its stream
 * says it is researching (first-time play-test, round 3: an agent on Token Meter streamed "city founded"). (user,
 * 2026-11-30) Of research: "It's also somewhat confusing."
 */
function workingLine(s: GameState, a: Agent): string {
  const t = a.target
  if (t.kind === 'upgrade') return pick(s, RESEARCH_LINES).replaceAll('{name}', upgradeDef(t.id)?.name ?? 'the research')
  return pick(s, WORKING_LINES[eraFor(s.project.tier)])
}

/**
 * Working agents narrate the current era's work, and an agent on a wrong turn its way down it, in the warning colour
 * its turn came in: at agentVisibility 0 that is how you see it. Drifting ones narrate their detours, worse as they drift.
 */
export function streamLines(s: GameState, a: Agent, dt: number): void {
  if (a.status !== 'working' && a.status !== 'drifting') return
  a.lineIn -= dt
  if (a.lineIn > 0) return
  const follow = a.status === 'working' && a.course ? followLine(a, a.course.turnId) : null
  if (follow) {
    say(a, follow, 'warn')
    a.lineIn = randRange(s, T.lineGapWork[0], T.lineGapWork[1])
  } else if (a.status === 'working') {
    say(a, workingLine(s, a), 'out')
    a.lineIn = randRange(s, T.lineGapWork[0], T.lineGapWork[1])
  } else {
    const band = driftBand(a.drift)
    say(a, pick(s, DRIFT_LINES[band]), band === 'severe' ? 'bad' : 'warn')
    a.lineIn = randRange(s, T.lineGapDrift[0], T.lineGapDrift[1])
  }
}
