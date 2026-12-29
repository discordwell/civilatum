import type { State } from '../../types'
import { ROUNDS } from './map'
import type { Round } from './round'
import type { Rules } from './rules'

/** What this round is about; the first is told in deleting.ts and course.ts. */
export const roundOf = (r: Rules): Round | null => (r.kind === 'delete' ? null : ROUNDS[r.kind])

export const goalOf = (r: Rules): { have: number; need: number; unit: string } =>
  roundOf(r)?.goal?.(r) ?? { have: r.greens.filter((g) => g.faint).length, need: r.need, unit: r.need === 1 ? 'green thing' : 'green things' }

/** The green thing he is after: the nearest that still stands, and how far it is. */
export function nextGreen(r: Rules, s: State): { x: number; z: number; far: number } | null {
  let best: { x: number; z: number; far: number } | null = null
  for (const g of r.greens) {
    if (g.faint || s.tick < g.born) continue
    const [x, z] = [g.at[0] - s.ride.at[0], g.at[2] - s.ride.at[2]], far = Math.hypot(x, z)
    if (!best || far < best.far) best = { x, z, far }
  }
  return best
}
