import type { Water } from '../types'
import { clamp, hills, mix, rise } from './noise'

// The river, from under the Heap to the west coast, and the pond between the lot and the race track.

/** From the pool under the Heap's fall. Its water is level, a hand above the sea. */
const RIVER: readonly (readonly [number, number])[] = [[-78, 22], [-98, 29], [-122, 33], [-140, 42], [-158, 52], [-176, 62], [-206, 66], [-236, 54], [-262, 40], [-296, 36], [-318, 48], [-350, 58]]
const RIVER_Y = 0.35
/** Half as wide as its water is. */
const WIDE = 9
const POND = { x: 126, z: -16, r: 17, y: 5.2 }

/** How far a point is from the river's middle, how far down it (its piece and the part of that), and on which side: 1 the south. */
export function river(x: number, z: number): { d: number; u: number; side: number } {
  if (x > -30 || z < -20 || z > 130) return { d: Infinity, u: 0, side: 1 }
  let [d, u, side] = [Infinity, 0, 1]
  for (let i = 1; i < RIVER.length; i++) {
    const [ax, az, bx, bz] = [RIVER[i - 1][0], RIVER[i - 1][1], RIVER[i][0], RIVER[i][1]]
    const t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) * (bx - ax) + (bz - az) * (bz - az)))
    const far = Math.hypot(ax + (bx - ax) * t - x, az + (bz - az) * t - z)
    if (far < d) [d, u, side] = [far, i - 1 + t, Math.sign((x - ax) * (az - bz) + (z - az) * (bx - ax)) * -1]
  }
  return { d: d + hills(x / 11, z / 11, 7) * 1.2, u, side }
}
export const pond = (x: number, z: number): number => Math.hypot((x - POND.x) * 0.8, z - POND.z) + hills(x / 8, z / 8, 9) * 3

/** The land with the beds of both in it. */
export function wetted(x: number, z: number, y: number): number {
  const { d, side } = river(x, z)
  // The north bank is a wall. In the south one rolls out of the water.
  if (d < 44) y = mix(Math.min(y, -2.75), y, rise(4, WIDE + (side > 0 ? 17 : 6) + clamp(y - 4, 0, 6) * 2.4, d))
  const p = pond(x, z)
  return p < POND.r * 1.9 ? mix(POND.y - 2, y, rise(POND.r * 0.55, POND.r * 1.7, p)) : y
}
export const byPond = (x: number, z: number): boolean => pond(x, z) < POND.r + 2.5

export const WATERS: readonly Water[] = [{
  id: 'river', y: RIVER_Y, box: [-326, 0, -66, 92],
  inside: (x, z) => x > -324 && river(x, z).d < WIDE + 7,
  // Fastest in its middle; below the fall it still has some of it left.
  flow(x, z) {
    const { d, u } = river(x, z)
    const i = Math.floor(Math.min(u, RIVER.length - 1.01))
    const [a, b] = [RIVER[i], RIVER[i + 1]]
    const v = ((2.5 + 1.5 * (1 - rise(0, 2, u))) * (1 - 0.6 * rise(4, WIDE + 4, d))) / Math.hypot(b[0] - a[0], b[1] - a[1])
    return [(b[0] - a[0]) * v, (b[1] - a[1]) * v]
  },
}, { id: 'pond', y: POND.y, box: [92, -44, 162, 12], inside: (x, z) => pond(x, z) < POND.r * 1.45 }]
