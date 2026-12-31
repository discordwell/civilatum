import type { Leap, V3 } from '../../../types'
import { diceOf, hills } from '../../../land/noise'
import { LONG, middle, POOL } from '../../stream'

// Where the brook goes through the air: over the wall into its pool, and at the very end over the edge.

/** An edge from left to right as one looks up at it, so many points of it; a little ragged, for the stone it runs over is. */
const lip = (run: 0 | 1, wide: number, n: number, seed: number, more = 0): V3[] => {
  const m = middle(run, LONG[run] - 0.2), [x, z] = m.way
  return Array.from({ length: n }, (_, i) => {
    const u = (i / (n - 1)) * 2 - 1, out = u * wide
    return [m.x + z * out + x * (more + hills(i / 3, seed, 5) * 0.35), m.y + hills(i / 2.2, seed, 6) * 0.1 + 0.12 * u * u, m.z - x * out + z * (more + hills(i / 3, seed, 5) * 0.35)]
  })
}
export function leaps(): Leap[] {
  const dice = diceOf('the leaps'), [wx, wz] = middle(0, LONG[0] - 0.3).way, [ex, ez] = middle(1, LONG[1] - 0.3).way
  void dice
  const deep = POOL.lip - POOL.y
  return [
    // The fall: a body, a thinner cloth before it, and rags to both sides.
    { edge: lip(0, 3.1, 15, 1), v: [wx * 3.6, 0.3, wz * 3.6], falls: deep, torn: 0.18, sways: 0.35, thick: 1 },
    { edge: lip(0, 3.4, 15, 2, 0.1), v: [wx * 4.4, 0.5, wz * 4.4], falls: deep, torn: 0.62, sways: 0.7, thick: 0.75 },
    { edge: lip(0, 2.4, 11, 3, -0.1), v: [wx * 2.7, 0, wz * 2.7], falls: deep, torn: 0.5, sways: 0.25, thick: 0.8 },
    // The last one: it goes out into the wind, and nobody sees it come down.
    { edge: lip(1, 5.6, 19, 4), v: [ex * 4, 0.4, ez * 4], falls: 34, torn: 0.3, sways: 0.8, thick: 1 },
    { edge: lip(1, 5.9, 19, 5, 0.1), v: [ex * 5, 0.8, ez * 5], falls: 38, torn: 0.66, sways: 1.2, thick: 0.7 },
  ]
}
