// The terminals' words: the suggested prompt in xQc's voice, and what Claude prints. Picked on the terminals' own
// dice (state.agents.dice), so a line of text never moves a roll that matters.
import { FEATURES, PIVOT } from '../../../builds'
import type { BugId, FeatureId } from '../../../builds'
import {
  DEPARTMENT_GUYS,
  EVENT_PROMPTS,
  FEATURE_CALL,
  FEATURE_PROMPTS,
  FINISH_REPLIES,
  FIX_PROMPTS,
  MERGE_AGAIN,
  MERGE_CONFLICTS,
  PERMISSIONS,
  RUNG_PROMPTS,
  WORK_LINES,
  WRONG_TURNS,
} from '../../../content/coding'
import type { FeaturePrompt, Form, PermissionPrompt, Rung, WrongTurn } from '../../../content/coding'
import { chance, pick, randInt } from '../../rng'
import type { GameState } from '../../types'
import { bugsOf, complete, register } from '../build'
import { AGENTS } from './tuning'
import type { LineKind, PromptKind, PromptLine, Terminal } from './types'

const dice = (s: GameState) => s.agents.dice

// ---------- nothing twice ----------

/** Whether nobody has said this line in the run. */
export const unsaid = (s: GameState, text: string): boolean => s.agents.said[text] === undefined

const now = (s: GameState): number => s.clock.day * 1e4 + s.clock.sec

/** This line has been said, now. */
export function heard(s: GameState, text: string): void {
  s.agents.said[text] = now(s)
}

/** Whether one of these was said in the last `sec` seconds. */
export const justSaid = (s: GameState, lines: readonly string[], sec: number): boolean =>
  lines.some((x) => now(s) - (s.agents.said[x] ?? -Infinity) < sec)

/**
 * One of `items`: one nobody has said in this run, and once all have been said, the one said longest ago. So a line comes
 * again only after all the others of its list. One draw of the terminals' dice.
 */
function nextOf<T>(s: GameState, items: readonly T[], textOf: (x: T) => string): T {
  const at = (x: T): number => s.agents.said[textOf(x)] ?? -1
  const first = Math.min(...items.map(at))
  return pick(dice(s), items.filter((x) => at(x) === first))
}

/** The next of `items` for Claude to say, which he does. */
export function fresh<T>(s: GameState, items: readonly T[], textOf: (x: T) => string): T {
  const x = nextOf(s, items, textOf)
  heard(s, textOf(x))
  return x
}

/** Fill `{name}` placeholders. Unknown ones stay as written, so a test can find them. */
export function fill(text: string, vars: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all))
}

/** The placeholders every line about a feature can use. */
export function featureVars(f: FeatureId): Record<string, string> {
  return { feature: FEATURES[f].name, call: FEATURE_CALL[f], guys: DEPARTMENT_GUYS[FEATURES[f].department] }
}

/**
 * Prompt power from the characters typed: Civilatum's curve with a 60-character full prompt, then a ramble's bonus up
 * to +25% at 300. A shout is worth most of a careful prompt; a ramble is cheaper per point and costs the hands.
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

/**
 * The next of the rows that match, in the asked form if there is one, and none that a terminal already shows. It counts as
 * said once he sends it.
 */
function choose<T extends { form: Form; text: string }>(s: GameState, rows: readonly T[], form: Form): T | null {
  const ofForm = rows.filter((r) => r.form === form)
  const list = ofForm.length > 0 ? ofForm : rows
  const shown = s.agents.terminals.map((t) => t.prompt.row ?? t.prompt.text)
  const free = list.filter((r) => !shown.includes(r.text))
  return list.length > 0 ? nextOf(s, free.length > 0 ? free : list, (r) => r.text) : null
}

/**
 * The suggestion for a terminal's next prompt, about `feature`: the kickoff, an event's answer, a known bug's fix, the
 * feature's first, more or finish line at its register.
 */
export function suggest(s: GameState, t: Terminal, feature: FeatureId | null): PromptLine {
  const form = t.form
  if (!s.agents.everSent) {
    const row = choose(s, EVENT_PROMPTS.filter((r) => r.event === 'kickoff'), form)!
    return line(row.text, 'event', row.rung, feature)
  }
  if (t.event && t.event !== 'apology') {
    const rows = EVENT_PROMPTS.filter((r) => r.event === t.event && (r.tier ?? s.build.tier) === s.build.tier)
    const row = choose(s, rows, form)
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
    const row = choose(s, rows.filter((r) => r.rung === at), form) ?? choose(s, rows, form)
    if (row) return line(row.text, 'fix', row.rung, feature)
  }
  const x = s.build.features[feature]
  const share = x.done / FEATURES[feature].points
  const of = (stage: FeaturePrompt['stage']) => FEATURE_PROMPTS.filter((r) => r.feature === feature && r.stage === stage)
  // A job that finished another feature may have begun this one: he has still not asked for it.
  const begun = share >= 0.5 || of('first').some((r) => !unsaid(s, r.text))
  const stage = share === 0 || !begun ? 'first' : share >= 0.8 && !complete(s, feature) ? 'finish' : 'more'
  const own = of(stage)
  const row =
    stage === 'more' && chance(dice(s), 0.25)
      ? null
      : (choose(s, own.filter((r) => r.rung === rung), form) ?? (stage !== 'more' ? choose(s, own, form) : null))
  if (row) return line(row.text, stage, row.rung, feature)
  const ofRung = (r: Rung) => RUNG_PROMPTS.filter((x) => x.rung === r)
  const any = choose(s, ofRung(rung), form) ?? choose(s, ofRung('calm'), form)!
  const text = fill(any.text, vars)
  return { ...line(any.rung === 'caps' ? text.toUpperCase() : text, stage, any.rung, feature), row: any.text }
}

