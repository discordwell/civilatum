import { add, atIn, cross, dot, len, mul, sub, turned, type Frame } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, TAU, wrap } from '../../roll/math'
import type { Car, Fall, Input, State, V3, World } from '../types'
import type { Near } from './bodies'
import { DT, move, type Knock, type Road } from './carbody'
import { roadOf } from './car'
import { CARS, frameOf } from './cars'
import { LATER } from './fall'
import { crossing, touching } from './ground'
import { quatOf, spun } from './loose'
import { say } from './moments'
import { waterAt } from './water'

// The car stops and he does not. He flies, bounces, slides, sits. The car comes bounding after him like a dog, scoops him up,
// and on they go from where he came to lie: whoever flies far has got somewhere.

export const HIM = {
  r: 0.6, g: 17,
  /** How well A and D steer him, m/s². */
  steer: 10,
  /** Out of the seat he goes up by this and so much of the crash, m/s. */
  up: 4.5, more: 0.3,
  bounce: 0.42, slides: 17,
  /** On a slope he bounces up at most so fast, m/s, and it holds him so much better: he does not roll back down for ever. */
  hill: { up: 5.5, holds: 1.7 },
  /** Water throws him back as a stone, and brakes him so much, m/s²; so much of him is in it. */
  wet: { bounce: 0.4, slides: 9, deep: 0.45 },
  /** Ticks he sits there, and the longest he rolls about. */
  sits: 26, most: 60 * 6,
}

export function throwOut(s: State, c: Car, before: V3, wall: Knock) {
  const f = frameOf(c)
  const at = atIn(f, CARS[c.model].seat)
  const v: V3 = [before[0] * 0.85, HIM.up + wall.hard * HIM.more, before[2] * 0.85]
  const fast = Math.hypot(v[0], v[2]) || 1
  const over = mul(cross([0, 1, 0], [v[0] / fast, 0, v[2] / fast]), 9)
  s.fall = {
    kind: 'thrown', tick: s.tick, still: LATER, up: LATER, heave: LATER, on: LATER, wet: false,
    from: { at, yaw: c.yaw }, alone: { yaw: c.yaw, lean: 0, turn: 0, v: 0, coin: LATER },
    him: { at, q: quatOf(f), v, w: over },
    thing: { at: c.at, q: quatOf(f), v: before, w: [0, 0, 0] },
  }
  c.drift = c.push = c.crouch = 0
  say(s, 'thrown', 4, at, clamp(wall.hard / 26))
}

export function stepThrown(w: World, s: State, c: Car, _key: Required<Input>, near: readonly Near[]): void {
  const fall = s.fall!, { him } = fall
  if (s.tick < fall.up) {
    // Nobody is at the wheel, and it comes to a stop.
    move(c, { drive: Math.abs(c.v) > 1 ? -Math.sign(c.v) * 0.4 : 0 }, roadOf(w, s, near))
    fly(w, s, near)
    // It stays where it is in the end, and he sits there and sees it.
    fall.thing = { at: c.at, q: quatOf(frameOf(c)), v: [0, c.vy, 0], w: c.spin }
    return
  }
  fetch(w, s, c, roadOf(w, s, near))
  him.w = [0, 0, 0]
}

