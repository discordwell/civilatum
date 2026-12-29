import { add, mix3, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../roll/math'
import type { Car, CarModel, Eye, State, V3, World } from '../types'
import { DT } from './carbody'
import { heart, HUGE, speedOf } from './cars'

// The eye behind a car: low, close, and round to one side, so that one sees him at his wheel. It turns with where he goes and
// not with where his nose is, leans into a bend, opens up with speed, and looks where he will come down.

/** Metres back and up, for each car; how high above its foot it looks, and how far round to his right it stands, in radians. */
const FAR: Record<CarModel, readonly [back: number, up: number, over: number, side: number]> = {
  // He sits on the right of its box, and the canvas is rolled up on that side.
  wagon: [15, 7, 3.4, 1.02], card: [9.2, 3.5, 2.1, 0.36], racer: [9, 3.2, 1.9, 0.34], stunt: [9.8, 3.9, 2.4, 0.34], family: [11.6, 4.4, 2.6, 0.42],
}
/** He stands left of the middle by about so much. */
const LEFT = 0.15

interface CarCam {
  tick: number
  yaw: number
  /** What it follows, a moment later. */
  on: V3
  back: number
  wide: number
  roll: number
  lift: number
  /** Going backwards for so long, in seconds. */
  behind: number
  /** Round to the side of a crash: 0 to 1. */
  aside: number
  shake: number
  /** How much of the way back to where it wants to be it stands: less before a wall. */
  free: number
  /** hugeCar: so much higher than it would stand. */
  rise: number
  /** cameraStuck: where it has been left. */
  stuck: V3 | null
}
/** From one number to another at a rate, this once. */
type Ease = (a: number, b: number, rate: number) => number
const cams = new WeakMap<State, CarCam>()
const carCam = (): CarCam => ({ tick: -1, yaw: 0, on: [0, 0, 0], back: 0, wide: 0.9, roll: 0, lift: 0, behind: 0, aside: 0, shake: 0, free: 1, rise: 0, stuck: null })

const dir = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]

/** Where one looks from now: `eyeOf` of eye.ts asks here when he sits in a car. It moves on by the ticks that have passed. */
export function carEye(w: World, s: State, shape = 1.78, calm = false): Eye {
  const c = s.ride as Car
  let m = cams.get(s)
  if (!m) cams.set(s, m = carCam())
  const dt = Math.min(20, Math.max(0, (s.tick - m.tick) * DT))
  const first = m.tick < 0 || s.tick < m.tick || dt > 1.5
  m.tick = s.tick
  const to = (a: number, b: number, rate: number) => (first ? b : a + (b - a) * (1 - Math.exp(-dt * rate)))
  const [far, up, over, side] = FAR[c.model]
  const size = s.bugs.includes('hugeCar') ? HUGE * 0.85 : 1
  const v = speedOf(c), fast = Math.hypot(v[0], v[2])
  // From the side until he sits in it again: first one sees him fly, then the car come bounding.
  const flies = s.fall && s.tick < s.fall.on - 14
  // Over a loop as well, and it stands still while he goes round.
  const loop = s.rail && w.rails.find((r) => r.id === s.rail!.id)?.kind === 'loop'

  // Where he goes; standing, where his nose points.
  m.behind = c.v < -4 && !s.fall ? m.behind + dt : 0
  const nose = m.behind > 0.8 ? wrap(c.yaw + Math.PI) : c.yaw
  const goes = fast > 4 && (c.v > 0 || m.behind > 0.8 || c.air > 12) ? Math.atan2(-v[2], v[0]) : nose
  // Spun round in the air he comes down backwards: it waits to see which way it will be.
  const want = c.air > 12 ? goes : wrap(nose + wrap(goes - nose) * 0.6)
  const turn = wrap(want - m.yaw)
  if (!loop) m.yaw = first ? want : wrap(m.yaw + turn * (1 - Math.exp(-dt * (c.air > 12 ? 2 : 5))))

  const him = s.fall ? s.fall.him.at : heart(c)
  const apart = s.fall ? sub(heart(c), him) : null
  const gap = apart ? Math.hypot(...apart) : 0
  const comes = s.fall && s.tick >= s.fall.up
  const mid: V3 = comes ? add(him, apart!, Math.min(gap, 9) / (gap || 1) * 0.35) : him
  // It lets a hop go up before it follows.
  const soft = c.bug.hole ? 24 : c.air && !s.fall ? 7 : 14
  m.on = first ? mid : [to(m.on[0], mid[0], 22), to(m.on[1], mid[1], soft), to(m.on[2], mid[2], 22)]
  m.aside = to(m.aside, flies || loop ? 1 : 0, flies ? 5 : loop ? 3.5 : 2.4)
  const high = c.air > 10 ? clamp((c.at[1] - (w.solid.under(c.at[0], c.at[1] + 1, c.at[2])?.y ?? c.at[1])) / 9) : 0
  m.lift = to(m.lift, high, 3)
  m.back = to(m.back, (far + fast * 0.05 + m.lift * 5 - (c.push > 0 ? 0.8 : 0) - m.aside * 1.5 + (comes ? Math.min(gap, 16) * 0.3 : 0) + (loop ? 8 : 0)) * size, 4)
  m.wide = to(m.wide, 0.82 + 0.2 * ease(fast / 32) + (c.push > 0 ? 0.1 : 0), 4)
  m.roll = to(m.roll, calm ? 0 : clamp(-c.steer * fast * 0.0032 - Math.sign(c.drift) * 0.035, -0.11, 0.11), 5)
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i].tick > s.tick - 3; i--) {
    const { kind, power } = s.moments[i]
    if (kind === 'land' || kind === 'bump' || kind === 'thrown') m.shake = Math.max(m.shake, power * (kind === 'thrown' ? 0.8 : 0.5))
  }
  m.shake = calm ? 0 : m.shake * Math.exp(-dt * 8)

  const round = m.yaw + mix(side, 1.15, ease(m.aside))
  const back = dir(round), ahead = dir(m.yaw), right: V3 = [-ahead[2], 0, ahead[0]]
  let at = add(add(m.on, back, -m.back), [0, 1, 0], (up - over * 0.4) * size * (1 + m.lift * 0.35) - m.aside * 0.8)
  // fallThrough: under the map there is nothing to keep out of. Beside hugeCar everything is low: it looks over it.
  if (size > 1) at = above(w, m, at, to)
  else if (!c.bug.hole && !loop) at = clear(w, m, at, to)
  const near = Math.hypot(...sub(at, m.on))
  let aim = add(add(m.on, ahead, mix(3.4, 0.4, m.aside) * size), [0, 1, 0], (over * 0.45 - m.lift * 2) * size)
  aim = add(aim, right, near * LEFT * (1 - m.aside * 0.4))
  const t = s.tick * DT
  at = add(at, [Math.sin(t * 71) * 0.3, Math.sin(t * 83 + 1) * 0.4, 0], m.shake)
  if (s.bugs.includes('cameraStuck')) return left(w, s, m, at, mid)
  // A narrow window has to see as much to the sides as a wide one.
  const wide = 2 * Math.atan(Math.tan(m.wide / 2) * clamp(1.5 / shape, 1, 1.6))
  return { at, aim, up: lean(at, aim, m.roll), wide }
}

