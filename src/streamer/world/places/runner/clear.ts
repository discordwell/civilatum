import { whereOn } from '../ring/road'
import { HALF, POINTS } from './line'
import { AGAIN, IN, OUT } from './ways'

// What grows on the island was sown before this road was there (land/nature.ts), and it all hangs on one row of dice: had one tree less been planted here, all behind it would stand somewhere else.
// So nature asks how it was before, and only does not set what would stand on the road.

const LINES: readonly (readonly [line: readonly { x: number; z: number }[], half: number])[] = [[POINTS.filter((_, i) => i % 4 === 0), HALF], [IN, 3.3], [OUT, 3.2], [AGAIN, 2.5]]
/** Metres to the edge of the road or of one of its ways, below 0 on it. */
function off(x: number, z: number): number {
  let d = Infinity
  for (const [line, half] of LINES) for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!], [dx, dz] = [b.x - a.x, b.z - a.z]
    const u = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)))
    d = Math.min(d, Math.hypot(a.x + dx * u - x, a.z + dz * u - z) - half)
  }
  return d
}
const about = (x: number, z: number): boolean => x > -190 && x < -56 && z > 85 && z < 290
/** Nothing grows so near to it. */
export const mown = (x: number, z: number, by: number): boolean => about(x, z) && off(x, z) < by

type Heights = (x: number, z: number) => number
/** The island as it was: how far it was to a road, given how far it is; and how high the land lay, given how high the island's own is at a point. */
export const roadBefore = (now: Heights): Heights => (x, z) => {
  const d = now(x, z)
  // Mine is the nearest: the next one there is the ring.
  return about(x, z) && off(x, z) < d + 5 ? Math.min(24, Math.abs(whereOn(x, z).side) - 4) : d
}
export const landBefore = (now: Heights, island: Heights): Heights => (x, z) => {
  if (!(x > -188 && x < -60 && z > 150 && z < 286)) return now(x, z)
  // Between the points of the grid it is as flat as the land is.
  const [i, j] = [Math.floor(x / 2) * 2, Math.floor(z / 2) * 2], [u, v] = [(x - i) / 2, (z - j) / 2], [a, d] = [island(i, j), island(i + 2, j + 2)]
  if (u >= v) { const b = island(i + 2, j); return a + (b - a) * u + (d - b) * v }
  const c = island(i, j + 2)
  return a + (d - c) * u + (c - a) * v
}