function fly(w: World, s: State, near: readonly Near[]) {
  const fall = s.fall!, { him } = fall
  if (fall.up < LATER) return
  let v = add(him.v, [0, -HIM.g * DT, 0])
  const flat = Math.hypot(v[0], v[2])
  if (flat > 1) v = add(v, [-v[2] / flat, 0, v[0] / flat], s.input.lean * HIM.steer * DT * clamp(flat / 6))
  let at = add(him.at, v, DT)
  // So fast that he could be through the floor before he touches it.
  const wall = len(v) * DT > HIM.r / 2 ? crossing(w, near, him.at, at) : null
  if (wall) at = add(wall.at, wall.n, HIM.r * 0.9)
  let on = 0
  for (const t of touching(w, near, at, HIM.r)) {
    at = add(at, t.n, t.deep)
    const hard = -dot(v, t.n)
    if (hard <= 0) continue
    const hill = t.n[1] < 0.9 && t.n[1] > 0.4
    const back = hard > 1.6 ? hard * HIM.bounce : 0
    v = add(v, t.n, hard + (hill ? Math.min(back, HIM.hill.up) : back))
    if (hard > 2.2) say(s, 'oof', hard > 9 ? 3 : 1, at, clamp(hard / 18))
    if (t.n[1] > 0.6) on = Math.max(on, HIM.slides * (hill ? HIM.hill.holds : 1))
    // He rolls the way he slides.
    const slip = sub(v, mul(t.n, dot(v, t.n)))
    him.w = add(mul(him.w, 0.4), cross(t.n, slip), 0.6 / HIM.r)
  }
  // Over water he skips like a stone, and then he sits in it.
  const water = waterAt(w, at[0], at[2]), low = water === null ? 0 : water + HIM.r - HIM.wet.deep
  if (water !== null && at[1] < low && at[1] > low - 2 && (w.solid.under(at[0], at[1], at[2])?.y ?? -99) < low - HIM.r) {
    if (v[1] < -2) say(s, 'splash', 2, at, clamp(-v[1] / 14))
    at = [at[0], low, at[2]]
    v = [v[0], v[1] < -2 ? -v[1] * HIM.wet.bounce : 0, v[2]]
    on = HIM.wet.slides
    fall.wet = true
  }
  const fast = len(v)
  if (on) v = mul(v, Math.max(0, 1 - (on * DT) / Math.max(fast, 0.5)))
  him.at = at
  him.v = v
  him.q = spun(him.q, him.w, DT)
  const under = w.solid.under(at[0], at[1], at[2])
  const lost = at[1] < -40 || (w.map.sea !== null && at[1] < w.map.sea - 1.5)
  // Whoever still rolls after that long is stopped, and not who is still up in the air.
  const age = s.tick - fall.tick, long = age > HIM.most && (age > 4 * HIM.most || !under || at[1] - under.y < 2 * HIM.r)
  if ((on && fast < 1.6) || long || lost) {
    if (lost) him.at = add(s.safe.at, [0, HIM.r, 0])
    else if (under && !fall.wet) him.at = [at[0], under.y + HIM.r, at[2]]
    him.v = [0, 0, 0]
    him.w = [0, 0, 0]
    fall.still = s.tick
    fall.up = s.tick + HIM.sits
    const far = Math.hypot(at[0] - fall.from.at[0], at[2] - fall.from.at[2])
    say(s, 'flew', far > 25 ? 5 : 3, him.at, far)
  }
}

/** Every hop of the car takes so long, in seconds, and goes so high. It goes up and down by so many metres a tick at most; and so
 * high at most over what stands in its way. */
const BOUND = { time: 0.3, high: 1.1, speed: 34, drops: 0.55, jumps: 18 }

/** Where it stops for him: over him if there is room for it, and else as near as there is, on his side of the wall; in a gap too narrow
 * for it, on top of what is beside him. */
