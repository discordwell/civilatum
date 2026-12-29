// What the parrot says. The sim knows when (sim/systems/stuff/bird.ts); the words are here, in this page's memory and in no save,
// as those that chat throws back are. After a reload it knows what the terminals still show that he told a Claude.
import { NEVER_QUOTED } from '../../content/chat'
import { CLOCK } from '../../sim/systems/clock'
import type { GameState } from '../../sim/types'
import { getState, onEvents } from '../store'
import { rememberWord } from '../windows/chat/heard'
import { birdSpeaks } from './birdVoice'

interface Line {
  text: string
  at: number // second of the run
  used: boolean
}
const KEPT = 80
const runSec = (s: GameState): number => (s.clock.day - 1) * CLOCK.liveSec + s.clock.sec

/** What he told the Claudes, the one who got the last job last. */
const told = (s: GameState): Line[] =>
  [...s.agents.terminals]
    .sort((a, b) => (a.job?.id ?? 0) - (b.job?.id ?? 0))
    .flatMap((t) => t.lines.filter((l) => l.kind === 'you').map((l) => ({ text: l.text, at: runSec(s) - CLOCK.liveSec / 4, used: false })))
let heard: Line[] | null = null
const lines = (): Line[] => (heard ??= told(getState()))

/** He said this: on the stream, typed, picked, called out or into the microphone, or to a Claude. */
export function birdHeard(text: string): void {
  const line = text.trim()
  if (line !== '') heard = [...lines(), { text: line, at: runSec(getState()), used: false }].slice(-KEPT)
}

