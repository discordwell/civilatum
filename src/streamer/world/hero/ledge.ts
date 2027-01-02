import type { V3, Wheel, World } from '../types'

// The ride carries him as long as half of his tread is on something (ride/rest.ts), and that is how he gets up a narrow board. But one saw it: on the ramp to the cellar roof his axle was beside the board, one red edge lay on it, and under the
// rest of the cheese there was a step of air (an art director, 2027-01-01). So on the alp he is drawn that much further in; the ride knows nothing of it.

/** From his middle outwards he is looked for ground so many metres to either side; and what is farther below him than that is none. Then so much more of his tread lies on it. */
const LOOKS = [0.1, 0.2, 0.3, 0.4, 0.5] as const, BELOW = 0.35, LIES = 0.1

/** So many metres to his right his cheese has to go until the middle of it is over what it stands on. */
export function inward({ solid }: Pick<World, 'solid'>, r: Pick<Wheel, 'at' | 'yaw' | 'air'>): number {
  if (r.air) return 0
  const [x, y, z] = r.at, way: V3 = [Math.sin(r.yaw), 0, Math.cos(r.yaw)]
  const stands = (d: number): boolean => (solid.under(x + way[0] * d, y + 0.45, z + way[2] * d)?.y ?? -Infinity) > y - BELOW
  if (stands(0)) return 0
  for (const d of LOOKS) for (const side of [1, -1]) if (stands(side * d)) return side * (d + LIES)
  // In a hollow, on a wire, on somebody's back: there is none to either side, and he is where he is.
  return 0
}
