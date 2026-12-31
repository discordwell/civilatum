import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { fleshed } from '../cast/craft/flesh'
import { say } from '../ride/moments'
import { waterAt } from '../ride/water'
import { wrap } from '../ride/tuning'
import type { Prop, State, V3, World } from '../types'
import { HALT, ONWARD, SEEN, STAYS } from './halt'
import { goalOf, highAt, justThere, liftsOf, meOf, partyOf, type LiftActor, type LiftMe } from './lift'
import { pileOf, rolls } from './pile'
import { metresTo, nextTo, onTheWay } from './route'

// Somebody waits right there. "After granny nobody says why. A tag, mountain, 935 m, nobody on his head" (a stranger, 2026-12-31): so where one gets off the next one stands within sight already, waves, and wants something else, somewhere
// else, and if it can be the other way round the island than the last one. While one looks at the two of them he has turned to that one (rules.ts `facesOn`). Whoever does not want to rides on.

/** Ticks after somebody has got off at which the next one is there: behind the light, and behind whoever looks. If there was no room, so often once more, for so long. */
const COMES = 66, TRIES = 24, GIVES_UP = 60 * 9
/** So far off he stands, the best first, in metres: whoever is small nearer, for on a phone a duckling at thirty metres is a dot. So near to a road, at best; and so far from everybody else who waits. */
const FAR = { small: [16, 19, 23, 28, 34, 42, 50], large: [22, 26, 19, 32, 40, 48, 56] } as const, SMALL = 1.7, BESIDE = 9, APART = 12
/** So many are home before those come to the road who have a place of their own to be found at (Lift.rooted). */
const FOUND = 4
/** Whoever has one of these as his way there has one that is worth it, in metres. */
const WAY = [150, 520] as const

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
/** Which way round the island it is from the one to the other: 1 or -1. */
const round = (a: V3, b: V3): number => Math.sign(wrap(Math.atan2(b[2], b[0]) - Math.atan2(a[2], a[0]))) || 1
const over = (a: V3, h: number): V3 => [a[0], a[1] + h, a[2]]

/** Who it could be, whoever suits best first. */
function whom(w: World, s: State, last: string, home: V3): { a: LiftActor; me: LiftMe; goal: V3 }[] {
  const all = liftsOf(w), done = all.filter(({ id }) => meOf(s, id)?.does === 'there').length, was = all.find(({ id }) => id === last), came = meOf(s, last)?.on
  const way = came ? round(came, home) : 0
  return all.flatMap((a) => {
    const me = meOf(s, a.id), l = a.lift, goal = me && goalOf(w, l, s)
    if (!me || !goal || me.does !== 'waits' || !l.want || (l.moves && me.rode === undefined) || me.at[1] < -900 && !l.rooted || (me.at[1] < -100 && me.at[1] > -900)) return []
    // Nor whoever sits in a box that somebody has to open first.
    if ((l.rooted && me.rode === undefined && done < FOUND) || (l.ready && !l.ready(me, s))) return []
    const far = metresTo(w, home, goal), same = !!was && (partyOf(l) === partyOf(was.lift) || goalOf(w, was.lift, s) === goal || flat(goal, home) < 30)
    return [{ a, me, goal, dear: (same ? 6 : 0) + (l.rooted && me.rode === undefined ? 2 : 0) + (way && round(home, goal) === way ? 0.6 : 0) + Math.max(0, WAY[0] - far) / 200 + Math.max(0, far - WAY[1]) / 400 - (me.rode === undefined ? 0 : 0.3) }]
  }).filter(({ dear }) => dear < 6).sort((a, b) => a.dear - b.dear)
}

/** From behind the mouse's shoulder: so far behind him, beside him (`side`: 1 to his right, -1 to his left), and so high over his foot. There one sees who it is (pair.ts). */
const SHOULDER = { back: 6.7, beside: 2.7, up: 3.1 }
export function shoulder(at: V3, to: V3, k = 1, side = 1): V3 {
  const a = Math.atan2(to[2] - at[2], to[0] - at[0]), [c, n] = [Math.cos(a), Math.sin(a)], r = SHOULDER.beside * side
  return [at[0] - c * SHOULDER.back * k - n * r, at[1] + SHOULDER.up, at[2] - n * SHOULDER.back * k + c * r]
}

