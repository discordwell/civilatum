// The eye of Last Exit. The higher the tower, the farther back: car and tower are never more than 60 % of the picture, and stand in its left third.
import { add, atIn, cross, len, mix3, mul, sub, turned, unit } from '../../../deadwatch/ending/mesh'
import { clamp, mix, wrap } from '../../../roll/math'
import type { Car, Eye, State, V3, World } from '../../types'
import { END, endEye } from './end'
import { goOf } from './drive'
import { has, sense } from './odd'
import type { Trip } from './state'
import { WAIT } from './trip'
import { frameOf, HUGE } from '../../ride/cars'
import { heightAt } from '../../solid'
import { tall } from './tower'
import { LOO, STOP } from './desert'
import { roadOf } from './goods'
import { yardEye } from './home'
import { faceAt } from './wall'
import { at as wayAt, beside, LONG } from './way'

const WIDE = (52 * Math.PI) / 180
const DT = 1 / 60
/** So many seconds something stands between the eye and the car before it looks for a better place. */
const LONG_SHUT = 0.45
/** Where the eye has got to. Not in the state: it is only looked through. */
interface Cam { tick: number; yaw: number; back: number; on: V3; wide: number; shake: number; aside: number; /** Seconds something has stood between, and how far it has gone up to look over that. */ shut: number; over: number; /** How far it has come in behind the car, off a neighbour's roof. */ roof: number; /** Where it looks on from while the storm has them, and whether it has. */ view: View; held: boolean; stuck?: V3 }
const cams = new WeakMap<Trip, Cam>()
const dir = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]

/** Beside the car, from where one sees both it and the head at its tail: to its right (1) or its left, so many metres off and before its middle; and
 * the point it looks at, so many metres before that. From the left the storm is on the right of the picture and has to clear the streamer's face. */
