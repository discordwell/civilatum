import { say } from '../ride/moments'
import { waterAt } from '../ride/water'
import { wrap } from '../ride/tuning'
import type { State, V3, World } from '../types'
import { HALT, ONWARD, STAYS } from './halt'
import { goalOf, justThere, liftsOf, meOf, partyOf, type LiftActor, type LiftMe } from './lift'
import { pileOf, rolls } from './pile'
import { metresTo, nextTo, onTheWay } from './route'

// Somebody waits right there. "After granny nobody says why. A tag, mountain, 935 m, nobody on his head" (a stranger, 2026-12-31): so where one gets off the next one stands within sight already, waves, and wants something else, somewhere
// else, and if it can be the other way round the island than the last one. While one looks at the two of them he has turned to that one (rules.ts `facesOn`). Whoever does not want to rides on.

/** Ticks after somebody has got off at which the next one is there: behind the light, and behind whoever looks. If there was no room, so often once more, for so long. */
const COMES = 66, TRIES = 24, GIVES_UP = 60 * 9
/** So far off he stands, the best first, in metres; so near to a road, at best; and so far from everybody else who waits. */
const FAR = [24, 28, 20, 34, 42, 50, 57], BESIDE = 9, APART = 12
/** So many are home before those come to the road who have a place of their own to be found at (Lift.rooted). */
const FOUND = 4
/** Whoever has one of these as his way there has one that is worth it, in metres. */
const WAY = [150, 520] as const

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
/** Which way round the island it is from the one to the other: 1 or -1. */
const round = (a: V3, b: V3): number => Math.sign(wrap(Math.atan2(b[2], b[0]) - Math.atan2(a[2], a[0]))) || 1
const wears = (a: V3, h: number): V3 => [a[0], a[1] + h, a[2]]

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

/** Where he stands: on level, dry ground that one can roll straight to from here, in sight, beside a road that leads where he wants to be. */
function where(w: World, s: State, goal: V3, home: V3): { at: V3; yaw: number } | null {
  const { at } = s.ride, on = onTheWay(w, at, goal, 34), to = Math.atan2(on[2] - at[2], on[0] - at[0]), others = liftsOf(w).flatMap(({ id }) => { const me = meOf(s, id); return me && me.does !== 'rides' && me.at[1] > -100 ? [me.at] : [] })
  const tries = FAR.flatMap((d, i) => [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3].map((k) => ({ d, a: to + k, dear: Math.abs(k) + i * 0.16 }))).sort((a, b) => a.dear - b.dear)
  for (const wide of [BESIDE, 60]) for (const { d, a } of tries) {
    const x = at[0] + Math.cos(a) * d, z = at[2] + Math.sin(a) * d, g = w.solid.under(x, at[1] + 7, z)
    if (!g || Math.abs(g.y - at[1]) > 7 || g.n[1] < 0.95 || (waterAt(w, x, z) ?? -1e3) > g.y - 0.3) continue
    const o: V3 = [x, g.y, z]
    if (others.some((p) => flat(p, o) < APART) || flat(o, home) < 14 || nextTo(w, o, wide) < 0) continue
    // Past whoever has just sat down, and not over him.
    const u = Math.max(0, Math.min(1, ((home[0] - at[0]) * (x - at[0]) + (home[2] - at[2]) * (z - at[2])) / (d * d)))
    if (Math.hypot(at[0] + (x - at[0]) * u - home[0], at[2] + (z - at[2]) * u - home[2]) < 2.2) continue
    if (w.solid.touch(wears(o, 1.6), 1.1).length || w.solid.ray(wears(o, 0.4), wears(o, 5)) || w.solid.ray(wears(at, 3.4), wears(o, 1.9)) || !rolls(w, at, o)) continue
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
  // He is seen now, and calls.
  if (me.next && age === ONWARD) say(s, 'lift-calls', 2, meOf(s, me.next)!.at, 1, me.next)
  // Grandma sails down by herself.
  const sails = (meOf(s, 'grandma')?.own as { sail?: { tick: number } } | undefined)?.sail
  if (me.last && !me.next && sails && sails.tick > me.since) return void Object.assign(me, { next: 'grandma', tick: s.tick })
  if (!me.last || me.next || age < COMES || age > GIVES_UP || (age - COMES) % TRIES || s.auto || s.fall || s.held || s.rail || s.place === 'under' || pileOf(w, s).length) return
  // Whoever is still to come by himself does that (isle/first/gran.ts).
  if ((s.cast.first as { on?: boolean; had?: Record<string, number> } | undefined)?.on && (s.cast.first as { had: Record<string, number> }).had.waves === undefined) return
  const home = meOf(s, me.last)!.at
  for (const { a, me: his, goal } of whom(w, s, me.last, home)) {
    const spot = where(w, s, goal, home), high = a.lift.waits?.high ?? 0
    if (!spot) continue
    Object.assign(his, { does: 'waits', since: s.tick, at: wears(spot.at, high), yaw: spot.yaw, falls: [], saw: undefined, full: undefined, stop: { ...spot, n: (his.stop?.n ?? -1) + 1, tick: s.tick } } satisfies Partial<LiftMe>)
    return void Object.assign(me, { next: a.id, tick: s.tick })
  }
}
/** Whom he is to turn to while he stands there. */
export function nextOne(s: State): V3 | null {
  const me = s.cast.stops as NextMe | undefined, his = me?.next ? meOf(s, me.next) : undefined
  return his?.does === 'waits' && s.tick - me!.since < HALT + STAYS ? his.at : null
}
