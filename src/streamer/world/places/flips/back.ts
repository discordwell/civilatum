import { TAU, clamp, wrap } from '../../../roll/math'
import { G } from '../../ride/cars'
import type { Actor, Car, State, V3, Wheel } from '../../types'
import { edge, F, LOT, RIM } from './plan'

// Over the rim and out: never. It throws one up and back in, and on the way up the car turns round, so that whoever just
// holds W comes down facing the lot.

export interface RimState {
  /** The tick at which he last had his wheels on it. */
  on: number
  /** He has come up over its lip, and this is the way he shall face when he is down. */
  up: { yaw: number } | null
}

/** The way out of the lot at a point. */
function out(x: number, z: number): readonly [number, number] {
  const e = 0.5
  const [a, b] = [edge(x + e, z) - edge(x - e, z), edge(x, z + e) - edge(x, z - e)]
  const l = Math.hypot(a, b) || 1
  return [a / l, b / l]
}
/** Turns a ride about its middle without changing where it flies. */
export function turnRide(r: Car | Wheel, by: number): void {
  const [c, n] = [Math.cos(by), Math.sin(by)]
  const { v, side } = r
  Object.assign(r, { yaw: wrap(r.yaw + by), v: v * c - side * n, side: v * n + side * c })
}

export const rimGuard: Actor<RimState> = {
  id: 'flips.rim', at: [LOT.x, F, LOT.z], wakes: 130,
  begin: () => ({ on: -999, up: null }),
  step(me, s: State) {
    const r = s.ride
    if (s.fall || s.rail || s.held) return void (me.up = null)
    const [x, y, z] = r.at
    const e = edge(x, z)
    if (r.air === 0) {
      me.up = null
      if (e > 1.2 && e < 5 && y > F + 0.4 && y < F + RIM.high + 1) me.on = s.tick
      return
    }
    if (e > 9 || e < 0 || s.tick - me.on > 12 + (me.up ? 240 : 0)) return void (me.up = null)
    const [ox, oz] = out(x, z)
    const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
    const v: V3 = [r.v * c + r.side * n, r.vy, -r.v * n + r.side * c]
    const goes = v[0] * ox + v[2] * oz
    if (!me.up) {
      if (goes < 0.5 || r.vy < 1.5) return
      // As a ball comes back from a wall: along it he goes on the way he went.
      const [tx, tz] = [c - 2 * Math.max(0, c * ox - n * oz) * ox, -n - 2 * Math.max(0, c * ox - n * oz) * oz]
      me.up = { yaw: Math.atan2(-tz, tx) }
    }
    // Over its upper edge, no further, and a little back from there.
    const want = clamp((2.7 - e) * 3.2, -5, 1.6)
    const more = (want - goes) * 0.14
    const [vx, vz] = [v[0] + ox * more, v[2] + oz * more]
    Object.assign(r, { v: vx * c - vz * n, side: vx * n + vz * c })
    if (Math.abs(s.input.lean) > 0.1) return
    const left = (r.vy + Math.sqrt(Math.max(0, r.vy ** 2 + 2 * G * Math.max(0, y - F - 1.6)))) / G
    const turn = wrap(me.up.yaw - r.yaw)
    turnRide(r, clamp(turn / Math.max(4, left * 60 * 0.6), -TAU / 40, TAU / 40))
  },
  draw() {},
}
