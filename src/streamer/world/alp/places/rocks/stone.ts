import { type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hash } from '../../../land/noise'
import type { Prop, Site } from '../../../types'
import { ALP } from '../../stuff'
import type { Ground } from './plan'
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
  draw: (s) => stone(s, it, fine, lit(it.r[1]), ALP.gneiss),
  between: { upto: Math.max(...it.r) * 30, draw: (s) => stone(s, it, Math.ceil(fine / 2), lit(it.r[1]), ALP.gneiss) },
  far: (s) => stone(s, it, 4, lit(it.r[1]), ALP.gneiss),
  solid: (s) => stone(s, it, 5, GNEISS, ALP.gneiss),
})
/** Eight of them, about a metre to each side, but for the last three, which are as large as they are. */
const SMALL: readonly Prop[] = [[1, 0.62, 0.8], [1.1, 0.5, 0.95], [0.8, 0.85, 0.75], [1.25, 0.45, 0.7]].map((r, i) => ({ ...boulder(`stone${i}`, { seed: 20 + i * 9, r: r as unknown as V3, rough: 0.8 }, 7, 150), ...(i < 4 && {}) }))
const LARGE: readonly Prop[] = ([[4.6, 3.6, 3.9], [6.2, 3.1, 4.4], [3.4, 5, 3.1], [5.4, 6.4, 4.8]] as const).map((r, i) => boulder(`boulder${i}`, { seed: 71 + i * 13, r }, 20, 900))

/** Which, where, which way, how large, and how deep it sits in the ground (a part of its height). */
type Lies = readonly [kind: number, x: number, z: number, yaw: number, size: number, sunk?: number]
const LYING: readonly Lies[] = [
  // Beside the path up, and at the brow.
  [0, 96.5, -292, 0.4, 1.1], [2, 91, -297.5, 2.1, 0.7], [1, 74, -277, 0.9, 0.9], [3, 121, -309.5, 2.6, 0.8, 0.35], [2, 127.5, -314.5, 0.3, 0.62],
  // Before the mouth of the ice, and over the spring.
  [1, 141.5, -297.5, 2.9, 1], [0, 149, -303, 1.2, 0.72], [2, 204, -311, 0.8, 0.8], [0, 211, -307.5, 2.4, 0.9], [1, 172, -309.5, 0.5, 0.55, 0.4],
  // Where it goes down to the wire.
  [3, 226, -326, 1.3, 1], [1, 236, -322, 0.2, 1.15], [0, 229.5, -300, 2.2, 0.9], [2, 247, -309, 1.7, 1.1], [1, 262, -283, 2.8, 0.95], [0, 239.5, -276, 0.7, 0.8], [2, 243.5, -262, 0.2, 0.7],
  // The great ones under the wall.
  [3, 112, -346, 0.5, 1.35, 0.4], [0, 100, -340, 1.8, 1.2], [1, 88, -330, 0.3, 1.3], [3, 222, -345, 2.5, 1.2, 0.4], [2, 78, -300, 1.1, 0.8],
]
export function* stones(site: Site, top: Ground): Generator<void> {
  for (const [kind, x, z, yaw, size, sunk = 0.28] of LYING) {
    const prop = LARGE[kind]!, high = [3.6, 3.1, 5, 6.4][kind]!
    site.put(prop, x, z, { yaw, size, y: high * size * (1 - 2 * sunk), tint: [1, 1, 1].map((_, i) => 0.92 + 0.16 * hash(Math.round(x), Math.round(z), 3) - 0.02 * i) as unknown as RGB })
  }
  // One lies in the path, just where one comes out of the snow: whoever has got too large is brought down to his size.
  site.draw((s) => stone(s, { seed: 911, r: [2.7, 0.62, 3.9], round: 18, rough: 0.4 }, 12, lit(0.6), ALP.gneiss, [125.4, site.land(125.4, -294.2) - 0.36, -294.2]), { solid: true, floor: 'stone', seen: 400 })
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
