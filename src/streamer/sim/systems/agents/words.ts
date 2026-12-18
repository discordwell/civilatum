// The terminals' words: the suggested prompt in xQc's voice, and what the agents print. Picked on the agents' own
// dice (state.agents.dice), so a line of text never moves a roll that matters.
import { FEATURES } from '../../../builds'
import type { BugId, FeatureId } from '../../../builds'
import {
  ALLOW_REPLIES,
  BUILDER_LINES,
  CARD_LINES,
  DENY_REPLIES,
  DEPARTMENT_GUYS,
  EVENT_PROMPTS,
  EVENT_REPLIES,
  FAILURE_REPLIES,
  FEATURE_CALL,
  FEATURE_PROMPTS,
  FIX_PROMPTS,
  FIX_REPLIES,
  RUNG_PROMPTS,
  RUNG_REPLIES,
  SPELL_PROMPTS,
  START_REPLIES,
} from '../../../content/coding'
import type { CodingEvent, Form, Rung } from '../../../content/coding'
import { chance, pick } from '../../rng'
import type { GameState } from '../../types'
import { bugsOf, complete, register } from '../build'
import { AGENTS } from './tuning'
import type { CardKind, LineKind, PromptKind, PromptLine, SpellWord, Stage, StageKind, Terminal } from './types'

const dice = (s: GameState) => s.agents.dice

/** Fill `{name}` placeholders. Unknown ones stay as written, so a test can find them. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all))
}

/** The placeholders every line about a feature can use. */
export function featureVars(f: FeatureId): Record<string, string> {
  return { feature: FEATURES[f].name, call: FEATURE_CALL[f], guys: DEPARTMENT_GUYS[FEATURES[f].department] }
}

/**
 * Prompt power from the characters typed (harness.md 4): Civilatum's curve with a 60-character full prompt, then a
 * ramble's bonus up to +25% at 300. A shout is worth most of a careful prompt; a ramble is cheaper per point and
 * costs the hands.
 */
export function promptPower(chars: number): number {
  const x = Math.min(chars / AGENTS.fullChars, 1)
  const base = 0.4 + 0.6 * ((1 - Math.exp(-3 * x)) / (1 - Math.exp(-3)))
  return base + AGENTS.rambleBonus * rambleOf(chars)
}

/**
 * Letters still to type before Enter sends a prompt: the shortest prompt Enter takes (AGENTS.minChars), or all of a
 * prompt shorter than that. Enter refuses while any are left (index.ts send), and the terminal says how many.
 */
export const lettersToSend = (p: PromptLine): number => Math.max(0, Math.min(AGENTS.minChars, p.text.length) - p.at)

/** How far past a full prompt a ramble ran, 0..1. */
export const rambleOf = (chars: number): number =>
  Math.min(Math.max(chars - AGENTS.fullChars, 0) / (AGENTS.rambleChars - AGENTS.fullChars), 1)

const line = (text: string, kind: PromptKind, rung: Rung, feature: FeatureId | null): PromptLine => ({
  text,
  kind,
  rung,
  feature,
  at: 0,
})

/** Whether the terminal shows this prompt as sent: a line of the player's that starts as it does. */
function sent(t: Terminal, text: string): boolean {
  const head = text.slice(0, AGENTS.minChars).toLowerCase()
  return t.lines.some((l) => l.kind === 'you' && l.text.slice(0, AGENTS.minChars).toLowerCase() === head)
}

/**
 * A pick among rows that match, preferring the asked form, then any form, and one the terminal does not show as sent
 * while there is one (verify-shell-w3e-r1: the same suggestion, sent again, sat twice in one view). One draw.
 */
function choose<T extends { form: Form; text: string }>(
  s: GameState,
  t: Terminal,
  rows: readonly T[],
  form: Form,
): T | null {
  const ofForm = rows.filter((r) => r.form === form)
  const list = ofForm.length > 0 ? ofForm : rows
  const unsent = list.filter((r) => !sent(t, r.text))
  return list.length > 0 ? pick(dice(s), unsent.length > 0 ? unsent : list) : null
}

/**
 * The suggestion for a terminal's next prompt, about `feature`: the kickoff, an event's answer, a known bug's fix, the
 * feature's first, more or finish line at its register, or a spell's cast now and then.
 */
