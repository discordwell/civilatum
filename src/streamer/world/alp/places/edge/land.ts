import { clamp, hills, rise } from '../../../land/noise'

// How the ground lies where the alp ends. The meadow goes down to it as to a gate, so that from the cellar door one sees over it: cloud, and nothing before that. To the west a piece of the rim has broken off, and the rail that ran along there runs over the gap.

/** The middle of the way down, where it is at z. */
const middle = (z: number): number => 4 + 5 * Math.sin((z - 120) / 26) * rise(120, 150, z) * rise(230, 190, z)
/** The gap: its middle, and how wide it is. */
export const GAP = { x: -52.5, z: 231.5, r: 13.5 } as const
/** The heap of turf and stones the cross stands on. */
export const KNOLL = { x: -72, z: 214, high: 2.8 } as const
/** Where one sits and looks, level. */
const FLAT = { x: -10, z: 213, y: 13.6 } as const

export function lie(x: number, z: number, y: number): number {
  const wide = rise(58, 15, Math.abs(x - middle(z)) + 4 * hills(x / 14, z / 14, 91))
  let out = y - (7.2 * rise(112, 200, z) + 2.4 * rise(178, 204, z)) * wide
  const flat = rise(24, 10, Math.hypot((x - FLAT.x) / 1.9, z - FLAT.z)) * (y > FLAT.y - 4 ? 1 : 0)
  out += (FLAT.y - out) * flat
  // Not a heap somebody has tipped out: steep to the gap, and to the north it runs out into the meadow.
  const [kx, kz] = [x - KNOLL.x, z - KNOLL.z], from = Math.hypot(kx / (kx < 0 ? 1.5 : 1), kz / (kz < 0 ? 1.7 : 1)) + 2 * hills(x / 7, z / 7, 93)
  out += KNOLL.high * rise(15, 3.5, from) * (1 + 0.1 * hills(x / 5, z / 5, 94))
  const gap = Math.hypot(x - GAP.x, (z - GAP.z) * 0.92) + 1.2 * hills(x / 4, z / 4, 92)
  return gap < GAP.r ? out - 64 * clamp((GAP.r - gap) / 6.5) ** 1.4 : out
}
