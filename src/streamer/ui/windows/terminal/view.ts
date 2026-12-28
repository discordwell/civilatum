// What a terminal window shows, read off the sim as a player reads the screen: its state, the passes in its header, the
// prompt line split around the cursor, a tool line's parts. And what a key does in a
// focused terminal, as actions. Pure: the body draws these, and no rule lives here.
import { FEATURES } from '../../../builds'
import type { FeatureId } from '../../../builds'
import { cursorAt, keyedChars, typesText } from '../../../../ui/typing/model'
import {
  AGENTS,
  jobLeft,
  lettersToSend,
  nextSlamSec,
  nextUp,
  showingTurn,
  speedOf,
  termOf,
} from '../../../sim/systems/agents'
import type { PromptLine, Terminal } from '../../../sim/systems/agents/types'
import type { Action, GameState } from '../../../sim/types'
import type { KeyPress } from '../../keys'

/** How the player's keys fill a prompt: each letter as written (Civilatum's type mode), or any key mashed. */
export type TypingMode = 'type' | 'mash'

/**
 * Why the terminal is what it is now, most urgent first: a permission prompt or a wrong turn wants the player, PAUSE IT
 * holds everything, a job can be on hold for money, re-read after a slam, or work. Idle has no job.
 */
export type TermState = 'idle' | 'ask' | 'steer' | 'paused' | 'money' | 'reread' | 'work'

export function termState(s: GameState, t: Terminal): TermState {
  const job = t.job
  if (!job) return 'idle'
  if (job.pass.ask?.state === 'asking') return 'ask'
  if (showingTurn(job)) return 'steer'
  if (s.agents.paused) return 'paused'
  if (job.held) return 'money'
  if (job.reread > 0) return 'reread'
  return 'work'
}

/**
 * What its last prompt built, until the next one is begun: the tick and the full bar are of that, so the name is too (the
 * next feature's name stood beside the tick of the one just finished).
 */
export const builtLast = (t: Terminal): FeatureId | null => (t.job || t.prompt.at > 0 ? null : t.feature)

/** The feature the terminal is on: its job's, or what it built last, else the ticket its next prompt would take. */
export const featureOf = (s: GameState, t: Terminal): FeatureId | null => t.job?.feature ?? builtLast(t) ?? nextUp(s, t)

/** One pass of the job in the header: the lit one carries its seconds left. */
export interface Pip {
  state: 'done' | 'lit' | 'wait' | 'todo'
  left: number | null
}

/** The job's passes, or, idle, the ones a prompt would run. */
export function pips(s: GameState, t: Terminal): Pip[] {
  const job = t.job
  const n = Math.ceil((job?.sec ?? AGENTS.jobSec) / AGENTS.passSec)
  const at = job ? Math.floor(job.pass.from / AGENTS.passSec) : -1
  // A wrong turn on screen does not stop the pass; a question, PAUSE IT or a hold does.
  const held = termState(s, t)
  const waiting = held === 'ask' || held === 'paused' || held === 'money'
  return Array.from({ length: n }, (_, i) => ({
    state: !job || i > at ? 'todo' : i < at ? 'done' : waiting ? 'wait' : 'lit',
    left: job && i === at ? Math.max(0, job.reread + (job.pass.to - job.done) / speedOf(s)) : null,
  }))
}

/**
 * A busy terminal, before Enter interrupts it (play-w3f: a new player typed the next prompt while a job ran, sent it,
 * and lost it): the job's seconds still to work, and what Enter would cost, the prompt spent and the re-read the sim's
 * slam would bill. `short`: keys still to press before Enter sends at all (verify-teach-w3g-r1: from the first key
 * the band said Enter interrupts, but under the shortest prompt Enter is refused and interrupts nothing). Null while
 * idle, and while the prompt is a steer (Enter there saves the wrong turn).
 */
export interface BusyNote {
  left: number // seconds of work the job has left, at this speed
  reread: number // seconds the next slam re-reads
  short: number // keys still to press before Enter sends at all (keysToSend)
}

export function busyNote(s: GameState, t: Terminal): BusyNote | null {
  const job = t.job
  if (!job || t.prompt.kind === 'steer') return null
  return { left: Math.max(0, jobLeft(s, job)), reread: nextSlamSec(t), short: keysToSend(t.prompt) }
}

/**
 * Keys still to press before Enter sends a prompt: of the characters the sim still wants typed (lettersToSend), the
 * ones that take a key, a letter or the space between two words, in either mode; the punctuation between them fills
 * itself in (keyedChars). verify-screens-w3i-r2: "4 more keys to send" when 3 presses sent it, the comma counted.
 */
export function keysToSend(p: PromptLine): number {
  const short = lettersToSend(p)
  if (short <= 0) return 0
  const keyed = keyedChars(p.text)
  let n = 0
  for (let i = p.at; i < p.at + short; i++) if (keyed[i]) n++
  return Math.max(1, n) // the cursor on a mark before the line: the next key types past it
}