export function suggest(s: GameState, t: Terminal, feature: FeatureId | null, spell: SpellWord | null): PromptLine {
  const form = t.form
  if (!s.agents.everSent) {
    const row = choose(s, t, EVENT_PROMPTS.filter((r) => r.event === 'kickoff'), form)!
    return line(row.text, 'event', row.rung, feature)
  }
  if (t.event && t.event !== 'apology') {
    const ev: CodingEvent = t.event
    const tier = s.build.tier
    const rows = EVENT_PROMPTS.filter((r) => r.event === ev && (r.tier === undefined || r.tier === tier))
    const row = choose(s, t, rows, form)
    if (row) return line(row.text, 'event', row.rung, feature)
  }
  if (!feature) return line("okay. what's next. anything. surprise me", 'more', 'calm', null)
  const rung: Rung = t.event === 'apology' ? 'apology' : register(s, feature)
  const known = bugsOf(s, feature, 'known')
  const vars = featureVars(feature)
  if (known.length > 0) {
    const bug: BugId = pick(dice(s), known)
    const rows = FIX_PROMPTS.filter((r) => r.bug === bug)
    // A bug is trouble whatever the mood: a calm feature's fix line is at least "we have a problem".
    const at = rung === 'calm' || rung === 'praise' ? 'problem' : rung
    const row = choose(s, t, rows.filter((r) => r.rung === at), form) ?? choose(s, t, rows, form)
    if (row) return line(row.text, 'fix', row.rung, feature)
  }
  const x = s.build.features[feature]
  const nearly = x.done >= 0.8 * FEATURES[feature].points && !complete(s, feature)
  const stage = x.done === 0 ? 'first' : nearly ? 'finish' : 'more'
  if (spell && stage === 'more' && chance(dice(s), 1 / 3)) {
    const casts = SPELL_PROMPTS.filter((r) => r.spell === spell && (r.rung === rung || r.rung === 'calm'))
    const row = choose(s, t, casts, form)
    if (row) return line(row.text, 'spell', row.rung, feature)
  }
  const own = FEATURE_PROMPTS.filter((r) => r.feature === feature && r.stage === stage)
  const row =
    choose(s, t, own.filter((r) => r.rung === rung), form) ?? (stage !== 'more' ? choose(s, t, own, form) : null)
  if (row) return line(row.text, stage, row.rung, feature)
  const ofRung = (r: Rung) => RUNG_PROMPTS.filter((x) => x.rung === r)
  const any = choose(s, t, ofRung(rung), form) ?? choose(s, t, ofRung('calm'), form)!
  const text = fill(any.text, vars)
  return line(any.rung === 'caps' ? text.toUpperCase() : text, stage, any.rung, feature)
}

// ---------- what the terminal prints ----------

const KIND_BANNER: Record<StageKind, string> = {
  plan: 'PLAN',
  build: 'BUILD',
  test: 'TEST',
  judge: 'JUDGE',
  redo: 'BUILD (redo)',
}

/**
 * The banner as stage `i` of a job lights up, with the agents it got. A job's build stages are numbered when it has
 * more than one (verify-shell-w3e-r2: COOK IT's two BUILD banners read as one line twice); a swarm says how many. A
 * Tester's result and a Judge's verdict come at the end. The bench's dry run prints the same.
 */
export function stageBanner(stages: readonly Stage[], i: number, agents: number): string {
  const st = stages[i]!
  const builds = stages.filter((x) => x.kind === 'build')
  const nth = st.kind === 'build' && builds.length > 1 ? ` ${builds.indexOf(st) + 1}/${builds.length}` : ''
  return `${KIND_BANNER[st.kind]}${nth}${agents > 1 && st.kind !== 'redo' ? ` x${agents}` : ''}`
}

/** A working line's look: the agent thinking aloud, or a tool call. */
export const workKind = (text: string): LineKind => (/^(Thinking|Plan:)/.test(text) ? 'think' : 'tool')

export function print(t: Terminal, text: string, kind: LineKind, tag?: number): void {
  // The same error twice in a row is said once: a terminal that cannot start does not scroll its complaint.
  const last = t.lines[t.lines.length - 1]
  if (kind === 'error' && last?.kind === 'error' && last.text === text) return
  t.lines.push(tag === undefined ? { text, kind } : { text, kind, tag })
  if (t.lines.length > AGENTS.keepLines) t.lines.splice(0, t.lines.length - AGENTS.keepLines)
}

type Vars = Record<string, string | number>

