import { dice } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { core, footOf, trunk } from '../wood/bark'
import type { Trunk } from '../wood/plan'
import { BRACKEN, GAP_AT, wallAt } from './wall'

// What looks through where the wall has fallen: the first trees of the forest that goes on up the mountain behind it. They are spruces as those of the wood are, with the same bark and the same crowns (alp/places/wood/), and the painter of the wood draws what grows on them.

/** Where they stand: along the wall from the gap, and so far behind it; how thick they are, how high. */
const STAND: readonly (readonly [along: number, behind: number, r: number, high: number])[] = [
  [-21, 15, 4.4, 174], [-9, 26, 3.6, 158], [7.5, 19, 2.9, 132], [16, 31, 4.4, 186], [27, 14, 3.6, 150], [-34, 27, 3.7, 166], [40, 26, 4.5, 180], [0, 42, 4.3, 190], [-18, 46, 2.9, 148], [54, 15, 2.8, 136], [66, 30, 3.7, 162], [-50, 16, 4.2, 176],
]
export const FOREST: readonly Trunk[] = STAND.map(([along, behind, r, high], i): Trunk => {
  const { x, z, yaw } = wallAt(GAP_AT + along)
  return { x: x - Math.sin(yaw) * behind, z: z - Math.cos(yaw) * behind, r, high, lean: [2 * dice(i * 7) - 1, 2 * dice(i * 7 + 1) - 1], roots: 5, broad: r / 5.3 }
}).filter((t) => Math.abs(t.z) <= 380)
export function* forest(site: Site): Generator<void, void, void> {
  for (const t of FOREST) {
    const y = footOf(t, site.land)
    site.draw((s) => trunk(s, t, y, 32), { floor: 'wood', seen: 900 })
    site.draw((s) => core(s, t, y), { solid: 'only', floor: 'wood' })
  }
  yield
  for (let i = 0; i < 16; i++) {
    const { x, z, yaw } = wallAt(GAP_AT + 34 * (dice(i * 3 + 1) - 0.5)), out = i % 4 ? -5 - 16 * dice(i * 5) : 6 + 5 * dice(i * 5), px = x + Math.sin(yaw) * out, pz = z + Math.cos(yaw) * out
    if (site.road(px, pz) > 2.6) site.put(BRACKEN, px, pz, { yaw: i, size: 0.65 + 0.5 * dice(i + 9), y: -0.2 })
  }
}
