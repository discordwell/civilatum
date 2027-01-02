import { clamp } from '../../roll/math'
import type { Pose } from '../../roll/pose'
import type { V3 } from '../types'

// How his feet are on his cheese on the alp, where that is whole and round (MapDef.round): he walks on it as on any round thing (stride.ts), one foot down while the other goes on. On the island it has a gap, over which he hops.

/** How high a foot is on its way, in his own measure. */
export const RUNS = 0.16
/** How he stands on the alp: his soles so far out to each side, in his own measure, and his belly so much higher over them than on the island; where he stands still one foot so many radians behind the other, or from the side his two legs are one: there one saw two feet stick out from under a ball, and not which of them carries it (an art director, 2027-01-01). */
export const STANDS = { apart: 0.34, higher: 0.11, behind: 0.34 } as const
/** His hips go a part of the way his chest goes, and so does each foot, on its own spot: with both feet straight on and his chest to us he stood there screwed together, one thigh before the other. */
const TURNS = { goes: 0.75, most: 0.85 } as const
export function turnsOut(p: Pose): void {
  // (Astride in the water, a leg down on either side, he would have them in the cheese.)
  if (Math.min(p.feet[0][1], p.feet[1][1]) < -0.15) return
  const a = clamp(TURNS.goes * p.yaw, -TURNS.most, TURNS.most) * (1 - clamp(Math.abs(p.hips) * 3)), [c, n] = [Math.cos(a), Math.sin(a)]
  p.hips += a
  p.feet = p.feet.map(([x, y, z]): V3 => [x * c - z * n, y, z * c + x * n]) as Pose['feet']
}