/** What is drawn there and not solid, so that no ray knows of it: poppies as high as a house. The next one had stood right behind them (a stranger, 2026-12-31). */
interface Stands { x: number; y: number; z: number; high: number; r: number }
/** How high each kind of thing is, and how far it reaches round its middle: measured once. */
const sizes = new Map<string, { high: number; r: number }>()
const REACH = 62, part = new Sink()
function sizeOf(prop: Prop): { high: number; r: number } {
  part.clear()
  ;(prop.far ?? prop.draw)(part)
  const { data, n } = fleshed(part, 'outline')
  let [high, r] = [0, 0]
  for (let i = 0; i < n; i += FLOATS) [high, r] = [Math.max(high, data[i + 1]!), Math.max(r, Math.hypot(data[i]!, data[i + 2]!))]
  return { high, r }
}
/** All that there are copies of: what stands there for good, and what somebody moves (the meadow whose flowers look at him). */
interface Kind { prop: Prop; at: Float32Array; steps: number[] }
const kinds = (w: World, s: State): Kind[] => [
  ...w.copies.map(({ prop, at, n }) => ({ prop, at, steps: Array.from({ length: n }, (_, i) => i * 15) })),
  ...w.actors.flatMap((a) => (s.cast[a.id] === undefined || !a.copies ? [] : a.copies(s.cast[a.id]).map(({ prop, at, n }) => ({ prop, at, steps: Array.from({ length: n }, (_, i) => i * 12) })))),
]
const near = (at: Float32Array, i: number, from: V3): boolean => Math.hypot(at[i]! - from[0], at[i + 2]! - from[2]) < REACH
/** The next kind that stands about there and has not been measured yet: one in a tick, while one looks at the two of them. */
function measures(w: World, s: State): boolean {
  const next = kinds(w, s).find((c) => !sizes.has(c.prop.id) && c.steps.some((i) => near(c.at, i, s.ride.at)))
  if (next) sizes.set(next.prop.id, sizeOf(next.prop))
  return !!next
}
function about(w: World, s: State): Stands[] {
  return kinds(w, s).flatMap((c) => {
    const size = sizes.get(c.prop.id)
    if (!size || size.high < 1.2) return []
    return c.steps.filter((i) => near(c.at, i, s.ride.at)).map((i): Stands => {
      const k = Math.hypot(c.at[i + 6]!, c.at[i + 7]!, c.at[i + 8]!)
      return { x: c.at[i]!, y: c.at[i + 1]!, z: c.at[i + 2]!, high: size.high * k * 0.92, r: size.r * k * 0.75 }
    })
  })
}
/** Does one see that one from there, and what he thinks of over his head? */
function seen(w: World, all: readonly Stands[], eye: V3, o: V3, tall: number): boolean {
  return [tall * 0.6, tall + 1.2, tall + 3].every((h) => {
    const to = over(o, h), [dx, dz] = [to[0] - eye[0], to[2] - eye[2]], l = dx * dx + dz * dz
    return !w.solid.ray(eye, to) && all.every(({ x, y, z, high, r }) => {
      const u = ((x - eye[0]) * dx + (z - eye[2]) * dz) / l
      if (u < 0.1 || u > 1 || Math.hypot(eye[0] + dx * u - x, eye[2] + dz * u - z) > r) return true
      const at = eye[1] + (to[1] - eye[1]) * u
      return at > y + high || at < y - 0.5
    })
  })
}

