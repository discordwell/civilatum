import { CONE } from '../../ride/things'
import type { LooseKind, Site } from '../../types'
import { trackAt } from './line'

/** One that lies stays there for a while: 90 s, and nobody looks. */
export const RALLY_CONE: LooseKind = { ...CONE, id: 'rally.cone', back: 90 }

/** Where cones stand along the road, on the island and in the first cup: [s, metres to the right]. Close outside the bends, far apart on the straights. */
export const ROWS: readonly (readonly [s: number, side: number])[] = [
  ...row(24, 62, 10, 8.2), ...row(24, 62, 10, -8.2), ...row(66, 82, 4, -8.8), ...row(110, 140, 6, 8.6),
  ...row(226, 262, 9, -8), ...row(226, 262, 9, 8), ...row(268, 306, 7, -7.6), ...row(312, 350, 7, -7.6),
  ...row(364, 398, 8, 7.4), ...row(372, 398, 8, -7.4), ...row(402, 444, 4, 6.6), ...row(478, 497, 6, -6.6), ...row(500, 528, 4, 6.6),
  ...row(533, 555, 4, -7.2), ...row(566, 598, 4, -8.6), ...row(610, 652, 4, -8.6), ...row(664, 700, 9, -8.2),
]
function row(s0: number, s1: number, step: number, side: number): [number, number][] {
  const n = Math.floor((s1 - s0) / step)
  return Array.from({ length: n + 1 }, (_, i) => [s0 + i * step, side])
}
export function buildCones(site: Site): void {
  for (const [s, side] of ROWS) {
    const [x, , z] = trackAt(s, side + (site.dice() - 0.5) * 0.5).at
    if (site.land(x, z) > 1.5) site.loose(RALLY_CONE, x, z, { yaw: site.dice() * 6 })
  }
}