/** The prompt line around the cursor: what is typed, the punctuation the next key fills in, the next letter, the rest. */
export interface PromptParts {
  cut: boolean // the start is not shown: a long ramble keeps its cursor in view
  typed: string
  filled: string
  next: string
  rest: string
}

/** `keep`: characters of typed text to show before the cursor; the cut lands on a word's start. */
export function promptParts(p: PromptLine, keep = 64): PromptParts {
  const c = cursorAt(p.text, p.at)
  let from = Math.max(0, p.at - keep)
  if (from > 0) {
    const space = p.text.indexOf(' ', from)
    from = space >= 0 && space < p.at ? space + 1 : from
  }
  return {
    cut: from > 0,
    typed: p.text.slice(from, p.at),
    filled: p.text.slice(p.at, c),
    next: p.text[c] ?? '',
    rest: p.text.slice(c + 1),
  }
}

/** A tool line as Claude Code draws it: `Write(Workspace/Car/Wheels) 4 wheels` is the verb, its argument, the rest. */
export function toolParts(text: string): { verb: string; arg: string; rest: string } | null {
  const m = /^([A-Z][A-Za-z]*)\(([^)]*)\)\s*(.*)$/.exec(text)
  return m ? { verb: m[1]!, arg: m[2]!, rest: m[3]! } : null
}

/** A department and a feature name for the header. */
export function ticketLabel(f: FeatureId | null): { dept: string; name: string } {
  return f ? { dept: FEATURES[f].department, name: FEATURES[f].name } : { dept: 'Idle', name: 'nothing open' }
}

/**
 * What a key does in a focused terminal (look.md 6): letters and the space fill the prompt (typed or mashed), Enter
 * sends, \ swaps a shout for a ramble, 1 and 2 answer a permission prompt (Y and N would be letters of the prompt). Null when the key is not the terminal's; held keys do nothing.
 */
export function terminalKey(k: KeyPress, s: GameState, term: number, mode: TypingMode): Action[] | null {
  const t = termOf(s, term)
  if (!t) return null
  const ask = t.job?.pass.ask?.state === 'asking'
  const mine = k.key === 'Enter' || k.key === '\\' || typesText(k.key)
  if (!mine && !(ask && (k.key === '1' || k.key === '2'))) return null
  if (k.repeat) return []
  if (k.key === 'Enter') return [{ type: 'agents/send', term }]
  if (k.key === '\\') return [{ type: 'agents/form', term, form: t.form === 'short' ? 'long' : 'short' }]
  if (k.key === '1' || k.key === '2') return [{ type: 'agents/answer', term, allow: k.key === '1' }]
  return mode === 'mash' ? [{ type: 'agents/mash', term, keys: 1 }] : [{ type: 'agents/key', term, key: k.key }]
}

/** A typist does not stop the instant a wrong turn lands: keys this close together still belong to its steer. */
export const STEER_BURST_MS = 800

/**
 * The steer the player was last typing: its text, the letters it had left, and when its last key came. When the wrong
 * turn lands, the sim gives the prompt back at once (or offers the next steer), and the rest of the steer fell into
 * that prompt as red typos while its Enter sent or interrupted the job (play-first10).
 */
export interface SteerTail {
  text: string
  left: number
  ms: number
}

/**
 * What to do with key `k` in terminal `t` at `ms`, whose actions are `out`: keys in the same burst as a steer that is
 * no longer the prompt, at most its letters left and its Enter, are dropped. A pause, or a steer sent, ends the burst.
 * The tail to keep comes back with the answer.
 */
export function steerTail(
  tail: SteerTail | null,
  t: Terminal,
  k: KeyPress,
  out: Action[],
  ms: number,
): { tail: SteerTail | null; drop: boolean } {
  const typing = out.some((a) => a.type === 'agents/key' || a.type === 'agents/mash' || a.type === 'agents/send')
  if (!typing) return { tail, drop: false }
  const p = t.prompt
  const late = tail !== null && tail.text !== p.text && tail.left > 0 && ms - tail.ms <= STEER_BURST_MS
  if (late) return { tail: k.key === 'Enter' ? null : { ...tail, left: tail.left - 1, ms }, drop: true }
  if (p.kind !== 'steer' || k.key === 'Enter') return { tail: null, drop: false }
  return { tail: { text: p.text, left: p.text.length - p.at, ms }, drop: false }
}

/** Another terminal, for nothing, and the keys to it. None once the desk is full of them, or before the first. */
export function anotherTerminal(s: GameState): Action[] {
  const n = s.agents.terminals.length + 1
  return n < 2 || n > AGENTS.maxTerminals ? [] : [{ type: 'agents/open' }, { type: 'desk/focus', pane: `term:${n as 2 | 3 | 4}` }]
}
