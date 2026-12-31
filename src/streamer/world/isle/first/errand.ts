import { along, LONG, whereOn } from '../../places/ring/road'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import type { Spot, State, V3, World } from '../../types'
import type { LiftMe } from '../lift'
import { onTop } from '../pile'
import { offRoad } from '../stops'
import { BOX } from './box'
import { byHim, flat, floorAt, isFree, runs } from './feet'
import { firstOf, lying, waitsFor, type Runner } from './state'

// The first one who wants something of him: the dummy, his arms out. He stands where the singing road ends, and the carton he belongs into stands open a little farther on, in sight from there. Whoever goes
// somewhere else, stands still or turns round has him all the same: he sees him, comes sliding, and climbs up. And the carton stands wherever he can see it from there; if he does not come to it, it gets up on
// small feet and comes to him. So it takes nobody more than a minute (places/ring/dummy.ts draws both of them).

export const FIRST_ONE = 'dummy', CARTON = 'carton'
/** Metres along the ring from the plate's crossing, and to the right of its middle: where he stands, so far behind the last plank that the rays for the tune are over when he jumps (they had covered him, "and his thought is gone too",
 * a stranger, 2026-12-31), and his carton. */
export const POST = { s: 113, side: 2.6 }, HOME = { s: 173.5, side: -8.2 } as const
/** How high the carton is: on it sits the first hat (box.ts). */
export const TALL = 3.46

/** The carton. `runs`: on its feet. `went`: the tick at which it was seen to that he sees it from where he got on, 0: not yet. `near`: as near as he has been to it since then, and when. `shut`: he is in it, since then. */
export interface CartonMe extends Omit<Runner, 'does'> { does: 'stands' | 'runs'; went: number; near: number; when: number; shut: number; /** Beside the road, where it went with him in it. */ aside?: V3 }
export const cartonOf = (s: State): CartonMe | undefined => s.cast[CARTON] as CartonMe | undefined
/** On its outer side, where one looks as one comes round the bend, and open to whoever comes. */
export function homeOf(land: (x: number, z: number) => number): Spot {
  const p = along(HOME.s, HOME.side)
  return { at: [p.x, land(p.x, p.z), p.z], yaw: p.yaw - Math.PI * 0.76 }
}
/** Seconds until whoever he has on top is where he wants to be, if he goes on like this. */
export function arrives(s: State): number {
  const does = (s.cast[FIRST_ONE] as LiftMe | undefined)?.does
  return does === 'leaves' || does === 'there' ? 0 : s.aim ? Math.max(0, s.aim.left - NEAR) / Math.max(5, Math.abs(s.ride.v)) : Infinity
}
/** So near to it he gets off. */
export const NEAR = 11

// ---- he comes

/** What the dummy remembers of it: on his way to him, since then. */
export interface Comes { run?: Runner | null; since?: number; /** He may get on now. */ may?: boolean }
/** By this second of the run he sits up there. Whoever will be at his post before that is let come. */
const BY = 18
/** So long one sees him come, in ticks, and so far he has slid at least; metres from which on he gives up and tries from another side. */
const SEEN = 62, LOST = 44
/** Metres ahead of him and to his right, just outside of the picture; the nearest first. */
const SIDES = [[17, 21], [17, -21], [10, 22], [10, -22], [24, 18], [24, -18], [-14, 4], [-14, -4]] as const