/** Farther than this from the eye nothing is in its way, metres. */
export const ROOM = 20
/**
 * What is between the eye and him, or so near to the lens that it would fill the picture, makes itself small: 1, and 0 right in front
 * of it. Whoever draws loose things asks.
 */
export function room(eye: V3, s: State, at: V3, half: V3): number {
  const a = sub(at, eye), near = Math.hypot(...a)
  if (near > ROOM) return 1
  const him = s.fall?.him.at ?? s.ride.at
  const d = sub([him[0], him[1] + 1.4, him[2]], eye)
  const long = Math.hypot(...d) || 1
  const along = clamp((a[0] * d[0] + a[1] * d[1] + a[2] * d[2]) / long, 0, long * 0.5) / long
  const aside = (Math.hypot(a[0] - d[0] * along, a[1] - d[1] * along, a[2] - d[2] * along) - half[1] * 0.6 - 0.5) / 0.9
  // What is as high as a house may be near.
  return Math.min(ease(aside), ease(near / Math.min(2, Math.hypot(...half)) / 1.2 - 0.9))
}

/** As high as it takes to see him past the hill behind him. */
function above(w: World, m: CarCam, at: V3, to: Ease): V3 {
  const from: V3 = [m.on[0], m.on[1] + 6, m.on[2]]
  let need = 0
  while (need < 60 && w.solid.ray(from, [at[0], at[1] + need, at[2]])) need += 4
  m.rise = to(m.rise, need, 5)
  const y = at[1] + m.rise
  return [at[0], Math.max(y, (w.solid.under(at[0], y + 40, at[2])?.y ?? -99) + 6), at[2]]
}

/** So much of the way back it always is: any nearer and it stands in his car. The painter lets one see him through what is in between. */
const NEAREST = 0.62

/** Never in the ground, and before a wall and not behind it, if there is room for that. It goes there and does not leap: a sign that flits by is no wall. */
function clear(w: World, m: CarCam, at: V3, to: Ease): V3 {
  const from: V3 = [m.on[0], m.on[1] + 0.8, m.on[2]]
  const wall = w.solid.ray(from, at)
  const free = wall ? Math.max(NEAREST, (Math.hypot(...sub(wall.at, from)) / Math.hypot(...sub(at, from))) * 0.9) : 1
  m.free = to(m.free, free, free < m.free ? 6 : 2.5)
  const out = mix3(from, at, m.free)
  const g = w.solid.under(out[0], out[1] + 2.5, out[2])
  return g && out[1] < g.y + 1.1 ? [out[0], g.y + 1.1, out[2]] : out
}

/** cameraStuck: it stands where it was left, and turns its head after him while he gets smaller, and squints. */
function left(w: World, s: State, m: CarCam, at: V3, mid: V3): Eye {
  const far = m.stuck ? Math.hypot(...sub(m.stuck, mid)) : 0
  const lost = m.stuck && (far > 170 || (far > 25 && s.tick % 90 === 0 && !!w.solid.ray(m.stuck, add(mid, [0, 1.5, 0]))))
  if (!m.stuck || lost) m.stuck = add(at, [0, 2.4, 0])
  const wide = 0.95 * Math.min(1, 14 / Math.max(1, far)) ** 0.5
  return { at: m.stuck, aim: add(mid, [0, 0.6, 0]), up: [0, 1, 0], wide }
}

function lean(at: V3, aim: V3, roll: number): V3 {
  if (!roll) return [0, 1, 0]
  const f = unit(sub(aim, at)), r = unit([-f[2], 0, f[0]])
  return add(mul([0, 1, 0], Math.cos(roll)), r, Math.sin(roll))
}