/** Where he stands: on level, dry ground that one can roll straight to from here, in sight, beside a road that leads where he wants to be. */
function where(w: World, s: State, goal: V3, home: V3, high: number, size: number): { at: V3; yaw: number } | null {
  const { at } = s.ride, tall = high + size, on = onTheWay(w, at, goal, 34), to = Math.atan2(on[2] - at[2], on[0] - at[0]), others = liftsOf(w).flatMap(({ id }) => { const me = meOf(s, id); return me && me.does !== 'rides' && me.at[1] > -100 ? [me.at] : [] })
  const tries = FAR[size < SMALL ? 'small' : 'large'].flatMap((d, i) => [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3].map((k) => ({ d, a: to + k, dear: Math.abs(k) + i * 0.16 }))).sort((a, b) => a.dear - b.dear)
  const all = about(w, s)
  for (const clear of [true, false]) for (const wide of [BESIDE, 60]) for (const { d, a } of tries) {
    const x = at[0] + Math.cos(a) * d, z = at[2] + Math.sin(a) * d, g = w.solid.under(x, at[1] + 7, z)
    if (!g || Math.abs(g.y - at[1]) > 7 || g.n[1] < 0.95 || (waterAt(w, x, z) ?? -1e3) > g.y - 0.3) continue
    const o: V3 = [x, g.y, z]
    if (others.some((p) => flat(p, o) < APART) || flat(o, home) < 14 || nextTo(w, o, wide) < 0) continue
    // Past whoever has just sat down, and not over him.
    const u = Math.max(0, Math.min(1, ((home[0] - at[0]) * (x - at[0]) + (home[2] - at[2]) * (z - at[2])) / (d * d)))
    if (Math.hypot(at[0] + (x - at[0]) * u - home[0], at[2] + (z - at[2]) * u - home[2]) < 2.2) continue
    if (w.solid.touch(over(o, 1.6), 1.1).length || w.solid.ray(over(o, 0.4), over(o, 5)) || w.solid.ray(over(at, 3.4), over(o, 1.9)) || !rolls(w, at, o) || (clear && !seen(w, all, shoulder(at, o), o, tall))) continue
    return { at: o, yaw: Math.atan2(z - at[2], at[0] - x) }
  }
  return null
}

/** What `stops` remembers of it: whom somebody brought last, since when; and whoever waits for him now because of that. */
export interface NextMe { last: string; since: number; next: string; tick: number }
export const nobody = (): NextMe => ({ last: '', since: 0, next: '', tick: 0 })

/** Each tick. */
export function sendsNext(me: NextMe, w: World, s: State): void {
  const there = justThere(w, s, HALT)
  if (there && !there.mark && (there.id !== me.last || there.since !== me.since)) Object.assign(me, { last: there.id, since: there.since, next: '', tick: 0 })
  const age = s.tick - me.since
  if (me.last && !me.next && age < COMES) measures(w, s)
  // He is seen now, and calls.
  if (me.next && age === ONWARD) say(s, 'lift-calls', 2, meOf(s, me.next)!.at, 1, me.next)
  // Grandma sails down by herself.
  const sails = (meOf(s, 'grandma')?.own as { sail?: { tick: number } } | undefined)?.sail
  if (me.last && !me.next && sails && sails.tick > me.since) return void Object.assign(me, { next: 'grandma', tick: s.tick })
  if (!me.last || me.next || age < COMES || age > GIVES_UP || (age - COMES) % TRIES || s.auto || s.fall || s.held || s.rail || s.place === 'under' || pileOf(w, s).length) return
  // Whoever is still to come by himself does that (isle/first/gran.ts).
  if ((s.cast.first as { on?: boolean; had?: Record<string, number> } | undefined)?.on && (s.cast.first as { had: Record<string, number> }).had.waves === undefined) return
  while (measures(w, s));
  const home = meOf(s, me.last)!.at
  for (const { a, me: his, goal } of whom(w, s, me.last, home)) {
    const high = highAt(a.lift), spot = where(w, s, goal, home, high, a.lift.tall)
    if (!spot) continue
    Object.assign(his, { does: 'waits', since: s.tick, at: over(spot.at, high), yaw: spot.yaw, falls: [], saw: undefined, full: undefined, stop: { ...spot, n: (his.stop?.n ?? -1) + 1, tick: s.tick } } satisfies Partial<LiftMe>)
    return void Object.assign(me, { next: a.id, tick: s.tick })
  }
}
/** For how long the keys are not his. */
export const haltOf = (s: State): number => (nextOne(s) ? ONWARD + SEEN : HALT)
/** Whom he is to turn to while he stands there. */
export function nextOne(s: State): V3 | null {
  const me = s.cast.stops as NextMe | undefined, his = me?.next ? meOf(s, me.next) : undefined
  return his?.does === 'waits' && s.tick - me!.since < HALT + STAYS ? his.at : null
}
