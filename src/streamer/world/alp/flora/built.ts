import { heightAt } from '../../solid'
import type { World } from '../../types'

// No plant comes up through what stands there: boards, slabs, roots, stones. Whatever is solid is asked, and nobody has to say where his is. The grass is worked out before all of that has come (the page builds the cellar first, and the rest while he sleeps): for that whoever lays boards says so (`boards`, sown.ts).

/** So much lower than what it lies under a plant does not know of it; and so far from its edge it keeps, a tenth of his wheel. */
const LOW = 2.4, BESIDE = 0.2
const over = (w: World, x: number, z: number): boolean => { const g = heightAt(w.land, x, z), on = g === g ? w.solid.under(x, g + LOW, z) : null; return !!on && on.y > g + 0.03 }
/** Whether something lies on the ground at a point, or right beside it. */
export const built = (w: World, x: number, z: number): boolean => over(w, x, z) || over(w, x + BESIDE, z) || over(w, x - BESIDE, z) || over(w, x, z + BESIDE) || over(w, x, z - BESIDE)
