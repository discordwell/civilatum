import { T } from '../../roll/tuning'
import { bitten, brink } from '../draw/bites'

// What of his cheese is under a sole: the rind, the hollow of a bite at the edge of the gap, or nothing. All in radii of the wheel, and along it in radians from the middle of the gap.

/** How far from its middle the cheese reaches there; -1: there is none. */
export function rindAt(from: number, z: number): number {
  const off = Math.abs(from) - T.wedge, end = from > 0 ? 0 : 1
  if (off < 0) return -1
  const deep = Math.abs(z) < 0.34 ? bitten(end, z) : 0
  // Down into it, steep first and then flat (draw/dairy.ts `scoop`).
  return off >= deep ? 1 : brink(end, z) + (0.996 - brink(end, z)) * (off / deep) ** 1.7
}

/** Half as long and as broad as a sole is there. */
const SOLE = { long: 0.2, broad: 0.07 }, STEPS = 5
/** How a sole lies whose middle is there: so much lower than on the round rind, and tilted by so much, + its toes up; or null where nothing is under it. `way`: 1 if his toes point to where the numbers fall. */
export function lies(from: number, z: number, way = 1): { down: number; tilt: number } | null {
  // The highest cheese across its breadth, step by step from heel to toe, seen from where it lies.
  const at: [along: number, high: number][] = []
  for (let i = -STEPS; i <= STEPS; i++) {
    const along = (i / STEPS) * SOLE.long, c = from - along * way
    const r = Math.max(rindAt(c, z), rindAt(c, z - SOLE.broad), rindAt(c, z + SOLE.broad))
    // It bends with the round of the wheel: only what is missing from that counts.
    if (r > 0) at.push([along, r - 1])
  }
  if (!at.length) return null
  let high = -Infinity, tilt = 0
  for (const [a, h] of at) for (const [b, k] of at) {
    if (a > 0 || b < 0) continue
    const here = b - a < 1e-6 ? h : h + ((k - h) * -a) / (b - a)
    if (here > high) [high, tilt] = [here, b - a < 1e-6 ? tilt : Math.atan2(k - h, b - a)]
  }
  if (high > -Infinity) return { down: -high, tilt }
  // It sticks out over the edge: it lies on that and tips over it.
  const [a, h] = at[0]![0] > 0 ? at[0]! : at[at.length - 1]!
  return { down: -h, tilt: a > 0 ? 0.45 : -0.45 }
}
