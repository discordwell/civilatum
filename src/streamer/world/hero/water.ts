import { atIn, turned } from '../../deadwatch/ending/mesh'
import { clamp, mix } from '../../roll/math'
import { floatOf } from '../cast/figures/float'
import { SEA } from '../ride/tuning'
import { ringSeen } from '../ride/water'
import type { Frame, Sink, State, V3, Wheel } from '../types'
import { scale } from './frame'

/** A swimming ring, flat on the water even while the wheel turns and leans. It is a flamingo, of course, with the face of all the others (cast/figures/float.ts). */
export function buoy(m: Sink, road: Frame, r: Wheel, tick: number) {
  const air = clamp(r.ring ?? 0)
  // The neck comes up as the air goes in, and nods a little with the waves; its eyes are on whatever comes next.
  floatOf(m, { ...scale(road, r.radius), o: atIn(road, [0, (mix(SEA.draft, SEA.ring, air) + 0.07) * r.radius, 0]) }, air, 0.05 * Math.sin(tick / 23), 0.7 * Math.sin(tick / 61))
}

/** Lay each out behind him like ducklings. The waterline follows the draft as the ring fills. */
export function swimming(s: State, r: Wheel, i: number, k: number, tall: number, trail: number): Frame {
  const a = s.tick / 16 - i * 0.93
  const side = 0.18 * Math.sin(a) + 0.25 * Math.sin(i * 0.67)
  const ring = ringSeen(s, r), back = (ring ? 1.71 : 1.04) * r.radius + trail
  const depth = mix(SEA.draft, SEA.ring, ring) * r.radius
  const y = depth + 0.028 * Math.cos(a) - Math.min(0.083, tall * k * 0.26)
  const o: V3 = atIn(turned(r.at, r.yaw), [-back, y, side])
  return turned(o, r.yaw + 0.4 * Math.sin(i * 2), 0.19 * Math.cos(a), 0.15 * Math.sin(a))
}