const wordsOf = (text: string): string[] =>
  text
    .replace(/[^\p{L}\p{N}'’$%\s-]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w))
/** Nobody on a stream says that word, and it least of all. */
const clean = (w: string): string => (NEVER_QUOTED.test(w) ? 'bleep' : w)

/** Words that say nothing by themselves, and lean on what stands before them. */
const SMALL =
  /^(i|im|i'm|is|are|am|was|the|a|an|to|of|and|or|but|my|your|his|her|for|this|that|it|its|it's|will|gonna|with|in|on|at|if|be|we|he|she|you|they|me|him|them|us|about|from|as|by|up|out|do|can|could|would|should|has|have|had|so|not|than|like|then|very|just|there)$/i
/** Whoever something is done to: without who does it that is half a thought. */
const WHOM = /^(me|him|her|us|them|you|it)$/i

/**
 * His last two words; where they lean on what is before them, one or two of that as well: SURE OF IT, NOBODY TOUCHES ME. One word is worth saying twice, but
 * after another one: "ice cream? no. after" is NO. AFTER.
 */
export function lastWords(text: string): string {
  const said = text.split(/[.!?]+(?=\s|$)/).filter((x) => /[\p{L}\p{N}]/u.test(x)).map((x) => wordsOf(x).map(clean))
  const w = said.at(-1) ?? wordsOf(text).map(clean)
  if (w.length === 1 && said.at(-2)?.length === 1) return `${said.at(-2)![0]}. ${w[0]}`.toUpperCase()
  // It is chat he tells it to.
  if (w.length > 2 && /^(chat|bro)$/i.test(w.at(-1)!)) w.pop()
  let from = Math.max(0, w.length - (WHOM.test(w.at(-1) ?? '') ? 3 : 2))
  while (from > 0 && w.length - from < 4 && SMALL.test(w[from]!)) from--
  return (w.length === 1 ? [w[0]!, w[0]!] : w.slice(from)).join(' ').toUpperCase()
}

/** What a man says before it goes wrong, and what he should never have said at all. */
const BOLD =
  /^(best|win|wins|winning|won|money|rich|relax|fixed|fix|works|sure|control|lucky|free|good|great|cant|can't|wont|won't|dont|don't|finally|skill|clean|got|watch|quit|stop|done|fine|again|today|mom|love|worked|ready|beat|finished|calm|genius|cinema|easier)$/i
const BOLDEST =
  /^(easy|ez|never|always|trust|promise|nobody|guaranteed|guarantee|jackpot|safe|perfect|professional|impossible|unbeatable|definitely|literally|nothing|mistakes?|billionaire)$/i
const worthOf = (w: string): number => (BOLDEST.test(w) ? 3 : BOLD.test(w) ? 1.5 : 0)

/** Another thought begins with one of these; with `so` only before somebody (so i said, but not: so good). */
const TURNS = /^(and|but|because|cause|cuz|if|when|then|or|until|while|chat|guys|bro)$/i
const WHO = /^(i|im|i'm|i'll|ill|we|we're|you|he|she|it|its|it's|they|this|that|there|theres|there's|nobody|everybody|chat|my)$/i
/** A thought can be picked up at one of these as well as at its beginning. */
const STARTS = (w: string): boolean => WHO.test(w) || /^(the|no|not|how|what|watch|trust)$/i.test(w) || worthOf(w) > 0
/** So many words of it at most. */
const MOST = 8

/** A line in its thoughts: where he set them apart, and before a word that turns to another. */
function thoughts(text: string): string[][] {
  const out: string[][] = []
  for (const part of text.split(/[.!?,;:]+(?=\s|$)|\n|\s[-–—]\s/)) {
    let now: string[] = []
    const w = wordsOf(part)
    for (const [i, x] of w.entries()) {
      if (now.length > 0 && (TURNS.test(x) || (/^so$/i.test(x) && WHO.test(w[i + 1] ?? '')))) {
        out.push(now)
        now = []
      }
      now.push(x)
    }
    if (now.length > 0) out.push(now)
  }
  return out
}

/** The best few words in a row of a line, always to the end of a thought, and how bold they are. */
function boldest(text: string): { words: string[]; score: number } {
  const all = thoughts(text)
  let best = { words: wordsOf(text).slice(-MOST), score: -Infinity }
  for (let end = 0; end < all.length; end++)
    for (let first = end; first >= 0; first--) {
      const w = all.slice(first, end + 1).flat()
      const own = all[first]!.length
      for (let from = Math.max(0, w.length - MOST); from < own; from++) {
        const some = w.slice(from)
        const start = from === 0 && !TURNS.test(some[0]!) ? 0.6 : STARTS(some[0]!) ? (/^the$/i.test(some[0]!) ? 0.2 : 0.5) : -1.5
        const score = Math.min(7, some.reduce((a, x) => a + worthOf(x), 0)) + start + Math.min(some.length, 5) * 0.12 - (first < end ? 0.4 : 0)
        if (score > best.score) best = { words: some, score }
      }
    }
  return best
}

/** The boldest thing he said a while ago: he will have said something by then. Yesterday's is better, and once is enough. */
function oldWords(s: GameState): string | null {
  const now = runSec(s)
  let best: { line: Line; words: string[]; score: number } | null = null
  for (const line of lines()) {
    const age = now - line.at
    if (age < 20) continue
    const { words, score } = boldest(line.text)
    const worth = score + (age > CLOCK.liveSec / 2 ? 1.5 : 0) - (line.used ? 6 : 0)
    if (!best || worth >= best.score) best = { line, words, score: worth }
  }
  if (!best) return null
  best.line.used = true
  return best.words.map(clean).join(' ').toUpperCase()
}
if (typeof window !== 'undefined') Object.assign(window, { stuffBird: { lastWords, boldest } }) // for scripts

export interface BirdSays {
  text: string
  old: boolean
  id: number
  from: number // page time, ms
}
let says: BirdSays | null = null
const STAYS_MS = 2600

/** What stands in its bubble now. */
export const birdSays = (): BirdSays | null => (says && performance.now() - says.from < STAYS_MS + (says.old ? 500 : 0) ? says : null)

onEvents((ev, s) => {
  // What a microphone heard; typed words come by birdHeard, and are heard too.
  if (ev.type === 'stream/words' && ev.final && s.senses.config.mic !== 'off') birdHeard(ev.raw.join(' '))
  if (ev.type === 'agents/sent') birdHeard(ev.said)
  if (ev.type === 'gacha/called' && !ev.right) birdHeard(ev.side < 0 ? 'left' : 'right')
  if (ev.type === 'clock/end') says = null
  if (ev.type !== 'stuff/bird') return
  const last = lines().at(-1)
  const text = (ev.old ? oldWords(s) : null) ?? (last ? lastWords(last.text) : 'HELLO')
  says = { text, old: ev.old, id: ev.id, from: performance.now() }
  rememberWord(ev.id, text.toLowerCase())
  birdSpeaks(text, ev.old)
})
