// The eye of Last Exit. The higher the tower, the farther back: car and tower are never more than 60 % of the picture, and stand in its left third.
import { add, atIn, cross, len, mix3, mul, sub, turned, unit } from '../../../deadwatch/ending/mesh'
import { clamp, mix, wrap } from '../../../roll/math'
import type { Car, Eye, State, V3, World } from '../../types'
import { END, endEye } from './end'
import { goOf } from './drive'
import { has, sense } from './odd'
import type { Trip } from './state'
import { spread, WAIT } from './trip'
import { frameOf, HUGE } from '../../ride/cars'
import { tall } from './tower'
import { STOP } from './desert'
import { roadOf } from './goods'
import { yardEye } from './home'
import { at as wayAt, LONG } from './way'

const WIDE = (52 * Math.PI) / 180
const DT = 1 / 60
/** So many seconds something stands between the eye and the car before it looks for a better place. */
const LONG_SHUT = 0.45
/** Where the eye has got to. Not in the state: it is only looked through. */
interface Cam { tick: number; yaw: number; back: number; on: V3; wide: number; shake: number; aside: number; /** Seconds something has stood between, and how far it has gone up to look over that. */ shut: number; over: number; /** Which side of the road it looks on from: 1 the right. */ hand: number; stuck?: V3 }
const cams = new WeakMap<Trip, Cam>()
const dir = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]

/** Into the open boot from behind; and farther back for each thing that goes on the roof. */
function packEye(r: Trip, s: State): Eye {
  const c = s.ride as Car, f = frameOf(c), high = tall(r.tower), t = (s.tick - r.since) / 60
  let m = cams.get(r)
  if (!m || s.tick < m.tick) cams.set(r, m = { tick: s.tick, yaw: c.yaw, back: 0, on: [0, 0, 0], wide: WIDE, shake: 0, aside: 0, shut: 0, over: 0, hand: 1 })
  const dt = (s.tick - m.tick) / 60
  m.tick = s.tick
  // Held over the roof for the first time, it shows what a roof is for.
  const want = high + (r.boot.hand?.roof ? 2 : 0) + (r.phase === 'out' ? 3 : 0)
  m.back += (want - m.back) * (1 - Math.exp(-dt * 2.2))
  const u = m.back
  void t
  return { at: atIn(f, [-12.6 - u * 1.05, 4 + u * 0.4, 2.7 + u * 0.28]), aim: atIn(f, [-3.4, 2.2 + u * 0.5, 2.3 + u * 0.2]), up: [0, 1, 0], wide: WIDE }
}

/** Standing at the filling station one sees from in front who is waiting behind them, and on the left the loo. */
function waitEye(r: Trip, s: State): Eye {
  const f = turned(s.ride.at, wayAt(r.way).yaw), t = (s.tick - r.since) / 60, k = spread(r), slow = t * 0.16
  return { at: atIn(f, [14.6 * k - slow, 3.3 + slow * 0.25 + (k - 1) * 1.5, 2.8 * k]), aim: atIn(f, [-6 * k, 6.1, 3.5 * k]), up: [0, 1, 0], wide: 1.08 }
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
  if (r.phase === 'wait' && !r.stopped && s.tick - r.since > WAIT.cut * 60) return fit(waitEye(r, s), shape, atIn(f, [1, 3.4, 0]), 0.42, 1.45)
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
  if (!m || first) cams.set(r, m = { tick: s.tick, yaw: c.yaw, back: 0, on: c.at, wide: WIDE, shake: 0, aside: 0, shut: 0, over: 0, hand: 1 })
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
  m.aside = to(m.aside, held ? 1 : 0, held ? 6 : 4)
  // Under the canopy it stays in the lane, between its legs.
  const near = clamp(1 - (Math.abs((r.chase ? LONG - r.way : r.way) - STOP - 4) - 15) / 16), low = near * near * (3 - 2 * near)
  const out = mix(3.4 + m.back * 0.19, clamp(4.4 - r.off, 0, 9), low), eye = add(add(add(m.on, ahead, -m.back), right, out), [0, 1, 0], 5.2 + m.back * 0.2 - low * 0.6)
  // Out of a hill, but not up onto a roof it is under.
  const y = (w.solid.under(...eye) ?? w.solid.under(eye[0], eye[1] + 6, eye[2]))?.y ?? -1e9
  const low_: V3 = [eye[0], Math.max(eye[1], y + 1.6), eye[2]]
  // A house between them: it looks over the roof. A post or a tree goes by.
  const far = 13 + high * 0.5, chest = add(c.at, [0, 3.4, 0])
  const beside_ = (hand: number): V3 => add(add(add(c.at, ahead, -3.5), right, far * hand), [0, 1, 0], 4.6 + high * 0.2)
  // With a few metres to spare: a house has a porch, and nobody bumps into that.
  const shut = (from: V3, spare: number): boolean => {
    const d = sub(from, chest)
    return !!w.solid.ray(chest, add(chest, mul(d, 1 + spare / (len(d) || 1))))
  }
  // From the other side, if a house stands on this one. Both are to be seen, the car and the head behind it, and neither behind the streamer's face.
  if (held && m.aside < 0.12) m.hand = shut(beside_(1), 6) && !shut(beside_(-1), 6) ? -1 : 1
  const side = beside_(m.hand)
  const aside = m.aside > 0.12
  m.shut = (aside ? shut(side, 6) : shut(low_, 1)) ? m.shut + dt : 0
  m.over = to(m.over, m.shut > (aside ? 0 : LONG_SHUT) ? 1 : 0, aside ? 8 : 3.2)
  const from = add(add(low_, ahead, m.over * m.back * 0.3), [0, 1, 0], m.over * 9)
  const aim = add(add(add(m.on, ahead, 16), right, 3.2 + m.back * 0.12), [0, 1, 0], 1.3 + high * 0.54 - m.over * 5)
  if (m.aside > 0.004) {
    const u = m.aside * m.aside * (3 - 2 * m.aside)
    const over = add(add(side, right, -far * 0.62 * m.hand * m.over), [0, 1, 0], 11 * m.over), at_ = add(add(c.at, ahead, m.hand > 0 ? -1.3 : -6.6), [0, 1, 0], 2.7 + high * 0.3)
    const e = mix3(from, over, u)
    return { at: e, aim: mix3(aim, at_, u), up: [0, 1, 0], wide: mix(m.wide, 0.95, u) }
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
