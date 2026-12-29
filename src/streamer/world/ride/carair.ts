import { add, dot, unit } from '../../deadwatch/ending/mesh'
import { clamp, TAU } from '../../roll/math'
import type { Car, V3 } from '../types'
import { DT, type Felt, type Going, type Road } from './carbody'
import { G, type CarSpec } from './cars'

/** Seconds it rocks on its roof. */
const ROCKS = 0.62
/** Ticks after which a key that is down counts as driving. */
export const LONG = 28

/**
 * In the air: the keys pressed there flip it and spin it. With none it gets its wheels under it, sooner than it should.
 * A key that was down when it left the ground is still driving, and does nothing until it is let go.
 */
export function fly({ f, mid, vel, w }: Going, c: Car, k: CarSpec, road: Road, drive: number, lean: number, g: number) {
  if (Math.sign(drive) !== Math.sign(c.held[0])) c.held[0] = 0
  if (Math.sign(lean) !== Math.sign(c.held[1])) c.held[1] = 0
  // One pressed on a ramp, just before its lip, is meant for the air.
  if (c.air === 1 && c.pitch > 0.17) c.held = [Math.abs(c.held[0]) > LONG ? c.held[0] : 0, Math.abs(c.held[1]) > LONG ? c.held[1] : 0]
  const flip = c.held[0] ? 0 : drive, twirl = c.held[1] ? lean * 0.3 : lean
  // On its roof it lies there first (flop).
  if (c.over) return
  const soon = (rate: number) => 1 - Math.exp(-DT * rate)
  w[1] += (-twirl * k.twirl - w[1]) * soon(7)

  // When it comes down, and on what.
  let left = 9, floor: V3 | null = null
  const below = road.under(mid[0], mid[1], mid[2])
  if (below) {
    const high = mid[1] - k.heavy - below.y
    // Without gravity it comes down only if it is on its way down.
    if (g > 0) left = Math.max(0, (vel[1] + Math.sqrt(Math.max(0, vel[1] ** 2 + 2 * g * high))) / g)
    else if (vel[1] < 0) left = Math.min(left, Math.max(0, high) / -vel[1])
    const there = left < 1.2 ? road.under(mid[0] + vel[0] * left, mid[1] + Math.max(1, vel[1] * left + 1), mid[2] + vel[2] * left) : null
    floor = (there ?? below).n
  }
  // Until then its nose goes a little where it flies.
  const flat = unit([f.x[0], 0, f.x[2]])
  const goes = vel[0] * flat[0] + vel[2] * flat[2]
  const nose = f.y[1] > 0 ? clamp(Math.atan2(vel[1], Math.max(6, Math.abs(goes))) * 0.45, -0.45, 0.45) * Math.sign(goes) : 0
  const wants = left < 0.55 && floor && floor[1] > 0.6 ? floor : add([0, Math.cos(nose), 0], flat, -Math.sin(nose))
  const [ux, uy, uz] = [dot(wants, f.x), dot(wants, f.y), dot(wants, f.z)]
  const side = Math.hypot(ux, uz)
  const over = Math.atan2(side, uy)
  const saved = left < 0.4 && over < 1.5
  if (flip && !saved) {
    w[2] += (-flip * k.flip - w[2]) * soon(9)
    w[0] -= w[0] * soon(5)
    return
  }
  // The way back, about x and z. On its back every way is as good.
  const [ax, az] = side > 1e-3 ? [uz / side, -ux / side] : [0, 1]
  let rate = Math.min(over * 6, k.flip * 0.9 + 1)
  // More than half way over it goes on round.
  if (over > 1.7 && ax * w[0] + az * w[2] < -1.5) rate = -k.flip
  // It has to be round by the time it is down, if that can be done at all.
  else if (left < 0.6) rate = Math.max(rate, Math.min(over / Math.max(0.08, left), k.flip * 1.5 + 2))
  const how = soon(saved ? 16 : 8)
  w[0] += (ax * rate - w[0]) * how
  w[2] += (az * rate - w[2]) * how
}

/** On its roof it rocks, once, twice, and flops back over. Hung on an edge it does the same. */
export function flop(b: Going, c: Car, g: number, drive: number, lean: number, felt: Felt) {
  const { f, w } = b
  if (f.y[1] > 0.7 && c.air < 60) return
  c.over++
  const t = c.over * DT
  // The side that is up already comes over.
  const side = f.z[1] >= 0 ? 1 : -1
  if (t < ROCKS) {
    // Each time further than the last.
    w[0] += Math.cos(t * TAU * 2.4) * (14 + 40 * t) * DT * side
    w[1] *= 0.97
    return
  }
  const up = 6.2
  b.vel = add(b.vel, [0, up - Math.min(0, b.vel[1]), 0])
  w[0] = (side * Math.acos(clamp(f.y[1], -1, 1))) / (((2 * up) / Math.max(g, G * 0.4)) * 0.82)
  c.over = 0
  c.air = 7
  c.held = [Math.sign(drive) * 99, Math.sign(lean) * 99]
  felt.flopped = true
}
