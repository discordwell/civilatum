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

/** The boldest thing he said a while ago, five words of it at most: he will have said something by then. */
function oldWords(s: GameState): string | null {
  const now = runSec(s)
  let best: { line: Line; score: number; at: number } | null = null
  for (const line of lines) {
    const age = now - line.at
    if (age < 40) continue
    const w = wordsOf(line.text)
    const bold = w.map((x) => BOLD.test(x))
    const score = bold.filter(Boolean).length * 2 + (w.length >= 3 ? 1.5 : 0) + (age > CLOCK.liveSec / 2 ? 1.5 : 0) - (line.used ? 6 : 0) - w.length * 0.05
    if (!best || score >= best.score) best = { line, score, at: bold.indexOf(true) }
  }
  if (!best) return null
  best.line.used = true
  const w = wordsOf(best.line.text)
  const from = Math.max(0, Math.min(best.at < 0 ? w.length - 4 : best.at - 2, w.length - 4))
  return w.slice(from, from + 4).map(clean).join(' ').toUpperCase()
}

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
export const birdSays = (): BirdSays | null => (says && performance.now() - says.from < STAYS_MS + (says.old ? 900 : 0) ? says : null)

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