function berth(c: Car, him: V3, yaw: number, road: Road): V3 {
  const low = him[1] - HIM.r, over: V3 = [him[0], him[1] + 0.6, him[2]]
  for (const up of [1.2, 14]) for (const [far, ways] of [[0, 1], [1.2, 8], [2.4, 12], [3.6, 12], [5, 16]] as const) for (let i = 0; i < ways; i++) {
    const a = (i / ways) * TAU, [x, z] = [him[0] + Math.cos(a) * far, him[2] + Math.sin(a) * far]
    const g = road.under(x, low + up, z)
    if (!g || low - g.y > 1.2 || g.n[1] < 0.6 || (up < 2 && far && road.ray?.(over, [x, g.y + 1.2, z]))) continue
    if (fits(c, turned([x, g.y, z], yaw), road)) return [x, g.y, z]
  }
  return [him[0], low, him[2]]
}
/** No part of it is in a wall, or behind one. */
function fits(c: Car, f: Frame, road: Road): boolean {
  const k = CARS[c.model], middle = atIn(f, [0, 1.3, 0])
  return [...k.hull, ...k.wheels.map(([x, y, z]) => [x, y + 0.15, z, y * 0.9] as const)].every(([x, y, z, r]) => {
    const p = atIn(f, [x, y, z]), wall = road.ray?.(middle, p)
    return !(wall && wall.n[1] < 0.6) && !road.touch(p, r).some((t) => t.n[1] < 0.6 && t.deep > 0.1)
  })
}

/** The way it takes: a bow from where it is, towards the point beside him if it has to go round something, to him. */
const along = ({ from, by, to }: NonNullable<Fall['trip']>, u: number): [number, number] => {
  const [p, q, r] = [(1 - u) ** 2, 2 * u * (1 - u), u * u]
  return [from[0] * p + by[0] * q + to[0] * r, from[2] * p + by[1] * q + to[2] * r]
}
/** If it stands on the side one looks from: a point beside him, so far that it comes into the picture from there. Null: straight on. */
const BESIDE = 18
function roundEye(c: Car, { eye, him }: Fall): V3 | null {
  if (!eye) return null
  const [dx, dz] = [him.at[0] - eye[0], him.at[2] - eye[2]], l = Math.hypot(dx, dz) || 1
  const [ax, az] = [c.at[0] - him.at[0], c.at[2] - him.at[2]], ahead = (ax * dx + az * dz) / l, side = (az * dx - ax * dz) / l
  // Before one's eyes there is nothing to go round.
  if (ahead > -0.4 * Math.abs(side)) return null
  const k = (side < 0 ? -1 : 1) * Math.min(BESIDE, 6 + Math.hypot(ax, az) * 0.5) / l
  return [him.at[0] - dz * k, him.at[1], him.at[2] + dx * k]
}

/** How it stands on the ground at a point, by what is under each of its wheels. Put down level on a hill, half of it was in the hill and drove on in there. */
function stands(c: Car, at: V3, yaw: number, road: Road): { high: number; pitch: number; roll: number } {
  const f = turned(at, yaw)
  let [high, ahead, right, long, wide] = [0, 0, 0, 0, 0]
  for (const [x, , z] of CARS[c.model].wheels) {
    const p = atIn(f, [x, 0, z]), most = Math.hypot(x, z) * 1.4
    const y = (road.under(p[0], at[1] + most, p[2])?.y ?? at[1]) - at[1]
    long += x * x
    wide += z * z
    // A wall under one wheel, or nothing at all, is no slope.
    if (Math.abs(y) > most) continue
    high += y / 4
    ahead += x * y
    right += z * y
  }
  return { high, pitch: Math.atan(ahead / long), roll: -Math.atan(right / wide) }
}

