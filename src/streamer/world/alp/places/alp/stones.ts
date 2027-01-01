import { dice, WORLD, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Prop, Site } from '../../../types'
import { edge } from '../../height'
import { brook } from '../../stream'
import { ALP } from '../../stuff'
import { rock } from './forms'
import { on } from './on'

// Stones that come through the turf, and those that feet have kicked out of the path: gneiss, with two hundred years of lichen on it. As large as a house for him, or as a chair.

const shapes: readonly { r: V3; faces: number }[] = [
  { r: [1, 0.62, 0.8], faces: 8 }, { r: [1, 0.44, 0.7], faces: 9 }, { r: [0.8, 0.9, 0.74], faces: 7 }, { r: [1.2, 0.36, 0.86], faces: 10 }, { r: [0.95, 0.74, 1], faces: 6 },
]
/** How much deeper they go than they look: the lower side of the steepest slope they lie on is still in the turf. */
const ROOT = 1.1
/** A metre and more across, to be made larger or smaller by whoever puts it down; its foot is some way in the ground. */
export const STONES: readonly Prop[] = shapes.map(({ r, faces }, i) => ({
  id: `alp.stone.${i}`, floor: 'stone', solid: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [10, 6], faces, root: ROOT }),
  draw: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [30, 18], faces, root: ROOT }), far: (s) => rock(s, WORLD, r, 11 + i * 7, { net: [9, 6], faces, root: ROOT }),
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

/** What the wheels and hooves have kicked out of the path, and what the rain has washed to its edges: grit and pebbles, of which one sees the nearest hundred. (Dusty, as the earth they lie in: as `rock` so near the ground they were wet through, and black.) */
const PEBBLES: readonly Prop[] = [[1, 0.62, 0.8], [0.8, 0.7, 0.9], [1.2, 0.5, 0.74]].map(([x, y, z], i) => ({ id: `alp.pebble.${i}`, seen: 46, draw: (s) => rock(s, WORLD, [x!, y!, z!], 31 + i * 5, { net: [9, 6], faces: 6, root: 0.8, stuff: ALP.soil, base: [0.66, 0.61, 0.54] }) }))
/** Three wheels before the edge it is stony, all the way round the alp: so one sees from afar where it ends (the lead, 2027-01-01: high grass had hidden it). The nearer to it the more there lie; he rolls over them. */
const RIM = { each: 0.62, from: 0.7, to: 8.2, farthest: 335 } as const
export function rim(site: Site): void {
  for (let i = 0, a = 0; a < Math.PI * 2; i++) {
    const d = RIM.from + (RIM.to - RIM.from) * dice(i * 2.3 + 0.7) ** 1.35, c = Math.cos(a), n = Math.sin(a)
    let r = 250
    // Out along that way until the edge is so far off: its line is not round.
    for (let k = 0; k < 5; k++) r = Math.min(600, r + edge(c * r, n * r) - d)
    a += RIM.each / Math.max(120, r)
    if (r > RIM.farthest) continue
    const x = c * r, z = n * r
    // What lies on the cliff below the clouds nobody sees.
    if (site.land(x, z) < -9) continue
    const k = dice(i * 4.1) > 0.94 ? 0.5 + 0.34 * dice(i * 5.7) : 0.1 + 0.34 * dice(i * 5.1) ** 2
    if (Math.abs(edge(x, z) - d) > 0.8 || site.road(x, z) < k + 0.3 || brook(x, z).d < brook(x, z).wide + 1.5) continue
    site.put(PEBBLES[i % 3]!, x, z, { size: k, y: k * 0.12, yaw: dice(i * 7.3) * 6.28, tint: TINTS[i % 4]!, tilt: [0.3 * (dice(i + 3) - 0.5), 0.3 * (dice(i + 8) - 0.5)] })
  }
}
/** `laid`: from where to where something lies across the path; it comes up beside that and not through it. */
export function grit(site: Site, long: number, laid: readonly (readonly [from: number, to: number])[]): void {
  for (let i = 0; i < long * 1.15; i++) {
    const s = (i / 1.15) + dice(i * 1.3), side = dice(i * 2.9) > 0.5 ? 1 : -1, out = 4.75 - 2.6 * dice(i * 3.7) ** 1.7, middle = dice(i * 4.3) > 0.86, k = middle ? 0.05 + 0.07 * dice(i) : 0.06 + 0.24 * dice(i * 5.1) ** 3
    const h = on(site, s, middle ? (dice(i * 6.1) - 0.5) * 5 : side * out)
    if (site.road(h.at[0], h.at[2]) > 0.8 || laid.some(([from, to]) => h.s > from && h.s < to)) continue
    site.put(PEBBLES[i % 3]!, h.at[0], h.at[2], { size: k, y: k * 0.22, yaw: dice(i * 7.3) * 6.28, tint: TINTS[i % 4]! })
  }
}
