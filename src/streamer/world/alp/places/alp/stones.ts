import { dice, turned, WORLD, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Prop, Site } from '../../../types'
import { rock } from './forms'
import { mark, on } from './on'

// Stones that come through the turf, and those that feet have kicked out of the path: gneiss, with two hundred years of lichen on it. As large as a house for him, or as a chair.

const shapes: readonly { r: V3; faces: number; mossy: number }[] = [
  { r: [1, 0.62, 0.8], faces: 8, mossy: 0.35 }, { r: [1, 0.44, 0.7], faces: 9, mossy: 0.15 }, { r: [0.8, 0.9, 0.74], faces: 7, mossy: 0.5 }, { r: [1.2, 0.36, 0.86], faces: 10, mossy: 0.25 }, { r: [0.95, 0.74, 1], faces: 6, mossy: 0.6 },
]
/** A metre and more across, to be made larger or smaller by whoever puts it down; its foot is some way in the ground. */
export const STONES: readonly Prop[] = shapes.map(({ r, faces, mossy }, i) => ({
  id: `alp.stone.${i}`, floor: 'stone', solid: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [10, 6], faces }),
  draw: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [30, 18], faces, mossy }), far: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [9, 6], faces, mossy }),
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
export function stones(site: Site): void {
  some(site, mark(100, 168), 9, 3.4, 5, 3)
}
void turned