interface View { hand: number; far: number; fore: number; aim: number; /** Metres higher than the others, to look over a hedge or a car. */ up?: number; /** So many things in the way it takes for the next one to be better. */ less: number }
const VIEWS: readonly View[] = [
  { hand: 1, far: 13, fore: -3.5, aim: -1.3, less: 0 }, { hand: -1, far: 13, fore: -3.5, aim: -6.6, less: 0 }, { hand: 1, far: 10, fore: -1.5, aim: -2, less: 0.4 }, { hand: -1, far: 10, fore: -1.5, aim: -6, less: 0.4 },
  { hand: 1, far: 11, fore: -1, aim: -2.2, up: 4, less: 0.6 }, { hand: -1, far: 11, fore: -1, aim: -6, up: 4, less: 0.6 }, { hand: 1, far: 8, fore: 4.5, aim: -2.4, less: 2 }, { hand: -1, far: 8, fore: 4.5, aim: -5.4, less: 2 },
]
/** The crowns of the trees: nobody bumps into them, but the eye goes round them, and sees little through them. */
const trees = new WeakMap<World, readonly V3[]>()
const CROWN = 3.1
function crowns(w: World): readonly V3[] {
  let all = trees.get(w)
  if (!all) {
    all = w.copies.filter((c) => c.prop.id.startsWith('lastExit.tree')).flatMap(({ at: a, n }) => Array.from({ length: n }, (_, i): V3 => [a[i * 15]!, a[i * 15 + 1]! + 4.7, a[i * 15 + 2]!]))
    trees.set(w, all)
  }
  return all
}
/** Whether one of them is in the way between two points. */
const leaves = (w: World, a: V3, b: V3): boolean => {
  const d = sub(b, a), l = len(d) || 1
  return crowns(w).some((o) => {
    const p = sub(o, a), u = clamp((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / l / l)
    return len(sub(p, mul(d, u))) < CROWN
  })
}
/** Up out of a hill, and out of a tree. */
function clear(w: World, p: V3): V3 {
  const o = crowns(w).find((o) => len(sub(o, p)) < CROWN), [x, y, z] = o ? add(o, unit(sub(p, o)), CROWN) : p
  return [x, Math.max(y, (heightAt(w.land, x, z) || -1e9) + 1.3), z]
}
/** Where that is, for a car that stands there. */
const placeOf = (v: View, me: V3, ahead: V3, high: number): V3 =>
  add(add(add(me, ahead, v.fore), [-ahead[2], 0, ahead[0]], (v.far + high * 0.5 * (v.far / 13)) * v.hand), [0, 1, 0], 4.6 + high * 0.2 + (v.up ?? 0))
/** The one with nothing in its way for as long as the storm holds them, while the car comes back to its lane: houses, trees and hills go by on both sides. */
function viewOf(r: Trip, w: World, high: number): View {
  const road = roadOf(r)
  let [best, least] = [VIEWS[0]!, Infinity]
  for (const v of VIEWS) {
    let bad = v.less
    for (let d = 0; d <= 48; d += 4) {
      const me = road.beside(r.way + d, r.off * Math.max(0.3, 1 - d / 40)), ahead = dir(road.at(r.way + d).yaw), p = placeOf(v, me, ahead, high), chest = add(me, [0, 3.4, 0])
      if (shut(w, chest, p, 2) || p[1] < heightAt(w.land, p[0], p[2]) + 1.3 || leaves(w, chest, p)) bad++
    }
    if (bad < least) [best, least] = [v, bad]
  }
  return best
}
/** A house is under that point, or it is in one. */
const roofed = (w: World, [x, y, z]: V3): boolean => (w.solid.under(x, y + 5, z)?.y ?? -1e9) > (heightAt(w.land, x, z) || 0) + 2.6
/** Whether something stands between, with a few metres to spare: a house has a porch, and nobody bumps into that. */
function shut(w: World, chest: V3, from: V3, spare: number): boolean {
  const d = sub(from, chest)
  return !!w.solid.ray(chest, add(chest, mul(d, 1 + spare / (len(d) || 1))), false, true)
}

/** Into the open boot from behind; and farther back for each thing that goes on the roof. */
function packEye(r: Trip, s: State): Eye {
  const c = s.ride as Car, f = frameOf(c), high = tall(r.tower)
  let m = cams.get(r)
  if (!m || s.tick < m.tick) cams.set(r, m = { tick: s.tick, yaw: c.yaw, back: 0, on: [0, 0, 0], wide: WIDE, shake: 0, aside: 0, shut: 0, over: 0, roof: 0, view: VIEWS[0]!, held: false })
  const dt = (s.tick - m.tick) / 60
  m.tick = s.tick
  // Held over the roof for the first time, it shows what a roof is for.
  const want = high + (r.boot.hand?.roof ? 2 : 0) + (r.phase === 'out' ? 3 : 0)
  m.back += (want - m.back) * (1 - Math.exp(-dt * 2.2))
  const u = m.back
  return { at: atIn(f, [-11.4 - u * 1.15, 3.8 + u * 0.42, 2.7 + u * 0.28]), aim: atIn(f, [-3.4, 2.1 + u * 0.5, 1.5 + u * 0.24]), up: [0, 1, 0], wide: WIDE }
}

/** Standing at the filling station one sees from in front who is waiting behind them, and on the left the loo. They stop wherever he has come in: under the
 * canopy, before it, or beside it at the kiosk. So of a few places along the road it takes the nearest from which no post stands before either. */
const stops = new WeakMap<Trip, { since: number; shape: number; at: V3; yaw: number }>()
const STAND = { wide: 1.08, high: 3.3, up: 0.136, /** Where in half the width of the picture the car is to be, and how far out it and the loo may be. */ car: 0.25, most: 0.47, least: -0.78 }
function waitEye(r: Trip, s: State, w: World, shape: number): Eye {
  let m = stops.get(r)
  if (!m || m.since !== r.since || m.shape !== shape) stops.set(r, m = { since: r.since, shape, ...standAt(r, s, w, shape) })
  const ahead = dir(m.yaw), at_ = add(m.at, ahead, ((s.tick - r.since) / 60) * 0.1)
  return { at: at_, aim: add(at_, [ahead[0], STAND.up, ahead[2]], 20), up: [0, 1, 0], wide: STAND.wide }
}
function standAt(r: Trip, s: State, w: World, shape: number): { at: V3; yaw: number } {
  const c = frameOf(s.ride as Car), g = turned(beside(STOP, 0), wayAt(STOP).yaw), half = Math.tan(STAND.wide / 2) * shape
  const car = ([[3.4, 2.4, 0], [0, 2.4, -1.9], [0, 2.4, 1.9], [0, 6, 0], [-3, 2.4, 0]] as const).map((p) => atIn(c, p)), door = atIn(g, [LOO.way - STOP, 2, LOO.off - 1.9])
  const face: V3 = [r.storm.x - 27, 30, faceAt(r, c.o)], turn = (from: V3, p: V3) => Math.atan2(from[2] - p[2], p[0] - from[0])
  let [best, least] = [{ at: atIn(g, [15, STAND.high, 3]), yaw: g.x[2] }, Infinity]
  for (const x of [13, 16, 19.5, 24, 29]) for (const z of [-10, -7.5, -5, -2.5, 0, 2.5, 5, 7.5]) {
    const from = atIn(g, [x, STAND.high, z]), sees = (yaw: number, p: V3) => Math.tan(clamp(wrap(yaw - turn(from, p)), -1.5, 1.5)) / half
    // The car to the right of the middle; and farther, if the loo is not in the picture yet.
    let yaw = turn(from, atIn(c, [0, 0, 0])) + Math.atan(STAND.car * half)
    const left = wrap(turn(from, door) - Math.atan(-STAND.least * half) - yaw)
    if (left > 0) yaw += left
    // The car matters more: in half a window from close by there is no room for both.
    const out = Math.max(...car.map((p) => sees(yaw, p)))
    if (out > STAND.most) yaw -= Math.atan(out * half) - Math.atan(STAND.most * half)
    const hidden = car.filter((p) => !!w.solid.ray(p, from, false, true)).length * 2 + Number(!!w.solid.ray(door, from, false, true)) * 3
    const cost = hidden + Math.max(0, STAND.least - sees(yaw, door)) * 6 + Math.max(0, Math.abs(sees(yaw, face)) - 0.7) * 5 + len(sub(from, c.o)) / 14
    if (cost < least) [best, least] = [{ at: from, yaw }, cost]
  }
  return best
}
/** The jump from in front: five faces, the luggage hanging in the air, behind them nothing but a mouth. */
function jumpEye(r: Trip, s: State): Eye {
  const c = s.ride as Car, high = tall(r.tower), f = dir(c.yaw), t = (s.tick - r.jump!.tick) / 60
  const side: V3 = [-f[2], 0, f[0]], far = 12.5 + high * 0.9
  return { at: add(add(add(c.at, f, far - t * 1.2), side, 5.2), [0, 1, 0], 0.4 + high * 0.16), aim: add(add(c.at, side, -1.6), [0, 1, 0], 3.1 + high * 0.42), up: [0, 1, 0], wide: 0.92 }
}

/** In a narrow window what it is about comes to the middle, by `turns`, and so many times farther away. */
function fit(e: Eye, shape: number, on: V3, turns: number, far: number): Eye {
  const k = clamp((1.65 - shape) / 0.75)
  if (!k) return e
  const d = sub(e.aim, e.at), to = sub(on, e.at), h = Math.hypot(d[0], d[2]), was = Math.atan2(d[2], d[0])
  const a = was + wrap(Math.atan2(to[2], to[0]) - was) * turns * k
  const from = add(on, mul(to, -1 - (far - 1) * k))
  return { ...e, at: from, aim: add(from, [Math.cos(a) * h, d[1], Math.sin(a) * h]) }
}

export function tripEye(r: Trip, s: State, w: World, own?: Eye): Eye {
  const shape = own?.shape ?? 1.78, f = frameOf(s.ride as Car)
  if (r.phase === 'pack') return fit(packEye(r, s), shape, atIn(f, [-3.6, 2.4, -0.8]), 0.9, 1.1)
  if (r.phase === 'wait' && !r.stopped && s.tick - r.since > WAIT.cut * 60) return waitEye(r, s, w, shape)
  const t0 = r.stopped_ ? (s.tick - r.stopped_) / 60 : -1, end = t0 < 0 ? null : r.chase ? yardEye(t0) : endEye(s, t0)
  if (end) return r.chase ? fit(end, shape, end.aim, 0, 1.5) : t0 < END.boot ? fit(end, shape, end.aim, 0, 1.62) : fit(end, shape, atIn(f, [-7, 1.3, 0.2]), 0.8, 1.35)
  if (r.jump && s.tick - r.jump.tick > 5) return fit(jumpEye(r, s), shape, add(s.ride.at, [0, 4, 0]), 0.6, 1.3)
  return fit(roadEye(r, s, w), shape, add(s.ride.at, [0, 3 + tall(r.tower) * 0.4, 0]), 0.62, 1.12)
}

function roadEye(r: Trip, s: State, w: World): Eye {
  const c = s.ride as Car
  let m = cams.get(r)
  const dt = m ? Math.min(20, Math.max(0, (s.tick - m.tick) * DT)) : 0
  const first = !m || s.tick < m.tick || dt > 1.5
  if (!m || first) cams.set(r, m = { tick: s.tick, yaw: c.yaw, back: 0, on: c.at, wide: WIDE, shake: 0, aside: 0, shut: 0, over: 0, roof: 0, view: VIEWS[0]!, held: false })
  m.tick = s.tick
  const to = (a: number, b: number, rate: number) => (first ? b : a + (b - a) * (1 - Math.exp(-dt * rate)))
  const high = tall(r.tower) + (r.chase ? 2.4 : 0)
  // It looks into the bend that comes.
  const road = roadOf(r).at(r.way + 6 + Math.max(0, goOf(s)) * 0.75).yaw
  // Whichever way round the car stands, it looks along the road they go.
  const heads = sense(s) < 0 ? wrap(c.yaw + Math.PI) : c.yaw
  const want = goOf(s) < -2 ? heads : wrap(heads + clamp(wrap(road - heads), -0.6, 0.6) * 0.45)
  m.yaw = first ? want : wrap(m.yaw + wrap(want - m.yaw) * (1 - Math.exp(-dt * 3.4)))
  m.back = to(m.back, (Math.max(15.5, 1.55 * (4.4 + high) + 2) + Math.abs(c.v) * 0.06) * (has(s, 'hugeCar') && r.phase === 'drive' ? HUGE * 0.55 : 1), 1.6)
  m.on = first ? c.at : [to(m.on[0], c.at[0], 24), to(m.on[1], c.at[1], 6), to(m.on[2], c.at[2], 24)]
  m.wide = to(m.wide, WIDE + clamp((Math.abs(c.v) - 14) / 12) * 0.09, 3)
  const ahead = dir(m.yaw), right: V3 = [-ahead[2], 0, ahead[0]]
  // While the storm has the car by its tail, or pushes it, one sees both from the side.
  const { mood, since } = r.storm, held = mood === 'bites' || mood === 'pushes' || (mood === 'hit' && s.tick - since < 66)
  if (held && !m.held && m.aside < 0.3) m.view = viewOf(r, w, high)
  m.held = held
  m.aside = to(m.aside, held ? 1 : 0, held ? 6 : 4)
  // Under the canopy it stays in the lane, between its legs.
  const near = clamp(1 - (Math.abs((r.chase ? LONG - r.way : r.way) - STOP - 4) - 15) / 16), low = near * near * (3 - 2 * near)
  const wide = mix(3.4 + m.back * 0.19, clamp(4.4 - r.off, 0, 9), low), placed = (aside: number, on = 0) => add(add(add(m.on, ahead, on - m.back), right, aside), [0, 1, 0], 5.2 + m.back * 0.2 - low * 0.6)
  // Whoever drives far to the right had it over the neighbours' roofs, and half the road under slates (a newcomer, twice, 2026-12-29).
  m.roof = to(m.roof, [0, 4, 9].some((on) => roofed(w, placed(wide, on))) ? 1 : 0, 3.6)
  const eye = placed(mix(wide, Math.min(wide, 0.4), m.roof))
  // Out of a hill, but not up onto a roof it is under.
  const y = (w.solid.under(...eye) ?? w.solid.under(eye[0], eye[1] + 6, eye[2]))?.y ?? -1e9
  const low_: V3 = [eye[0], Math.max(eye[1], y + 1.6), eye[2]]
  const aside = m.aside > 0.12, side = clear(w, placeOf(m.view, c.at, ahead, high)), chest = add(c.at, [0, 3.4, 0])
  // A house between them: it looks over the roof. A post or a tree goes by.
  m.shut = shut(w, chest, aside ? side : low_, aside ? 2 : 1) ? m.shut + dt : 0
  m.over = to(m.over, m.shut > LONG_SHUT ? 1 : 0, 3.2)
  const from = clear(w, add(add(low_, ahead, m.over * m.back * 0.3), [0, 1, 0], m.over * 9))
  const aim = add(add(add(m.on, ahead, 16), right, 3.2 + m.back * 0.12), [0, 1, 0], 1.3 + high * 0.54 - m.over * 5)
  if (m.aside > 0.004) {
    const u = m.aside * m.aside * (3 - 2 * m.aside)
    const at_ = add(add(c.at, ahead, m.view.aim), [0, 1, 0], 2.7 + high * 0.3)
    return { at: clear(w, mix3(from, add(side, [0, 1, 0], 4 * m.over), u)), aim: mix3(aim, at_, u), up: [0, 1, 0], wide: mix(m.wide, 0.95, u) }
  }
  if (has(s, 'cameraStuck') && r.phase === 'drive' && r.way > 30) return left(w, s, m, from)
  return { at: from, aim, up: roll(from, aim, clamp(-c.steer * Math.abs(c.v) * 0.0016, -0.05, 0.05)), wide: m.wide }
}

/** cameraStuck: it stands where it was left, turns its head after them, and squints. Out of sight it is fetched. */
function left(w: World, s: State, m: Cam, at_: V3): Eye {
  const me = s.ride.at, far = m.stuck ? len(sub(m.stuck, me)) : 1e9
  const lost = far > 170 || (far > 30 && s.tick % 90 === 0 && !!w.solid.ray(m.stuck!, add(me, [0, 4, 0])))
  if (lost) m.stuck = add(at_, [0, 2.5, 0])
  return { at: m.stuck!, aim: add(me, [0, 4, 0]), up: [0, 1, 0], wide: clamp(2 * Math.atan(11 / Math.max(10, lost ? 20 : far)), 0.12, 1) }
}

export function roll(from: V3, aim: V3, a: number): V3 {
  if (!a) return [0, 1, 0]
  const f = unit(sub(aim, from)), side = unit(cross(f, [0, 1, 0]))
  return add(mul([0, 1, 0], Math.cos(a)), side, Math.sin(a))
}
export { len, mix, mix3 }
