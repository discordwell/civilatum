import { TAU, clamp, wrap } from '../../../roll/math'
import { G } from '../../ride/cars'
import { say } from '../../ride/moments'
import type { Actor, Car, State, V3, Wheel } from '../../types'
import type { BoxState } from './box'
import { givesAt } from './canvas'
import { edge, F, LIP, LOT, RIM } from './plan'
import type { SkyCarState } from './sky-car'

// What the lot itself does. Over the rim and out: never. It throws one up and back in, and on the way up the car turns round, so
// that whoever just holds W comes down facing the lot. And its floor throws the cheese back as well: a drop is three landings.

export interface RimState {
  /** The tick at which he last had his wheels on it. */
  on: number
  /** He has come up over its lip, and this is the way he shall face when he is down. */
  up: { yaw: number } | null
  /** How fast the cheese came down a tick ago, m/s. */
  falls: number
}
/** Slower than this a landing is one landing; and after each the cheese leans so much more. */
const BACK = { from: 5, tips: 1.4 }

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
  begin: () => ({ on: -999, up: null, falls: 0 }),
  step(me, s: State) {
    const r = s.ride
    const fell = me.falls
    me.falls = r.kind === 'wheel' && r.air > 12 && !s.held && !s.fall ? -r.vy : 0
    if (s.fall || s.rail || s.held) return void (me.up = null)
    const [x, y, z] = r.at
    const e = edge(x, z)
    if (r.kind === 'wheel' && fell > BACK.from && r.air === 0 && e < LIP && !(s.cast['flips.car'] as SkyCarState | undefined)?.on) {
      const box = s.cast['flips.box'] as BoxState | undefined
      const heavy = s.hats.includes('anvil') ? 0.67 : 1
      r.lean *= BACK.tips
      Object.assign(r, { vy: fell * givesAt(box?.dial ?? 12).floor * heavy, air: 14 })
      say(s, 'boing', 1, r.at, Math.min(1, fell / 24), 'flips.floor')
      return
    }
    if (r.air === 0) {
      me.up = null
      if (e < 0.8 || e > LIP + 0.8 || y < F + 0.2 || y > F + RIM.high + 1) return
      me.on = s.tick
      // Hanging there with W held gets nobody anywhere: its nose goes round to the way down.
      const [ox, oz] = out(x, z)
      const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
      const goes = c * ox + n * oz
      // The cheese never gets over it: the last hand's breadth is always missing.
      if (r.kind === 'wheel') {
        if (goes * r.v > 0) r.v = Math.sign(r.v) * Math.min(Math.abs(r.v), Math.sqrt(26 * Math.max(0, F + RIM.high - 0.5 - y)) / Math.max(0.3, Math.abs(goes)))
        return
      }
      if (Math.abs(r.v) > 4 || Math.abs(s.input.lean) > 0.1 || y < F + 0.8) return
      if (goes > -0.2) turnRide(r, (c * oz - n * ox > 0 ? 1 : -1) * 0.03)
      return
    }
    if (e > LIP + 6 || e < 0 || s.tick - me.on > 12 + (me.up ? 240 : 0)) return void (me.up = null)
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
    const want = clamp((LIP - 2 - e) * 3, -6, 1.6)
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
