// One line at a time, under the mirror. Something dangerous cuts in, and whoever was interrupted goes on later.
import { roll } from '../../ride'
import type { State } from '../../types'
import { SCENES, URGENT, type Cause, type Line, type Speaker } from './lines'
import type { Trip } from './state'

export interface Said extends Line { cause: string }
export interface Talk {
  /** What is being said, since when and until when. */
  now: (Said & { from: number; to: number }) | null
  next: Said[]
  /** Peace until this tick. */
  peace: number
  /** Which ways of a scene have been told in this round. */
  told: Record<string, number[]>
  /** How many scenes, and the tick of the last one. */
  count: number
  last: number
  /** The next line has had its pause. */
  waited: boolean
}
export const newTalk = (): Talk => ({ now: null, next: [], peace: 0, told: {}, count: 0, last: 0, waited: false })
/** Seconds between two lines, where a line does not say it. */
const PEACE = 1.5
const long = (text: string) => 1.2 + text.length * 0.05

/** Something happened that somebody has an opinion about. `once`: only the first time in a round. True if it will be said. */
export function speak(r: Trip, s: State, cause: Cause, once = false): boolean {
  const t = r.talk, ways = SCENES[cause] as readonly (readonly Line[])[]
  const told = (t.told[cause] ??= [])
  if (once && told.length) return false
  let left = ways.map((_, i) => i).filter((i) => !told.includes(i))
  if (!left.length) {
    // Only what one can scream more than once comes again.
    if (!URGENT.has(cause)) return false
    left = ways.map((_, i) => i).filter((i) => i !== told.at(-1))
    told.splice(0, told.length - 1)
    if (!left.length) left = [0]
  }
  // In order where the order matters; what they chat about when nothing happens comes as it comes.
  const way = cause === 'quiet' ? left[Math.floor(roll(s) * left.length)]! : left[0]!
  told.push(way)
  const lines = ways[way]!.map((l): Said => ({ ...l, cause }))
  t.count++
  t.last = s.tick
  if (URGENT.has(cause)) {
    const was = t.now
    if (was && !URGENT.has(was.cause) && s.tick - was.from < (was.to - was.from) * 0.55 && was.text.length > 12) t.next.unshift({ who: was.who, text: `Anyway. ${was.text}`.slice(0, 44), cause: was.cause })
    t.now = null
    t.peace = s.tick
    t.next = [...lines, ...t.next.filter((l) => !URGENT.has(l.cause))].slice(0, 6)
  } else {
    if (t.next.length > 3) return false
    t.next.push(...lines)
  }
  return true
}
/** Nobody says anything, for so many seconds; what they wanted to say is forgotten. */
export function hush(r: Trip, s: State, seconds: number) {
  r.talk.now = null
  r.talk.next = []
  r.talk.peace = s.tick + seconds * 60
}

export function stepTalk(r: Trip, s: State) {
  const t = r.talk
  if (t.now && s.tick >= t.now.to) {
    t.peace = s.tick + (t.next[0]?.after ?? PEACE) * 60
    t.now = null
  }
  if (t.now || s.tick < t.peace) return
  const line = t.next.shift()
  if (!line) return
  // A scene that begins has its own pause in front of it.
  if (line.after && s.tick - t.peace < line.after * 60 && !t.waited) {
    t.next.unshift(line)
    t.peace = s.tick + line.after * 60
    t.waited = true
    return
  }
  t.waited = false
  const seconds = URGENT.has(line.cause) ? Math.max(0.9, long(line.text) * 0.7) : long(line.text)
  t.now = { ...line, from: s.tick, to: s.tick + Math.round(seconds * 60) }
  s.moments.push({ tick: s.tick, kind: 'talk', weight: 1, at: s.ride.at, power: line.text.length / 44, what: `${line.who}: ${line.text}` })
}

/** How far open somebody's mouth is, 0 to 1. */
export function mouth(t: Talk, who: Speaker, tick: number): number {
  const n = t.now
  if (!n || (n.who !== who && n.who !== 'all')) return 0
  const u = (tick - n.from) / 60, loud = n.text === n.text.toUpperCase() ? 1 : 0.62
  // They are done a little before one has read it.
  if (tick > n.to - 24 || n.text === '...') return 0
  return loud * (0.35 + 0.65 * Math.abs(Math.sin(u * 13 + n.text.length)))
}