/** Seconds until he rolls past the post, by the road that leads there. */
function passes(s: State): number {
  const { at, yaw, v } = s.ride, on = whereOn(at[0], at[2]), left = POST.s - (on.s > LONG / 2 ? on.s - LONG : on.s)
  return Math.abs(on.side) < 5.5 && left > -1 && v > 3 && Math.cos(along(on.s).yaw - yaw) > 0.6 ? left / v : Infinity
}
/** Where he comes from: level ground with nothing in between. */
function enters(s: State, w: World): V3 | null {
  for (const [ahead, right] of SIDES) {
    const p = byHim(s, ahead, right), y = floorAt(w, p, 5)
    if (y === null || (waterAt(w, p[0], p[2]) ?? -9) > y - 0.2 || w.solid.ray([s.ride.at[0], s.ride.at[1] + 2.6, s.ride.at[2]], [p[0], y + 2.6, p[2]])) continue
    return [p[0], y, p[2]]
  }
  return null
}
/** Each tick while he waits for his first ride. True: he may get on. */
export function comesTo(me: LiftMe, own: Comes, s: State, w: World): boolean {
  if (firstOf(s)?.stage !== 'rider') return false
  const { run } = own
  if (!run) {
    const past = passes(s)
    if (s.tick / 60 + past < BY || past < 3.5) return true
    if (!isFree(s) || s.tick % 6) return false
    const from = enters(s, w)
    if (!from) return false
    me.at = from
    own.run = { ...lying(from, s.ride.yaw + Math.PI), v: s.ride.v + 5 }
    own.since = s.tick
    say(s, 'slide', 2, from, 1, FIRST_ONE)
    return false
  }
  if (!isFree(s)) {
    run.v *= 0.85
    return false
  }
  if (flat(run.at, s.ride.at) > LOST) {
    own.run = null
    return false
  }
  // To where one sees him, a little ahead and to his side; and then onto him.
  const seen = s.tick - own.since! > SEEN, side = Math.sign((run.at[0] - s.ride.at[0]) * Math.sin(s.ride.yaw) + (run.at[2] - s.ride.at[2]) * Math.cos(s.ride.yaw)) || 1
  runs(run, seen ? byHim(s, 3, 0) : byHim(s, 9, 3 * side), Math.min(22, Math.max(0, s.ride.v) + 9), w)
  me.at = run.at
  return seen
}

// ---- and the carton

/** Metres to it, along the road, within which it stays where it is; and how far off it is set down, if it does not. */
const SIGHT = { least: 34, most: 150 }, FROM = [[84, 5], [84, -5], [72, 10], [72, -10], [96, 0], [60, 14], [60, -14], [50, 22], [50, -22], [42, -28], [42, 28]] as const
/** So near to the middle of the island is the mountain's, and there is no window over it to be seen from there (isle/story). */
const MOUNTAIN = 132
/** It gets up when he has not come nearer for so many ticks, at the latest so long after he got on; it comes from so far off, and stops so near. */
const PATIENT = 60 * 5, LATEST = 60 * 26, COMES = 38, STOPS = 7.5