function fetch(w: World, s: State, c: Car, road: Road) {
  const fall = s.fall!, { him } = fall
  if (!fall.trip) {
    // Once: from where, how it goes there, how long that takes, and whether it has to jump over something.
    const by = roundEye(c, fall), from = by ?? c.at
    const way = Math.hypot(him.at[0] - from[0], him.at[2] - from[2]) > 3 ? Math.atan2(-(him.at[2] - from[2]), him.at[0] - from[0]) : c.yaw
    const free = berth(c, him.at, way, road), { high, pitch, roll } = stands(c, free, way, road)
    const to: V3 = [free[0], free[1] + high, free[2]], d = Math.hypot(to[0] - c.at[0], to[2] - c.at[2])
    const hops = clamp(Math.ceil(d / BOUND.speed / BOUND.time), 2, 4)
    // The arc that clears whatever stands on the way; 0 where nothing does, and then it bounds along the ground.
    let arc = 0
    const trip = fall.trip = { from: c.at, by: by ? [by[0], by[2]] : [(c.at[0] + to[0]) / 2, (c.at[2] + to[2]) / 2], to, yaw: way, hops, arc, pitch, roll }
    const n = Math.max(4, Math.ceil(d / 0.6))
    for (let i = 1; i < n; i++) {
      const u = i / n, line = mix(c.at[1], to[1], u), [x, z] = along(trip, u)
      const g = w.solid.under(x, line + 40, z)
      if (g && g.y > line + 0.9) arc = Math.max(arc, (g.y - line + 1.2) / (4 * u * (1 - u)))
    }
    // Where he lies now: at the last hop he comes up to meet it, and it must not go up after him.
    Object.assign(trip, { hops: arc ? 1 : hops, arc: Math.min(arc, BOUND.jumps) })
    fall.on = s.tick + Math.round((arc ? clamp(Math.max(d / 42, Math.sqrt(trip.arc) * 0.24), 0.7, 1.1) : hops * BOUND.time) * 60)
  }
  const { trip } = fall
  const whole = fall.on - fall.up
  const t = clamp((s.tick - fall.up) / whole)
  const u = ease(t) * 0.5 + t * 0.5
  const [x, z] = along(trip, u), [x1, z1] = along(trip, u + 0.02)
  const low = mix(trip.from[1], trip.to[1], u)
  const hop = (t * trip.hops) % 1
  const arc = 4 * hop * (1 - hop)
  const was = c.at
  // It may still have been up in the air: down from there, and over whatever lies on the way, it goes and does not leap.
  const want = trip.arc ? low + 4 * u * (1 - u) * trip.arc : (road.under(x, low + 1.5, z)?.y ?? low) + BOUND.high * arc
  const most = trip.arc ? Infinity : Math.max(BOUND.drops, Math.abs(want - was[1]) / Math.max(1, fall.on - s.tick + 1))
  const y = was[1] + clamp(want - was[1], -most, most)
  c.at = [x, y, z]
  // Its nose goes ahead, and at the end the way it shall stand.
  const ahead = u < 0.96 && Math.hypot(x1 - x, z1 - z) > 0.01 ? Math.atan2(z - z1, x1 - x) : trip.yaw
  c.yaw = wrap(c.yaw + wrap(ahead - c.yaw) * (t < 1 ? 0.25 : 1))
  const lies = ease((t - 0.8) / 0.2)
  c.pitch = mix((0.5 - hop) * 0.6, trip.pitch, lies)
  c.roll = trip.roll * lies
  c.vy = (c.at[1] - was[1]) / DT
  c.wheels.forEach((o) => { o.press = clamp(0.4 - arc * 0.6 + (hop < 0.12 && t > 0.1 ? 0.5 : 0)) })
  // At the last hop he is in his seat before he knows it.
  const seat = atIn(turned(c.at, c.yaw, 0, c.pitch), CARS[c.model].seat)
  const up = clamp((s.tick - fall.on + 14) / 14)
  if (up > 0) him.at = add(mul(him.at, 1 - up * 0.4), mul(seat, up * 0.4))
  him.q = quatOf(turned(him.at, c.yaw))
  fall.thing = { at: c.at, q: quatOf(frameOf(c)), v: [0, c.vy, 0], w: [0, 0, 0] }
  if (s.tick < fall.on) return
  Object.assign(c, { v: Math.min(9, CARS[c.model].top * 0.4), side: 0, vy: 0, spin: [0, 0, 0], air: 0, over: 0,
    // Whoever holds W wants to drive on, and not to flip.
    held: [Math.sign(s.input.drive) * 99, Math.sign(s.input.lean) * 99] })
  // The hole it may have been in when he flew out is not here.
  delete c.bug.hole
  s.fall = null
  say(s, 'fetched', 2, c.at)
}
