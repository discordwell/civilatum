// It hears him: the words he says or types reach the sim as heard, and a few viewers answer what he talked about, one of
// them with the oddest word of his. That word is never kept, nor is any other: the line holds a number for it, and the
// page fills it in from memory (ui/windows/chat/heard.ts), so nothing he said is in a save.
import { ASKED_CHAT, HEARD, NEVER_QUOTED, ODD_WORD_CHAT, PLAIN_SHORT, PLAIN_WORDS, TALKED_CHAT } from '../../../content/chat'
import type { Repeats } from '../../../content/happenings/script'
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

/** `phrase` stands in it, word after word. */
export const says = (words: readonly string[], phrase: readonly string[]): boolean =>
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

/** As it is typed again: without what stands round it, numbers too. */
const bare = (raw: string): string => raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
const mayBeSaid = (w: string): boolean => w.length <= 16 && !NEVER_QUOTED.test(w)
const longest = (words: readonly string[]): string | null => (words.length === 0 ? null : words.reduce((a, b) => (b.length > a.length ? b : a)))
/** All of it, if every word may be said again and it is no longer than that. */
const whole = (words: readonly string[], letters: number): string | null => {
  const line = words.join(' ')
  return line !== '' && line.length <= letters && words.every(mayBeSaid) ? line : null
}

/** How he may put a wish. What is left is the thing. */
const WISHES = [
  /^(?:(?:well|ok|okay|um|uh|hey|hi|hello|yo|so|please|bro|man|guys|honestly|maybe|just|actually|like|hmm|yes|yeah|oh) )+/,
  /^(?:i|we)(?: really| just| only| also| kinda| desperately| badly| do)* (?:need|want|wanna|could use|would like|would love|would kill for|wish for|wish i had|miss|lost|have to|gotta|gotta have) /,
  /^(?:(?:all|what) i (?:really )?(?:need|want) is|i'?d (?:like|love|kill for)|i'?m (?:looking for|out of)|how about|what about|(?:do )?(?:you|u) (?:got|have)|got any) /,
  /^(?:can|could|would|will) (?:you|u|someone|somebody|anyone|anybody|i|we) (?:please )?(?:get|give|bring|find|buy|have|make|send|steal|lend)(?: (?:me|us))? /,
  /^(?:get|give|bring|find|buy|make|send|steal|lend) (?:me|us) /,
  /^(?:to|any|for) /,
]
const HIS: Readonly<Record<string, string>> = { my: 'his', me: 'him', mine: 'his', myself: 'himself', i: 'he' }

/** "I need a new car, please": a new car. */
function wish(words: readonly string[]): string | null {
  const said = words.join(' ')
  const what = WISHES.reduce((x, how) => x.replace(how, ''), `${said} `).trim().replace(/(?: (?:please|pls|plz|thanks|thank you|thx|bro|man|guys|sir|lol|right now|now))+$/, '')
  const cut = what.split(' ').length > 4 ? what.replace(/ (?:that|which|who|so|because|cause|for|and|but|if|when|before|or|until|with) .*$/, '') : what
  return whole(cut.split(' ').filter((w) => w !== '').map((w) => HIS[w] ?? w), 26)
}

/**
 * What of his words goes round among those who have come: the longest of the odd ones, or all of a short line in which nothing is
 * odd, or its longest word; or what they are after (content/happenings `repeats`). Null: nothing in it can be said again.
 */
export function goesRound(raw: readonly string[], repeats?: Repeats): string | null {
  const words = raw.map(bare).filter((w) => w !== '')
  const word = longest(words.filter(odd)) ?? longest(words.filter(mayBeSaid))
  if (repeats === 'word') return word
  if (repeats === 'wish') return wish(words) ?? word
  return whole(words, repeats === 'line' ? 34 : words.some(odd) ? 0 : 26) ?? word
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
