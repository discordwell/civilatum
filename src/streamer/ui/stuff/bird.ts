// What the parrot says. The sim knows when (sim/systems/stuff/bird.ts); the words are here, in this page's memory and in no save,
// as those that chat throws back are. After a reload it knows only his ready-made lines, until he talks again.
import { CALLOUT_LINES, NEVER_QUOTED } from '../../content/chat'
import { CLOCK } from '../../sim/systems/clock'
import { handsOnGame } from '../../sim/systems/senses'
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
let lines: Line[] = []
const runSec = (s: GameState): number => (s.clock.day - 1) * CLOCK.liveSec + s.clock.sec

/** He said this on the stream: typed, picked, called out or into the microphone. */
export function birdHeard(text: string): void {
  const line = text.trim()
  if (line !== '') lines = [...lines, { text: line, at: runSec(getState()), used: false }].slice(-KEPT)
}

const wordsOf = (text: string): string[] =>
  text
    .replace(/[^\p{L}\p{N}'’$%\s-]+/gu, ' ')
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w))
/** Nobody on a stream says that word, and it least of all. */
const clean = (w: string): string => (NEVER_QUOTED.test(w) ? 'bleep' : w)

/** His last two words. One word is worth saying twice. */
export function lastTwo(text: string): string {
  const w = wordsOf(text).slice(-2).map(clean)
  return (w.length === 1 ? [w[0]!, w[0]!] : w).join(' ').toUpperCase()
}

/** What a man says before it goes wrong. */
const BOLD =
  /^(easy|ez|never|always|trust|promise|last|best|win|winning|won|money|rich|jackpot|relax|safe|fixed|fix|works|perfect|sure|control|lucky|free|good|great|cant|can't|wont|won't|dont|don't|nobody|guaranteed|finally|professional|skill|clean|got|watch|quit|stop|done|fine|again|today|mom|love)$/i

/** Nobody stops talking after one of these. */
const GOES_ON = /^(i|im|i'm|is|are|was|the|a|an|to|of|and|or|but|my|your|for|so|this|that|it|its|it's|will|gonna|with|in|on|at|if|be|we|he|you|just|really|very)$/i
/** So many words of it at most. */
const MOST = 7
/** Nor begins with one of these. */
const CAME_BEFORE = /^(and|to|in|of|or|is|are|am|that|than|then|more|a|the)$/i

/** The best few words in a row of a line, and how much they are worth: bold ones, to the end of a thought. */
function boldest(text: string): { words: string[]; score: number } {
  const w = wordsOf(text)
  let best = { words: w.slice(-MOST), score: -Infinity }
  for (let from = 0; from < w.length; from++)
    for (let to = from + 1; to <= Math.min(w.length, from + MOST); to++) {
      const some = w.slice(from, to)
      const score = some.filter((x) => BOLD.test(x)).length * 2 + (to === w.length ? 1 : GOES_ON.test(some.at(-1)!) ? -3 : 0) - (from > 0 && CAME_BEFORE.test(some[0]!) ? 1 : 0) + some.length * 0.08
      if (score > best.score) best = { words: some, score }
    }
  return best
}

/** The boldest thing he said a while ago: he will have said something by then. Yesterday's is better, and once is enough. */
function oldWords(s: GameState): string | null {
  const now = runSec(s)
  let best: { line: Line; words: string[]; score: number } | null = null
  for (const line of lines) {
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
if (typeof window !== 'undefined') Object.assign(window, { stuffBird: { lastTwo, boldest } }) // for scripts

/** Nothing of his is remembered here: a line he has ready for the game he is in. */
const readyWords = (s: GameState): string => {
  const pool = CALLOUT_LINES[handsOnGame(s) ?? 'deadwatch']
  return lastTwo(pool[s.nextId % pool.length]!)
}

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
  if (ev.type === 'clock/end') says = null
  if (ev.type !== 'stuff/bird') return
  const last = lines.at(-1)
  const text = (ev.old ? oldWords(s) : null) ?? (last ? lastTwo(last.text) : readyWords(s))
  says = { text, old: ev.old, id: ev.id, from: performance.now() }
  rememberWord(ev.id, text.toLowerCase())
  birdSpeaks(text, ev.old)
})
