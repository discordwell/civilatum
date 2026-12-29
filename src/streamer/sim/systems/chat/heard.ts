// It hears him: the words he says or types reach the sim as heard, and a few viewers answer what he talked about, one of
// them with the oddest word of his. That word is never kept, nor is any other: the line holds a number for it, and the
// page fills it in from memory (ui/windows/chat/heard.ts), so nothing he said is in a save.
import { ASKED_CHAT, HEARD, NEVER_QUOTED, ODD_WORD_CHAT, PLAIN_SHORT, PLAIN_WORDS, TALKED_CHAT } from '../../../content/chat'
import { randInt } from '../../rng'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { soundKey } from '../senses/sound'
import type { SensesEvent } from '../senses/types'
import { matchWords } from './match'
import { echo } from './feed'
import { deadThere, stageOf } from './stage'
import { CHAT } from './tuning'

type Words = Extract<SensesEvent, { type: 'stream/words' }>

const PLAIN: ReadonlySet<string> = new Set([...PLAIN_WORDS, ...PLAIN_SHORT].map(soundKey))
/** What he may say of each thing, as sound keys: a word, or a few in a row. */
const HEARS = HEARD.map((h) => h.hears.map(matchWords))
/** Every word that has an answer of its own: nobody throws it back too. */
const ANSWERED: ReadonlySet<string> = new Set(HEARS.flat(2))

const says = (words: readonly string[], phrase: readonly string[]): boolean =>
  words.some((_, i) => phrase.every((p, j) => words[i + j] === p))

const letters = (raw: string): string => raw.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')

/** Is it a word chat would stop at: long enough, no ordinary one, and none that nobody should say. */
function odd(raw: string): boolean {
  const w = letters(raw)
  const key = soundKey(w)
  if (w.length < 3 || w.length > 16 || !/^[\p{L}'-]+$/u.test(w) || NEVER_QUOTED.test(w)) return false
  const stem = key.replace(/(?:s|ed|ing|ly)$/, '')
  return ![key, stem, `${stem}e`].some((k) => PLAIN.has(k) || ANSWERED.has(k))
}

/** The word of his that they would throw back: the longest of the odd ones, or the longest that may be said again at all. */
export function oddWord(raw: readonly string[]): string | null {
  const words = raw.some(odd) ? raw.filter(odd) : raw.filter((w) => letters(w).length >= 3 && letters(w).length <= 16 && !NEVER_QUOTED.test(letters(w)))
  return words.length === 0 ? null : letters(words.reduce((a, b) => (b.length > a.length ? b : a)))
}

/** Every word of it may be said again, and one of them is odd. */
export const oddLine = (raw: readonly string[]): boolean => raw.some(odd) && !raw.some((w) => NEVER_QUOTED.test(letters(w)))

const QUESTION = /^(?:who|what|whats|why|how|when|where|which|should|can|could|do|does|did|is|are|am|will|would|have|has)$/
const asks = (raw: readonly string[]): boolean => raw.at(-1)!.endsWith('?') || QUESTION.test(letters(raw[0]!))

/** A big moment is on: chat is loud about that, and one of them hears him all the same. */
const loud = (s: GameState): boolean => typeof stageOf(s)?.loud === 'number'

/** A few viewers answer him, the first of them marked as meant for him, so that he sees he was heard. */
function answer(s: GameState, lines: readonly string[]): void {
  echo(s, lines, 1, { delay: CHAT.firstDelay, paint: 'mention' })
  if (!loud(s)) echo(s, lines, randInt(s.chat.dice, CHAT.answers[0], CHAT.answers[1]) - 1, { delay: CHAT.answerDelay })
}

/** Somebody throws his word back, and somebody else takes it up. */
function quote(s: GameState, raw: string): void {
  const id = s.nextId++
  emit(s, { type: 'chat/quote', id, word: letters(raw) })
  s.chat.quotedAt = s.clock.sec
  const vars = { said: `{said${id}}`, SAID: `{SAID${id}}` }
  echo(s, ODD_WORD_CHAT.slice(0, 1), 1, { vars, delay: CHAT.firstDelay, rest: CHAT.quoteGapSec, paint: 'mention' })
  echo(s, ODD_WORD_CHAT.slice(1), 1, { vars, delay: CHAT.secondDelay })
}

/**
 * The line he is saying, so far; `taken`: it named a viewer, who speaks for himself. Words come as
 * they are said, the whole line each time, so chat answers in the middle of a long one; the last word of a line that
 * goes on may not be all there yet.
 */
export function heard(s: GameState, ev: Words, taken: boolean): void {
  const c = s.chat
  const now = s.clock.sec
  if (c.hearing && now - c.hearing.at > CHAT.pauseSec) c.hearing = null // its end never came
  const h = (c.hearing ??= { at: now, topics: [], quoted: false, taken: false })
  h.at = now
  h.taken ||= taken
  if (ev.final) c.hearing = null
  if (h.taken) return
  HEARS.forEach((phrases, i) => {
    const { on } = HEARD[i]!
    if ((on && !deadThere(s)) || h.topics.length >= CHAT.topicsALine || h.topics.includes(i) || !phrases.some((p) => says(ev.words, p))) return
    if (h.topics.length === 0 && now - c.answeredAt < CHAT.topicGapSec) return
    h.topics.push(i)
    c.answeredAt = now
    answer(s, HEARD[i]!.says)
  })
  const whole = ev.final ? ev.raw : ev.raw.slice(0, -1)
  if (!h.quoted && now - c.quotedAt >= CHAT.quoteGapSec) {
    const words = whole.filter(odd)
    if (words.length > 0) {
      h.quoted = true
      quote(s, words.reduce((a, b) => (b.length > a.length ? b : a)))
    }
  }
  if (!ev.final || h.topics.length > 0 || h.quoted || now - c.answeredAt < CHAT.topicGapSec) return
  c.answeredAt = now
  if (asks(ev.raw)) answer(s, ASKED_CHAT)
  else if (ev.raw.length >= 3) answer(s, TALKED_CHAT)
}