// ---------- what the terminal prints ----------

/** A working line's look: Claude thinking aloud, a tool call, or a word to the streamer. */
export const workKind = (text: string): LineKind =>
  text.startsWith('Thinking') ? 'think' : /^[A-Z][a-z]+\(/.test(text) ? 'tool' : 'reply'

export function print(t: Terminal, text: string, kind: LineKind): void {
  // The same error twice in a row is said once: a terminal that cannot start does not scroll its complaint.
  const last = t.lines[t.lines.length - 1]
  if (kind === 'error' && last?.kind === 'error' && last.text === text) return
  t.lines.push({ text, kind })
  if (t.lines.length > AGENTS.keepLines) t.lines.splice(0, t.lines.length - AGENTS.keepLines)
}

/** A line from a list, filled. */
export const say = (s: GameState, list: readonly string[], vars: Record<string, string | number> = {}): string =>
  fill(fresh(s, list, (x) => x), vars)

/** A feature is whole. Every line for that has its one time: nobody says it of a feature again and again. */
export function finished(s: GameState, t: Terminal, f: FeatureId): void {
  const left = FINISH_REPLIES[f].filter((x) => unsaid(s, x))
  if (left.length > 0) print(t, say(s, left), 'reply')
}

/** A permission prompt as the terminal prints it. */
export const askLine = (command: string): string => `? Allow: ${command}  [Y] [N]`

/** What Claude asks at work on `f`: half the time something about it, while it has one nobody has been asked. */
export function askAbout(s: GameState, f: FeatureId, risky: boolean): PermissionPrompt {
  const { tier } = FEATURES[f]
  const game = tier >= PIVOT ? 'mouse' : tier > 1 ? 'cars' : null
  const fits = PERMISSIONS.filter((q) => {
    if ((q.boom !== undefined) !== risky || (q.game && q.game !== game)) return false
    return !q.feature || q.feature === f
  })
  const own = fits.filter((q) => q.feature === f && unsaid(s, q.command))
  return fresh(s, own.length > 0 && chance(dice(s), 0.5) ? own : fits, (q) => q.command)
}

/** The next wrong turn at work on `f`. */
export const turnAbout = (s: GameState, f: FeatureId): WrongTurn =>
  fresh(s, WRONG_TURNS.filter((w) => w.feature === f), (w) => w.turn)

/** Two terminals on `f`: what came of it, and once that has been said, that it happened again. */
export const mergeLine = (s: GameState, f: FeatureId): string =>
  say(s, unsaid(s, MERGE_CONFLICTS[f]) ? [MERGE_CONFLICTS[f]] : MERGE_AGAIN)

/** A plain edit: one file, or as many as came in a row. */
const PLAIN = /^Edit\((?:(\d+) files|.+)\) \+(\d+) -(\d+)$/

/**
 * Claude at work with nothing to say: a plain edit of a file the feature's own lines have spoken of. Edits in a row are one
 * line that counts up, so what he says stays in sight. False while there is no such file yet.
 */
export function plainEdit(s: GameState, t: Terminal, f: FeatureId): boolean {
  const d = dice(s)
  const [more, less] = [randInt(d, 1, 99), randInt(d, 0, 49)]
  const last = t.lines[t.lines.length - 1]
  const row = last && PLAIN.exec(last.text)
  if (row) {
    last.text = `Edit(${Number(row[1] ?? 1) + 1} files) +${Number(row[2]) + more} -${Number(row[3]) + less}`
    return true
  }
  const files = WORK_LINES[f].flatMap((x) => (unsaid(s, x) ? [] : (/^(?:Write|Edit)\(([^)]+)\)/.exec(x)?.[1] ?? [])))
  if (files.length > 0) print(t, `Edit(${pick(d, files)}) +${more} -${less}`, 'tool')
  return files.length > 0
}

/** Dollars as the terminals write them: '$1,240'. */
export const money = (x: number): string => '$' + String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')