/** A line of a list as the terminal may show it: its placeholders match any value ("Polish +{pct}%" is one line). */
const patterns = new Map<string, RegExp>()
function pattern(line: string): RegExp {
  let re = patterns.get(line)
  if (!re) {
    const parts = line.split(/\{\w+\}/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    re = new RegExp(`^${parts.join('[\\s\\S]*')}$`)
    patterns.set(line, re)
  }
  return re
}

/** Where a terminal last holds this entry of a list among its kept lines, or -1. */
function heldAt(t: Terminal, entry: string): number {
  const re = pattern(entry)
  for (let i = t.lines.length - 1; i >= 0; i--) if (re.test(t.lines[i]!.text)) return i
  return -1
}

/** Whether a terminal holds this entry of a list among its kept lines. */
export const holds = (t: Terminal, entry: string): boolean => heldAt(t, entry) >= 0

/**
 * One of `items` for a terminal to print: at random among those it does not hold among its kept lines (a terminal
 * filling the stream box shows them all), else among the older half, so lines come in no fixed order. `taken` are
 * items already picked for lines still to come. One draw of the agents' dice whatever the screen holds.
 */
export function fresh<T>(
  s: GameState,
  t: Terminal,
  items: readonly T[],
  textOf: (x: T) => string,
  taken: readonly T[] = [],
): T {
  const at = items.map((x) => (taken.includes(x) ? t.lines.length : heldAt(t, textOf(x))))
  const unheld = items.filter((_, i) => at[i] === -1)
  if (unheld.length > 0) return pick(dice(s), unheld)
  const cut = [...at].sort((a, b) => a - b)[(items.length - 1) >> 1]!
  return pick(dice(s), items.filter((_, i) => at[i]! <= cut))
}

/**
 * A line from a list, filled; for a terminal, a fresh one. Regression (play-w3d, verify-shell-w3e-r1): one job's view
 * showed "Write(Workspace/Car/Body) ... as is tradition" 3 times, and then, once only the line shown longest ago was
 * picked, every job printed the car's 14 lines in the same order.
 */
export function say(s: GameState, list: readonly string[], vars: Vars = {}, t?: Terminal): string {
  return fill(t ? fresh(s, t, list, (x) => x) : pick(dice(s), list), vars)
}

/** A row of a list for a terminal: fresh against what it shows when there is one, else at random. One draw. */
const rowFor = <T extends { text: string }>(s: GameState, rows: readonly T[], t?: Terminal): T =>
  t ? fresh(s, t, rows, (r) => r.text) : pick(dice(s), rows)

export function startReply(s: GameState, spell: SpellWord | null, first: CardKind, vars: Vars, t?: Terminal): string {
  const bySpell = spell ? START_REPLIES.filter((r) => r.spell === spell) : []
  const rows = bySpell.length > 0 ? bySpell : START_REPLIES.filter((r) => r.card === first)
  return fill(rowFor(s, rows, t).text, vars)
}

export const rungReply = (s: GameState, rung: Rung, vars: Vars, t?: Terminal): string =>
  fill(rowFor(s, RUNG_REPLIES.filter((r) => r.rung === rung), t).text, vars)

/** A permission prompt as the terminal prints it. */
export const askLine = (command: string): string => `? Allow: ${command}  [Y] [N]`

/**
 * The answer to a permission prompt: the first of its variants the terminal is not showing, else the one it showed
 * longest ago. Taken in order, not by the dice: the answer drew none before, and the dice also roll what matters.
 */
export function answerLine(t: Terminal, allow: boolean): string {
  const list = allow ? ALLOW_REPLIES : DENY_REPLIES
  const at = list.map((x) => heldAt(t, x))
  return list[at.indexOf(Math.min(...at))]!
}

/** A line for an event; with a tier, that build's own line when it has one. */
export function eventReply(s: GameState, ev: CodingEvent, vars: Vars = {}, tier?: number): string | null {
  const fits = (r: (typeof EVENT_REPLIES)[number]) => r.tier === undefined || (tier !== undefined && r.tier === tier)
  const rows = EVENT_REPLIES.filter((r) => r.event === ev && fits(r))
  const tiered = rows.filter((r) => r.tier !== undefined)
  const list = tiered.length > 0 ? tiered : rows
  return list.length > 0 ? fill(pick(dice(s), list).text, vars) : null
}

export function failure(id: string, vars: Vars = {}): string {
  return fill(FAILURE_REPLIES.find((r) => r.id === id)?.text ?? id, vars)
}

export function fixReply(s: GameState, bug: BugId, held: boolean): string | null {
  const rows = FIX_REPLIES.filter((r) => r.bug === bug && r.held === held)
  return rows.length > 0 ? pick(dice(s), rows).text : null
}

/** A working line for the lit stage: the builder's on its feature, the other cards' own. */
export function workLine(s: GameState, card: CardKind, f: FeatureId, vars: Vars, t?: Terminal): string {
  return card === 'builder' ? say(s, BUILDER_LINES[f], vars, t) : say(s, CARD_LINES[card], vars, t)
}

/** Dollars as the terminals write them: '$1,240'. */
export const money = (x: number): string => '$' + String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
