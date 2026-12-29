// One line at a time, under the mirror. Something dangerous cuts in, and whoever was interrupted goes on afterwards, once. What waits for
// its turn is forgotten as soon as the thing it is about has gone by: a joke that comes late has no cause.
import { roll } from '../../ride'
import type { State } from '../../types'
import { AGAIN, FAST, RANK, SCENES, WAITS, type Cause, type Line, type Speaker } from './lines'
import type { Trip } from './state'

/** The lines of a scene that are still to be said, and until when it may begin: a tick, and metres along the road. */
interface Scene { cause: Cause; lines: Line[]; tick: number; way: number; /** Somebody has cut in once already. */ cut?: boolean }
export interface Talk {
  /** What is being said, since when and until when. */
  now: (Line & { cause: Cause; from: number; to: number }) | null
  /** The scene it belongs to: what follows in it. */
  on: Scene | null
  next: Scene[]
  /** The tick the last line ended, or before which nobody says anything. */
  still: number
  /** Which ways of a scene have been told in this round, and which have been begun. */
  told: Record<string, number[]>
  begun: string[]
  /** How many scenes. */
  count: number
}
export const newTalk = (): Talk => ({ now: null, on: null, next: [], still: 0, told: {}, begun: [], count: 0 })
/** Seconds of peace before somebody chats; and before somebody says something about what one sees. */
const PEACE = 1.5, BREATH = 0.35
/** The longest line there is room for, and what somebody says who was interrupted. */
const ROOM = 44, ANYWAY = 'Anyway. '
const NEVER = 1e9
const long = (text: string) => 1.2 + text.length * 0.05
const rank = (cause: Cause): number => RANK[cause] ?? 1
/** How long a line stands there, in seconds: what one screams goes by faster. */
const stands = (cause: Cause, text: string) => (rank(cause) === 3 || FAST.has(cause) ? Math.max(0.9, long(text) * 0.7) : long(text))
/** How long it takes to say all of it, pauses and all, if nobody cuts in. */
export const lasts = (cause: Cause): number => Math.max(...(SCENES[cause] as readonly (readonly Line[])[]).map((lines) => lines.reduce((sum, l) => sum + (l.after ?? 0) + stands(cause, l.text), 0)))

/** Something happened that somebody has an opinion about. `once`: only the first time in a round. `upTo`: so far along the road it can
 * still be said. True if it is going to be. */
export function speak(r: Trip, s: State, cause: Cause, once = false, upTo = NEVER): boolean {
  const t = r.talk, ways = SCENES[cause] as readonly (readonly Line[])[], mine = rank(cause)
  const told = (t.told[cause] ??= [])
  if (once && told.length) return false
  let left = ways.map((_, i) => i).filter((i) => !told.includes(i))
  if (!left.length) {
    // Only what one can scream more than once comes again.
    if (!AGAIN.has(cause)) return false
    left = ways.map((_, i) => i).filter((i) => i !== told.at(-1))
    told.splice(0, told.length - 1)
    if (!left.length) left = [0]
  }
  // In order where the order matters; what they chat about when nothing happens comes as it comes.
  const way = cause === 'quiet' ? left[Math.floor(roll(s) * left.length)]! : left[0]!
  told.push(way)
  const scene: Scene = { cause, lines: [...ways[way]!], tick: s.tick + (WAITS[cause] ?? (mine ? 3.5 : 7)) * 60, way: upTo }
  t.count++
  const talks = t.on ? rank(t.on.cause) : -1
  // Danger cuts in at once, on other danger too. What has its beat lets nobody finish but danger, and who is as good as done.
  if (mine === 3 || (mine === 2 && talks < 2 && !(t.now && t.now.to - s.tick < 40 && !t.on!.lines.length))) {
    interrupt(t, s)
    t.on = scene
    t.still = s.tick
  } else t.next.push(scene)
  return true
}
/** Whoever is talking stops. If it was worth saying it comes again, but only once and only soon. */
function interrupt(t: Talk, s: State) {
  const { now, on } = t
  t.now = t.on = null
  if (!on || rank(on.cause) === 3 || on.cut) return
  const lines = [...on.lines]
  if (now && s.tick - now.from < (now.to - now.from) * 0.6) {
    const { who, text } = now, said = ANYWAY + text
    lines.unshift({ who, text: said.length > ROOM ? text : said, after: 0.2 })
  }
  if (lines.length) t.next.unshift({ ...on, lines, tick: s.tick + 240, cut: true })
}
/** Nobody says anything, for so many seconds; what they wanted to say is forgotten. */
export function hush(r: Trip, s: State, seconds: number) {
  Object.assign(r.talk, { now: null, on: null, next: [], still: s.tick + seconds * 60 })
}
/** Whether somebody has begun to say something about it. */
export const heard = (r: Trip, cause: Cause) => r.talk.begun.includes(cause)

export function stepTalk(r: Trip, s: State) {
  const t = r.talk
  if (t.now) {
    if (s.tick < t.now.to) return
    t.now = null
    t.still = s.tick
  }
  if (t.on && !t.on.lines.length) t.on = null
  t.next = t.next.filter((l) => s.tick < l.tick && r.way < l.way)
  if (!t.on) {
    const next = t.next.reduce<Scene | null>((a, b) => (a && rank(a.cause) >= rank(b.cause) ? a : b), null)
    if (!next || s.tick < t.still + (rank(next.cause) ? BREATH : PEACE) * 60) return
    t.next.splice(t.next.indexOf(next), 1)
    t.on = next
    // A scene has its own pause in front of it.
    t.still = s.tick
  }
  const { cause, lines } = t.on, line = lines[0]!
  if (s.tick < t.still + (line.after ?? 0) * 60) return
  lines.shift()
  if (!t.begun.includes(cause)) t.begun.push(cause)
  t.now = { ...line, cause, from: s.tick, to: s.tick + Math.round(stands(cause, line.text) * 60) }
  s.moments.push({ tick: s.tick, kind: 'talk', weight: 1, at: s.ride.at, power: line.text.length / ROOM, what: `${line.who}: ${line.text}` })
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
