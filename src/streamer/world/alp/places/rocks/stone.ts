import { type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import type { LooseKind, Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import { hash, rise } from '../../../land/noise'
import { footing } from '../../foot'
import { pathOver, type Ground } from './plan'
import { lumps, stone, type Stone } from './skin'

// The stones: what has come down from the mountain in ten thousand years, and lies where it stopped.

const GNEISS: RGB = [0.5, 0.49, 0.47]
/** Damp and dark towards the ground, pale on top. */
const lit = (high: number) => (p: V3, n: V3): RGB => {
  const k = 0.8 + 0.2 * Math.min(1, Math.max(0, (p[1] + high * 0.6) / high)) + 0.08 * n[1] + 0.1 * lumps(p, 2.4, 4)
  return [GNEISS[0] * k, GNEISS[1] * k, GNEISS[2] * k * (1 - 0.05 * k)]
}
const boulder = (id: string, it: Stone, fine: number, seen?: number): Prop => ({
  id, floor: 'stone', ...(seen && { seen }), plain: Math.max(...it.r) * 9,
  draw: (s) => stone(s, it, fine, lit(it.r[1]), ALP.rock),
  between: { upto: Math.max(...it.r) * 30, draw: (s) => stone(s, it, Math.ceil(fine / 2), lit(it.r[1]), ALP.rock) },
  far: (s) => stone(s, it, 4, lit(it.r[1]), ALP.rock),
  solid: (s) => stone(s, it, 5, GNEISS, ALP.rock),
})
/** Eight of them, about a metre to each side, but for the last three, which are as large as they are. */
const SMALL: readonly Prop[] = [[1, 0.62, 0.8], [1.1, 0.5, 0.95], [0.8, 0.85, 0.75], [1.25, 0.45, 0.7]].map((r, i) => ({ ...boulder(`stone${i}`, { seed: 20 + i * 9, r: r as unknown as V3, rough: 0.8, root: 0.9 }, 7, 150), ...(i < 4 && {}) }))
const LARGE: readonly Prop[] = ([[4.6, 3.6, 3.9], [6.2, 3.1, 4.4], [3.4, 5, 3.1], [5.4, 6.4, 4.8]] as const).map((r, i) => boulder(`boulder${i}`, { seed: 71 + i * 13, r, root: 0.7 }, 20, 900))

/** A stone as round as these comes out smaller than it is asked for, by so much: as large as the ball it rolls as, or it hangs over the ground. */
const FULL = 1.26
/** Stones that nothing holds: whoever rolls into one has it click away over the others. They are round, or they would not have come so far. */
const ROLLING: readonly LooseKind[] = [0.34, 0.5, 0.66].map((r, i) => ({
  id: `cobble${i}`, shape: 'ball', half: [r, r, r], mass: 0.06 + 0.5 * r ** 3, bounce: 0.35, noise: 'stone', back: 90,
  draw: (s) => stone(s, { seed: 830 + i * 7, r: [r * FULL * 1.06, r * FULL * 0.97, r * FULL], round: 5, rough: 0.5 }, 7, lit(r), ALP.rock), far: (s) => stone(s, { seed: 830 + i * 7, r: [r * FULL, r * FULL, r * FULL], round: 5, rough: 0.3 }, 3, lit(r), ALP.rock),
}))
/** Where they have come to lie: beside the path, a few together, before the ice, at the foot of the cairn. */
const ROLLED: readonly (readonly [x: number, z: number, kind: number])[] = [
  [131.5, -302.6, 1], [132.6, -303.4, 0], [130.6, -303.5, 2], [143.6, -309.8, 0], [144.5, -310.6, 1], [207.5, -317.9, 1], [208.6, -317.3, 0], [209.4, -318.4, 2], [231.5, -311.7, 1], [232.4, -312.8, 0], [243.8, -292.5, 2], [243.2, -291.3, 0],
  [133.6, -277.5, 1], [132.8, -276.6, 0], [149.6, -271.3, 2], [150.2, -270.2, 0], [112.2, -283.9, 1],
]
/** Which, where, which way, how large, and how deep it sits in the ground (a part of its height). */
type Lies = readonly [kind: number, x: number, z: number, yaw: number, size: number, sunk?: number]
const LYING: readonly Lies[] = [
  // Beside the path up, and at the brow.
  [0, 96.5, -292, 0.4, 1.1], [2, 91, -297.5, 2.1, 0.7], [1, 74, -277, 0.9, 0.9], [3, 121, -309.5, 2.6, 0.8, 0.35],
  // (Right before the snow and not in its steep edge: cut off from below by that it had hung there, two directors, 2027-01-01.)
  [2, 127, -308.8, 0.3, 0.62, 0.32],
  // On these two the roof of ice rests, at its one end and at its other.
  [3, 145.8, -322.9, 0.5, 1.36, 0.43], [3, 202, -335.2, 2.2, 1.3, 0.43],
  // Before the mouth of the ice, and over the spring.
  [1, 141.5, -297.5, 2.9, 1], [0, 149, -303, 1.2, 0.72], [2, 204, -311, 0.8, 0.8], [0, 211, -307.5, 2.4, 0.9], [1, 172, -309.5, 0.5, 0.55, 0.4],
  // Where it goes down to the wire.
  [3, 226, -326, 1.3, 1], [1, 236, -322, 0.2, 1.15], [0, 229.5, -300, 2.2, 0.9], [2, 247, -309, 1.7, 1.1], [1, 221, -286, 2.8, 0.95], [0, 237.5, -277, 0.7, 0.8], [2, 239.8, -260, 0.2, 0.75],
  // The great ones under the wall.
  [3, 112, -346, 0.5, 1.35, 0.4], [0, 100, -340, 1.8, 1.2], [1, 88, -330, 0.3, 1.3], [3, 222, -345, 2.5, 1.2, 0.4], [2, 78, -300, 1.1, 0.8],
]
/** Half as wide as each of the large kinds is. */
const WIDE: readonly (readonly [number, number])[] = [[4.6, 3.9], [6.2, 4.4], [3.4, 3.1], [5.4, 4.8]]
/** A stone gets warm in the sun: round each of them the snow has sunk, 0 to 1. It is drawn so; what one stands on stays as it is. */
export function sunk(x: number, z: number): number {
  let most = 0
  for (const [kind, px, pz, yaw, size] of LYING) {
    const [dx, dz] = [x - px, z - pz]
    if (Math.abs(dx) > 11 || Math.abs(dz) > 11) continue
    const [c, n] = [Math.cos(yaw), Math.sin(yaw)], [rx, rz] = WIDE[kind]!, d = Math.hypot((dx * c - dz * n) / rx, (dx * n + dz * c) / rz), off = (d - size) * Math.min(rx, rz)
    most = Math.max(most, 1 - rise(-0.2, 1.5, off))
  }
  return most
}
export function* stones(site: Site, top: Ground): Generator<void> {
  for (const [kind, x, z, yaw, size, sunk = 0.28] of LYING) {
    const prop = LARGE[kind]!, high = [3.6, 3.1, 5, 6.4][kind]!
    site.put(prop, x, z, { yaw, size, y: high * size * (1 - 2 * sunk), tint: [1, 1, 1].map((_, i) => 0.92 + 0.16 * hash(Math.round(x), Math.round(z), 3) - 0.02 * i) as unknown as RGB })
  }
  // One lies in the path, just where one comes out of the snow: whoever has got too large is brought down to his size.
  site.draw((s) => stone(s, { seed: 911, r: [2.7, 0.62, 3.9], round: 18, rough: 0.4 }, 12, lit(0.6), ALP.rock, [125.4, site.land(125.4, -294.2) - 0.36, -294.2]), { solid: true, floor: 'stone', seen: 400 })
  // Each lies in the dent it has made, and when somebody has rolled it away that is still there. (Where there is snow on it, and not under that on the ground: of one there had been nothing but its dent.)
  const on = pathOver(site.land)
  for (const [i, [x, z, k]] of ROLLED.entries()) {
    const y = on(x, z), snow = y > site.land(x, z) + 0.15, r = ROLLING[k]!.half[0]
    // Nearly half of it is in there.
    site.loose(ROLLING[k]!, x, z, { yaw: x * 3, ...(snow && { y: y + 0.16 * r, abs: true }) })
    site.draw((s) => footing(s, snow ? on : site.land, [x, y + 0.03 * r, z], r * (snow ? 0.97 : 0.62), 40 + i, { snow, level: false, lip: 0.3 }), { seen: 70, flat: true })
  }
  yield
  // What has broken off lies below: at the foot of the large ones, along the snow, beside the path.
  const small = (x: number, z: number, size: number): void => {
    const k = Math.floor(hash(Math.round(x * 9), Math.round(z * 9), 5) * 4)
    if (site.road(x, z) < 0.5 || top(x, z) > site.land(x, z)) return
    site.put(SMALL[k]!, x, z, { yaw: x * 7.3, size, y: 0.2 * size, tilt: [0.2 * Math.sin(z), 0.2 * Math.cos(x * 3)], tint: [1, 1, 0.99].map((v) => v * (0.85 + 0.3 * hash(Math.round(x * 3), 7, 6))) as unknown as RGB })
  }
  for (const [kind, x, z, , size] of LYING) for (let i = 0; i < 6; i++) {
    const a = site.dice() * 6.283, r = [4.6, 6.2, 3.4, 5.4][kind]! * size * (0.95 + 0.7 * site.dice())
    small(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.25 + 0.95 * site.dice() ** 2)
  }
  yield
  for (let i = 0; i < 260; i++) {
    const [x, z] = [98 + 116 * site.dice(), -368 + 102 * site.dice()]
    // A little below the edge of the snow, where it has let go of them.
    if (top(x, z) > site.land(x, z) || ![[3, 0], [-3, 0], [0, 3], [0, -3]].some(([a, b]) => top(x + a!, z + b!) > site.land(x + a!, z + b!))) continue
    small(x, z, 0.12 + 0.6 * site.dice() ** 3)
  }
}
