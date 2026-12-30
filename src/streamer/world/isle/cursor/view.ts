import { clamp } from '../../../deadwatch/ending/mesh'
import { crownsOf, type Crown } from '../../ride/crowns'
import type { State, V3, World } from '../../types'

// Where the eye goes when the arrow is after him, for the rules: they know what stands beside the road, and the eye (eye.ts) does not.

/** Seconds it takes to go round him. */
export const SWINGS = 0.85
/** On its way round it stays so near him: over the road, and not in the trees beside it. */
export const PASSES = 5.2
/** Half way round, 0 to 1 and back: how far it is from both ends. */
export const between = (u: number): number => Math.sin(clamp(u) * Math.PI) ** 0.7

export const inCrown = (t: Crown, [x, y, z]: V3, by: number): boolean => y > t.low - by && y < t.high + by && Math.hypot(x - t.x, z - t.z) < t.r + by

/** On which side of him it goes round: 1 his right, -1 his left. On both it could; it takes the one where less is in its way, in the time it needs. `back`: from before him to behind him. */
export function sideOf(s: State, w: World, back = false): 1 | -1 {
  const { at, yaw, v } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  const near = crownsOf(w).filter((t) => Math.hypot(t.x - at[0], t.z - at[2]) < 26)
  const blocks = (side: 1 | -1): number => [0.2, 0.35, 0.5, 0.65, 0.8].reduce((sum, u) => {
    const a = side * u * Math.PI, far = 8 + (PASSES - 8) * between(u), on = v * (back ? 1 - u : u) * SWINGS
    // From right behind him to right before him.
    const [ahead, right] = [on - Math.cos(a) * far, Math.sin(a) * far]
    const p: V3 = [at[0] + c * ahead + n * right, at[1] + 4, at[2] - n * ahead + c * right]
    const hit = near.some((t) => inCrown(t, p, 0.6)) || !!w.solid.ray([at[0] + c * on, at[1] + 2.4, at[2] - n * on], p, false, true)
    return sum + Number(hit)
  }, 0)
  return blocks(1) <= blocks(-1) ? 1 : -1
}
