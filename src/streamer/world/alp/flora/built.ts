import { heightAt } from '../../solid'
import type { World } from '../../types'

// Nothing that is sown comes up through what stands there: boards, bridges, slabs, roots, stones. Nobody has to say where his are (they had forgotten it, and clover grew through the bridge): whatever is solid is asked.

/** So much lower than what it lies under a plant does not know of it; and so far from its edge it keeps, a tenth of his wheel. */
const LOW = 2.4, BESIDE = 0.2
const over = (w: World, x: number, z: number): boolean => { const g = heightAt(w.land, x, z), on = g === g ? w.solid.under(x, g + LOW, z) : null; return !!on && on.y > g + 0.03 }
/** Whether something lies on the ground at a point, or right beside it. */
export const built = (w: World, x: number, z: number): boolean => over(w, x, z) || over(w, x + BESIDE, z) || over(w, x - BESIDE, z) || over(w, x, z + BESIDE) || over(w, x, z - BESIDE)
/** How much of the ground within a metre of a point is covered, 0 to 1. Most of the alp is not, and there one question is enough. */
export function covered(w: World, x: number, z: number): number {
  if (!over(w, x, z)) return 0
  let n = 1
  for (const [a, b] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]] as const) if (over(w, x + a, z + b)) n++
  return n / 5
}
