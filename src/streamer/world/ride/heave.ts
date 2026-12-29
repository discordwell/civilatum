import type { Fall, Quat, State, V3, Wheel, World } from '../types'
import type { Near } from './bodies'
import { groundAt } from './ground'
import { before, open, reaches, roomy } from './room'
import { DT, WHEEL, clamp, wrap } from './tuning'
import { about, between, cross, leaning, normal, times, toFrame, toQuat, unit } from './turns'

// The end of every fall on land: he gets his paws under the edge of the cheese that is next to him, tugs once in vain, heaves
// it up onto its edge, gives it a twirl the way he wants to go, and is on top of it.

/** Seconds, and his middle above his feet, as fall.ts has them. */
interface Beat { heave: number; hop: number; middle: number }

/** How far it is up, 0 to 1: a tug first that comes to nothing. */
function risen(u: number): number {
  if (u < 0.36) return 0.13 * Math.sin((u / 0.36) * Math.PI)
  const x = clamp((u - 0.36) / 0.64)
  return x * x * (3 - 2 * x)
}
const standing = (yaw: number, turn: number): Quat => times(toQuat(leaning(yaw, 0)), about([0, 0, 1], -turn))

/** From how it lies to how it stands, by the edge that is next to him. */
function begin(w: World, near: readonly Near[], r: Wheel, f: Fall, middle: number): NonNullable<Fall['lift']> {
  const [it, him] = [f.thing.at, f.him.at]
  const far = Math.hypot(him[0] - it[0], him[2] - it[2])
  const [x, z] = far > 0.05 ? [(him[0] - it[0]) / far, (him[2] - it[2]) / far] : [Math.sin(f.from.yaw), Math.cos(f.from.yaw)]
  // Its axle goes over from upright to level, away from him or towards him: whichever way his edge of it comes up.
  const axle = toFrame(f.thing.q, [0, 0, 0]).z
  const side = axle[1] > 0 ? -1 : 1
  const level: V3 = [x * side, 0, z * side]
  const over = cross(axle, level)
  const q1 = times(normal([over[0], over[1], over[2], 1 + axle[0] * level[0] + axle[2] * level[2]]), f.thing.q)
  const yaw = Math.atan2(level[0], level[2])
  const own = toQuat(leaning(yaw, 0))
  const rolled = times([-own[0], -own[1], -own[2], own[3]], q1)
  // It goes a little away from him as it comes up; not in under something low.
  const off = before(w, near, it, [it[0] - x * 0.3, it[1], it[2] - z * 0.3])
  const [ax, , az] = roomy(w, near, off[0], it[1] - WHEEL.half * r.radius, off[2], r.radius) ? off : it
  // Up a steep bank that is higher than where it lies, and from below it one would find what is under the bank.
  const y = groundAt(w, near, ax, it[1] + 1.1, az)?.y ?? it[1] - WHEEL.half
  return { thing: it, q: f.thing.q, him: [him[0], him[1] - middle, him[2]], way: [ax, az], y, yaw, turn: -2 * Math.atan2(rolled[2], rolled[3]), to: open(w, [ax, y, az], f.from.yaw) }
}

export function heaves(w: World, s: State, near: readonly Near[], r: Wheel, f: Fall, T: Beat): void {
  const l = (f.lift ??= begin(w, near, r, f, T.middle))
  const t = (s.tick - f.heave) * DT
  const up = risen(t / T.heave)
  const [x, z] = l.way
  const hop = clamp((t - T.heave) / T.hop)
  // It turns on its edge under him, the short way round, while he is in the air.
  const spin = wrap(l.to - l.yaw)
  const u = hop * hop * (3 - 2 * hop)
  const q = up < 1 ? between(l.q, standing(l.yaw, l.turn), up) : standing(wrap(l.yaw + spin * u), l.turn)
  const at: V3 = [l.thing[0] + (x - l.thing[0]) * up, l.y + reaches(q, r.radius, [0, 1, 0]), l.thing[2] + (z - l.thing[2]) * up]
  f.thing = { at, q, v: [0, 0, 0], w: [0, 0, 0] }
  // He leans into it, close behind its edge; and up.
  const away = unit([l.him[0] - x, 0, l.him[2] - z])
  const close = Math.min(Math.hypot(l.him[0] - x, l.him[2] - z), WHEEL.half * r.radius + 0.62)
  const k = clamp(t / T.heave)
  const foot: V3 = [l.him[0] + (x + away[0] * close - l.him[0]) * k, l.him[1] + (l.y - l.him[1]) * k, l.him[2] + (z + away[2] * close - l.him[2]) * k]
  const face = Math.atan2(away[2], -away[0])
  f.him = {
    at: [foot[0] + (x - foot[0]) * hop, foot[1] + (l.y + 2 * r.radius - foot[1]) * hop + T.middle + 1.5 * hop * (1 - hop) * (2 - hop), foot[2] + (z - foot[2]) * hop],
    q: toQuat(leaning(face + wrap(l.to - face) * hop, 0)), v: [0, 0, 0], w: [0, 0, 0],
  }
}
