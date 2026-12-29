// What a terminal window shows, read off the sim as a player reads the screen: its state, the prompt line split
// around the cursor, a tool line's parts, what Claude said last. And what a key does in a focused terminal, as
// actions. Pure: the body draws these, and no rule lives here.
import type { FeatureId } from '../../../builds'
import { cursorAt, keyedChars, typesText } from '../../../../ui/typing/model'
import {
  AGENTS,
  lettersToSend,
  nextUp,
  showingTurn,
  termOf,
} from '../../../sim/systems/agents'
import type { Line, PromptLine, Slip as SlipOf, Terminal } from '../../../sim/systems/agents/types'
import { shownOn } from '../../../sim/systems/desk'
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

/** A prompt has just ended: its bar and its name stand this much longer, for the last flag and for what he lifts. */
export const DONE_SEC = 2.6
export const justDone = (t: Terminal): boolean =>
  !t.job && t.idleSec < DONE_SEC && t.lines.some((l) => l.kind === 'receipt')

/** The feature the terminal is on: its job's, also just after it, else the ticket its next prompt would take. */
export const featureOf = (s: GameState, t: Terminal): FeatureId | null =>
  t.job?.feature ?? (justDone(t) ? t.feature : null) ?? nextUp(s, t)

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

/**
 * The prompt line around the cursor: what is typed, the punctuation the next key fills in, the next letter, the
 * rest.
 */
export interface PromptParts {
  cut: boolean // the start is not shown: a long line keeps its cursor in view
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

/** A permission prompt's line comes as "? Allow: ... [Y] [N]"; the question mark and the answers are drawn. */
const ANSWERS = /\s*\[Y\] \[N\]$/
export const questionOf = (l: Line): string =>
  l.kind === 'ask' ? l.text.replace(/^\?\s*/, '').replace(ANSWERS, '') : l.text

/** What Claude said last, to you. A new session has said one thing. */
export function lastSaid(t: Terminal): Line {
  const says = (l: Line): boolean =>
    l.kind === 'reply' || l.kind === 'error' || l.kind === 'warn' || (l.kind === 'ask' && !ANSWERS.test(l.text))
  return [...t.lines].reverse().find(says) ?? { kind: 'ask', text: 'Tell me what to build.' }
}

/** What he has just allowed himself, once his stamp has come down on it. */
export const slipOf = (s: GameState, t: Terminal): SlipOf | null => {
  const sec = t.slip ? s.clock.sec - t.slip.at : -1
  return sec >= 0.5 && sec < AGENTS.slipSec ? t.slip! : null
}

/** Is there room for a prompt of his: Claude is free, or on something of his own, or nothing is in line behind what he does. */
export const takesOne = (t: Terminal): boolean => !t.job || t.job.own === true || t.prompt.kind === 'steer' || !t.next

/** Enter sends the prompt, now or in line, and interrupts nothing. */
export const canSend = (t: Terminal): boolean => t.prompt.at > 0 && keysToSend(t.prompt) === 0 && takesOne(t)

/** A place inside a terminal on the stream, in its own pixels. */
export interface Room {
  x: number
  y: number
  w: number
  h: number
}

/** Where your head begins, in the box of your face: the top of that is air. */
export const headTop = (face: Room): number => Math.round(face.y + face.h * 0.05)

/**
 * The part of `all` your face leaves free: beside it or above it, whichever has more room for a picture `w` by `h` with
 * `over` pixels of words on top of it.
 */
export function roomBeside(all: Room, face: Room | null, w: number, h: number, over = 0): Room {
  if (!face) return all
  const left = face.x + face.w / 2 > all.x + all.w / 2
  const beside = left ? { ...all, w: face.x - all.x } : { ...all, x: face.x + face.w, w: all.x + all.w - face.x - face.w }
  const above = { ...all, h: face.y - all.y }
  const fits = (r: Room): number => Math.min(r.w / w, (r.h - over) / h)
  return fits(beside) >= fits(above) ? beside : above
}

/**
 * He came out of a game only for this: it has the keys again. A newcomer said Yes to Claude, went on shooting, and wrote "finish the"
 * into the prompt while he was eaten (2026-12-29).
 */
const keysBack = (s: GameState): Action[] => {
  const { lent } = s.desk
  return lent && shownOn(s.desk).includes(lent) ? [{ type: 'desk/focus', pane: lent }] : []
}

/** A question stands this long before it takes an answer: a hand on its way to what was there before it presses nothing. */
const SETTLE_SEC = 0.4
export const settled = (s: GameState, t: Terminal): boolean => s.clock.sec - (t.job?.pass.ask?.since ?? -SETTLE_SEC) >= SETTLE_SEC

/**
 * What a key does in a focused terminal (look.md 6): letters and the space fill the prompt (typed or mashed), Enter
 * sends, 1, 2 and, where it has the third button, 3 answer a permission prompt (Y and N would be letters of the prompt). Null when the key is not the terminal's; held keys do nothing.
 */
export function terminalKey(k: KeyPress, s: GameState, term: number, mode: TypingMode): Action[] | null {
  const t = termOf(s, term)
  if (!t) return null
  const ask = t.job?.pass.ask?.state === 'asking' ? t.job.pass.ask : null
  // Yes is the dark one, and Enter had done nothing (a newcomer, 2026-12-29): with nothing typed it says yes.
  const answers = ask !== null && (k.key === '1' || k.key === '2' || (k.key === '3' && ask.third === true) || (k.key === 'Enter' && t.prompt.at === 0))
  if (!answers && k.key !== 'Enter' && !typesText(k.key)) return null
  if (k.repeat) return []
  if (answers) {
    if (!settled(s, t)) return []
    return [{ type: 'agents/answer', term, allow: k.key !== '2', ...(k.key === '3' && { always: true }) }, ...(t.prompt.at === 0 ? keysBack(s) : [])]
  }
  // Where any key writes, Enter does too, until there is enough to send. It had done nothing, and said nothing (a stranger, 2026-12-29).
  if (k.key === 'Enter' && mode === 'mash' && keysToSend(t.prompt) > 0 && takesOne(t)) return [{ type: 'agents/mash', term, keys: 1 }]
  // Shouted down with all its letters, a wrong turn needs him no more.
  if (k.key === 'Enter') return [{ type: 'agents/send', term }, ...(t.prompt.kind === 'steer' && keysToSend(t.prompt) === 0 ? keysBack(s) : [])]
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