/** Level ground, no water, no road under it, and he sees it from where he is. */
function stands(s: State, w: World): Spot | null {
  const { at } = s.ride, eye: V3 = [at[0], at[1] + 3.4, at[2]]
  for (const [ahead, right] of FROM) {
    const p = byHim(s, ahead, right), y = floorAt(w, [p[0], at[1] + 6, p[2]], 14)
    if (y === null || (waterAt(w, p[0], p[2]) ?? -9) > y - 0.3 || Math.abs(whereOn(p[0], p[2]).side) < 6 || Math.hypot(p[0], p[2]) < MOUNTAIN) continue
    const yaw = Math.atan2(p[2] - at[2], at[0] - p[0]), level = [[2.5, 0], [-2, 0], [0, 2.5], [0, -2.5]].every(([x, z]) => Math.abs((w.solid.under(p[0] + x!, y + 3, p[2] + z!)?.y ?? -99) - y) < 0.7)
    if (!level || w.solid.ray(eye, [p[0], y + 2.6, p[2]]) || w.solid.touch([p[0], y + 2.2, p[2]], 1.9).length) continue
    return { at: [p[0], y, p[2]], yaw }
  }
  return null
}
/** The carton would stand between him and whoever looks past him to the mountain. */
export function besideIt(s: State): boolean {
  const it = cartonOf(s), { at } = s.ride
  if (!it || flat(it.at, at) >= 17) return false
  return Math.abs(wrap(Math.atan2(at[2] - it.at[2], it.at[0] - at[0]) - Math.atan2(at[2], -at[0]))) < 0.5
}
/** Each tick. `his`: the dummy. */
export function stepCarton(me: CartonMe, s: State, w: World, his: LiftMe | undefined): void {
  hatOnTop(me, s)
  if (!his) return
  if (his.does === 'leaves' || his.does === 'there') {
    if (!me.shut) Object.assign(me, { does: 'stands', v: 0 })
    if (!me.shut && his.does === 'there' && flat(his.at, me.at) < 0.9) {
      me.shut = s.tick
      say(s, 'clack', 4, me.at, 1, FIRST_ONE)
    }
    return makesWay(me, s, w)
  }
  // Only for somebody new: for everybody else it stands where it stands.
  if (his.rode === undefined || !onTop(his) || !waitsFor(s, 'brought')) return
  const { at } = s.ride, far = flat(me.at, at)
  if (!me.went) {
    const ahead = s.aim && Math.cos(Math.atan2(at[2] - s.aim.to[2], s.aim.to[0] - at[0]) - s.ride.yaw) > 0
    if (!s.aim) return
    const spot = far > SIGHT.least && (s.aim.far > SIGHT.most || !ahead) ? stands(s, w) : null
    if (spot) Object.assign(me, spot)
    return void Object.assign(me, { went: s.tick, near: flat(me.at, at), when: s.tick })
  }
  if (me.does === 'stands') {
    if (far < me.near - 2) Object.assign(me, { near: far, when: s.tick })
    if ((s.tick - me.when < PATIENT && s.tick - me.went < LATEST) || !isFree(s) || s.tick % 6 || firstOf(s)?.stage === 'window') return
    // From where he sees it come.
    if (far > COMES + 12) {
      const from = ([[26, 26], [26, -26], [-18, 5], [-18, -5]] as const).map(([a, r]) => byHim(s, a, r)).find((p) => { const y = floorAt(w, p, 6); return y !== null && !w.solid.touch([p[0], y + 2.2, p[2]], 1.7).length })
      if (!from) return
      me.at = [from[0], floorAt(w, from, 6)!, from[2]]
    }
    Object.assign(me, { does: 'runs', since: s.tick, v: 2 })
    return say(s, 'crumple', 3, me.at, 1, 'carton')
  }
  if (!isFree(s)) return void (me.v *= 0.85)
  const run: Runner = { does: 'runs', at: me.at, yaw: me.yaw, v: me.v, since: me.since, hop: me.hop }
  runs(run, far > 16 ? byHim(s, 9, 3) : at, far > STOPS ? Math.min(19, Math.max(0, s.ride.v) + 6.5) : 0, w)
  Object.assign(me, { at: run.at, yaw: run.yaw, v: run.v, hop: run.hop })
}
/** Ticks for which one sees that he fits, until the wheel goes on: then it is in the way, and one sees it go. So near to a road it is that; and so fast it trips aside. */
const FITS = 190, WIDE = 2.4, TRIPS = 6.5
/** It has come to him along his road and stands in the middle of it, with the dummy in it: it gets up once more and goes aside. Whoever only held W had ridden into it and stuck for three seconds (2026-12-31). */
function makesWay(me: CartonMe, s: State, w: World): void {
  if (!me.shut || s.tick - me.shut < FITS || flat(me.at, s.ride.at) > 30) return void (me.does === 'runs' && Object.assign(me, { does: 'stands', v: 0 }))
  if (me.does === 'stands') {
    if (me.aside || offRoad(w, me.at) >= WIDE) return
    // The nearest place beside the road, and not past him.
    const { at } = s.ride, places = [4, 5.5, 7, 9].flatMap((d) => [0, 1, 2, 3, 4, 5, 6, 7].map((k): V3 => [me.at[0] + Math.cos((k * Math.PI) / 4) * d, me.at[1], me.at[2] + Math.sin((k * Math.PI) / 4) * d]))
    const free = ([x, y, z]: V3): boolean => {
      const g = floorAt(w, [x, y, z], 1.6)
      return g !== null && (waterAt(w, x, z) ?? -99) < g - 0.2 && offRoad(w, [x, g, z]) >= WIDE && flat([x, g, z], at) > 5 && !w.solid.touch([x, g + 2.2, z], 1.9).length
    }
    me.aside = places.find(free) ?? me.at
    return void Object.assign(me, { does: 'runs', since: s.tick, v: 1 })
  }
  const run: Runner = { does: 'runs', at: me.at, yaw: me.yaw, v: me.v, since: me.since, hop: me.hop }
  runs(run, me.aside!, TRIPS, w)
  // Its open side stays where it was, to him: it goes sideways.
  Object.assign(me, { at: run.at, v: run.v, hop: run.hop })
  if (flat(me.at, me.aside!) < 0.2) Object.assign(me, { does: 'stands', v: 0 })
}
/** The first hat sits on it and looks about, until he has earned it. */
function hatOnTop(me: CartonMe, s: State): void {
  const box = s.cast[BOX] as (Runner & { home: V3; rides?: boolean }) | undefined
  if (!box?.rides || box.does !== 'lies') return
  box.at = box.home = [me.at[0], me.at[1] + TALL + 0.42, me.at[2]]
  box.yaw = me.yaw
}
