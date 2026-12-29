// What chat may say next: no sentence twice in a minute and a half, and what a line's blanks hold. Chat's words have dice of
// their own (chat.dice), so no line written, reworded or left out ever moves the game's.
import { EMOTES, FOLLOWS, ONCE_A_RUN } from '../../../content/chat'
import { CHANNEL_TOKENS } from '../../../identity/tokens'
import { pick, randInt } from '../../rng'
import type { GameState } from '../../types'
import { CLOCK } from '../clock/tuning'
import { chatter, hash, monthsOf } from './names'
import { sayable } from './needs'
import { CHAT } from './tuning'

/** What a line is, worked out once: the pools are read many times a second. */
const once = <T>(of: (text: string) => T): ((text: string) => T) => {
  const known = new Map<string, T>()
  return (text) => {
    let v = known.get(text)
    if (v === undefined) known.set(text, (v = of(text)))
    return v
  }
}

// ---------- blanks ----------

/** What fills a line's blanks: a word, or a number written as chat types it. */
export type Vars = Readonly<Record<string, string | number>>

/** 612, 48k: a crowd as chat types it. */
const inK = (n: number): string => (n < 1000 ? String(Math.round(n)) : `${Math.round(n / 1000)}k`)
/** The blanks a line may leave to guess(); one with any other is said only where its caller fills it. */
const GUESSED = new Set(['name', 'to', 'day', 'crowd', 'months', 'amount'])
const blanksOf = once((text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).filter((k) => !CHANNEL_TOKENS.has(k)))
const fills = (text: string, vars: Vars): boolean =>
  blanksOf(text).every((k) => GUESSED.has(k.toLowerCase()) || k in vars || k.toLowerCase() in vars)

const inCaps = (k: string): boolean => /[A-Z]/.test(k) && k === k.toUpperCase()

/** A blank the caller gave nothing for. */
function guess(s: GameState, k: string): string {
  switch (k) {
    case 'name':
    case 'to':
      return chatter(s)
    case 'day':
      return String(s.clock.day)
    case 'crowd':
      return inK(s.audience.viewers)
    case 'months':
      return String(monthsOf(s, chatter(s)))
    case 'amount':
    case 'now':
      return String(s.gacha.bet)
    case 'trick':
      return 'flip'
    case 'work':
    case 'build':
      return 'the game'
    case 'unit':
      return 'meters'
    case 'said':
      return 'that'
    default:
      return String(randInt(s.chat.dice, 2, 9))
  }
}

/**
 * Fill a line's blanks: {name} and {to} a viewer, {count}, {amount}, {now}, {minutes}, {months}, {day}, {crowd}, {n},
 * {need}, {unit}, {sec}, {bugs}, {trick}, {work}, {build}, {said}, {quote}; in capitals ({TRICK}) the same in capitals. The
 * channel's tokens ({ch} and the rest) stay as they are: the sim never knows the name, and the view fills them.
 */
export function fill(s: GameState, text: string, vars: Vars = {}): string {
  if (!text.includes('{')) return text
  return text.replace(/\{(\w+)\}/g, (_, k: string) => {
    if (CHANNEL_TOKENS.has(k)) return `{${k}}`
    const low = k.toLowerCase()
    const v = vars[k] ?? vars[low]
    const t = v === undefined ? guess(s, low) : typeof v === 'number' ? v.toLocaleString('en-US') : v
    return inCaps(k) && !t.startsWith('{') ? t.toUpperCase() : t
  })
}

// ---------- nothing twice ----------

/** ?, zzz, LMAOOO, NAHHHH, 1: noise a whole crowd makes at once. */
const NOISE = /^(?:[?!.]+|\d+|z+|lma+o+|no+|na+h+|hmm+|first|same|wait|nice|\\+\\d+)$/i
const words = (text: string): string[] => text.split(/\s+/)

/** A line anybody may type at any time, as often as they like: emotes and noise. Every other one is one viewer's. */
export const isCry = once((text) => words(text).every((w) => w in EMOTES || NOISE.test(w)))

/** Two different words or more that are not a cry: at most CHAT.sentencesPerSec of these are said in any second. */
export const isSentence = (text: string): boolean => !isCry(text) && new Set(words(text)).size > 1

/** Four words and more are somebody's own: whoever hears them again the next day knows that nobody is there. */
const isLong = once((text) => words(text).length > 3)

/** 'PLAY IT' and 'play it' are one line, and so is '@{ch} play it'. */
const keyOf = once((text) =>
  hash(text.toLowerCase().replace(/@?\{ch\}/g, '').replace(/[^a-z0-9{}$]+/g, ' ').trim(), 17).toString(36),
)

/** The second of the run it is. */
const runSec = (s: GameState): number => Math.round((s.clock.day - 1) * CLOCK.liveSec + s.clock.sec)

/** How long a line rests once it has been said: seconds, or the rest of the day. One of four words and more: CHAT.longRestSec instead of either. */
export type Rest = number | 'day'

function rested(s: GameState, text: string, rest: Rest): boolean {
  const before = FOLLOWS[text]
  if (before !== undefined && s.chat.said[keyOf(before)] === undefined) return false
  const last = s.chat.said[keyOf(text)]
  if (last === undefined) return true
  if (ONCE_A_RUN.has(text)) return false
  if (isLong(text) && (rest === 'day' || rest === CHAT.restSec)) return runSec(s) - last >= CHAT.longRestSec
  return rest === 'day' ? !saidToday(s, text) : runSec(s) - last >= rest
}

/** Somebody has said this today. */
export const saidToday = (s: GameState, text: string): boolean =>
  (s.chat.said[keyOf(text)] ?? -1) >= (s.clock.day - 1) * CLOCK.liveSec

/** Somebody has said this, or is about to. */
export const noteSaid = (s: GameState, text: string): void => {
  s.chat.said[keyOf(text)] = runSec(s)
}

/**
 * One of `lines` that chat can say now and nobody has lately, unfilled: one nobody has said all run while there is one,
 * else one of those said longest ago. Null when all of them rest.
 */
export function fresh(s: GameState, lines: readonly string[], vars: Vars = {}, rest: Rest = CHAT.restSec): string | null {
  const free = sayable(s, lines).filter((x) => fills(x, vars) && rested(s, x, rest))
  if (free.length === 0) return null
  const never = free.filter((x) => s.chat.said[keyOf(x)] === undefined)
  if (never.length > 0) return pick(s.chat.dice, never)
  const byAge = free.sort((a, b) => s.chat.said[keyOf(a)]! - s.chat.said[keyOf(b)]!)
  return pick(s.chat.dice, byAge.slice(0, Math.ceil(byAge.length / 3)))
}
