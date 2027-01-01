import { dice, WORLD, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Prop, Site } from '../../../types'
import { rock } from './forms'
import { on } from './on'

// Stones that come through the turf: gneiss, with two hundred years of lichen on it. As large as a house for him, or as a chair. What is smaller and only lies there: lying.ts.

const shapes: readonly { r: V3; faces: number }[] = [
  { r: [1, 0.62, 0.8], faces: 8 }, { r: [1, 0.44, 0.7], faces: 9 }, { r: [0.8, 0.9, 0.74], faces: 7 }, { r: [1.2, 0.36, 0.86], faces: 10 }, { r: [0.95, 0.74, 1], faces: 6 },
]
/** How much deeper they go than they look: the lower side of the steepest slope they lie on is still in the turf. */
const ROOT = 1.1
/** A metre and more across, to be made larger or smaller by whoever puts it down; its foot is some way in the ground. */
export const STONES: readonly Prop[] = shapes.map(({ r, faces }, i) => ({
  id: `alp.stone.${i}`, floor: 'stone', solid: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [10, 6], faces, root: ROOT }),
  draw: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [30, 18], faces, root: ROOT }), far: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [24, 12], faces, root: ROOT }),
}))
const TINTS: readonly RGB[] = [[1, 1, 1], [1.08, 1.04, 0.97], [0.9, 0.92, 0.95], [1.02, 0.96, 0.9]]
export function stone(site: Site, x: number, z: number, size: number, n: number, sunk = 0.28): void {
  site.put(STONES[Math.floor(dice(n * 3.3) * STONES.length)]!, x, z, { size, yaw: dice(n) * 6.28, y: size * (0.42 - sunk), tint: TINTS[Math.floor(dice(n * 1.9) * 4)]!, tilt: [0.24 * (dice(n + 2) - 0.5), 0.24 * (dice(n + 5) - 0.5)] })
}
/** A few together, the largest first, the others where they have come to lie below it. */
export function some(site: Site, s: number, right: number, size: number, many: number, n: number): void {
  const { at: [x, , z] } = on(site, s, right)
  stone(site, x, z, size, n)
  for (let i = 1; i < many; i++) {
    const a = 6.28 * dice(n + i * 5), far = size * (0.9 + 0.9 * dice(n + i * 7)), k = size * (0.16 + 0.3 * dice(n + i * 11))
    const [px, pz] = [x + Math.cos(a) * far, z + Math.sin(a) * far]
    if (site.road(px, pz) > k + 0.5) stone(site, px, pz, k, n + i * 13, 0.2)
  }
}
/** Where they lie: so far along the round and beside it, how large the largest is, how many. Nowhere in a row, and long stretches have none. */
const LIE: readonly (readonly [s: number, right: number, size: number, many: number])[] = [
  [112, 10, 2.6, 4], [160, -11, 2.4, 3], [178, 9.8, 3.6, 5], [256, 9.5, 1.6, 4], [281, -9.4, 3.4, 5], [349, -7.4, 1.5, 3], [404, 9.6, 2.4, 3], [446, -8.8, 3.8, 5], [492, 9.4, 2, 3], [550, 10, 3.2, 5], [591, -7.8, 2.2, 4], [682, 8.4, 2.6, 4], [742, -8, 1.4, 3],
  [949, -9.4, 2.8, 4], [1050, 11.4, 4.8, 7], [1077, 8.6, 2, 4], [1112, -8.4, 2.6, 5], [1147, 8.6, 1.8, 3], [1178, -8.2, 3, 4], [1256, 8.2, 2.2, 3], [1283, 9.4, 3.4, 5], [1330, -7.6, 1.6, 3], [1371, 9.4, 2.8, 4], [1538, -8.2, 2, 4], [1584, 8.4, 1.7, 3],
]
export function stones(site: Site): void {
  for (const [i, [s, right, size, many]] of LIE.entries()) some(site, s, right, size, many, 3 + i * 17)
}
/** Where they are, and how far their small ones lie round them: whatever else lies about (lying.ts) keeps off. */
export const greatStones = (site: Site): readonly (readonly [x: number, z: number, r: number])[] => LIE.map(([s, right, size]) => { const { at: [x, , z] } = on(site, s, right); return [x, z, size * 1.8] })
