import { clamp } from '../../../deadwatch/ending/mesh'
import type { State, V3, World } from '../../types'
import { standing, type Stands } from './things'

// Where the eye goes when the arrow is after him, for the rules: they know what stands beside the road, and the eye (eye.ts) does not.

/** Seconds it takes to go round him. */
export const SWINGS = 0.85
/** On its way round it stays so near him: over the road, and not in the trees beside it. */
export const PASSES = 5.2
/** Half way round, 0 to 1 and back: how far it is from both ends. */
export const between = (u: number): number => Math.sin(clamp(u) * Math.PI) ** 0.7

/** The crown of a tree: how wide, and from where to where; for one of the size 1. */
const CROWN: Record<string, readonly [r: number, low: number, high: number]> = {
  'things.oakTree': [3.3, 2.2, 7.9], 'things.fir': [2.6, 1.4, 8.7], 'things.poplar': [1.9, 1.6, 9.5],
}
export interface Tree { at: V3; r: number; low: number; high: number }
const known = new WeakMap<World, Tree[]>()
export function crowns(w: World): readonly Tree[] {
  let all = known.get(w)
  if (!all) known.set(w, (all = standing(w).flatMap((t: Stands) => {
    const c = CROWN[w.copies[t.copy]!.prop.id]
    return c ? [{ at: t.at, r: c[0] * t.size, low: t.at[1] + c[1] * t.size, high: t.at[1] + c[2] * t.size }] : []
  })))
  return all
}
export const inCrown = (t: Tree, [x, y, z]: V3, by: number): boolean => y > t.low - by && y < t.high + by && Math.hypot(x - t.at[0], z - t.at[2]) < t.r + by

/** On which side of him it goes round: 1 his right, -1 his left. On both it could; it takes the one where less is in its way, in the time it needs. `back`: from before him to behind him. */
export function sideOf(s: State, w: World, back = false): 1 | -1 {
  const { at, yaw, v } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  const near = crowns(w).filter((t) => Math.hypot(t.at[0] - at[0], t.at[2] - at[2]) < 26)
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
