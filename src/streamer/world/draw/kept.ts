import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'

/**
 * Added to the stuff of a corner: it keeps its colour where the place is still a plan (surface.ts). For what is written there and for the goal: a newcomer rode past
 * a grey flag on a grey mountain, twice, and under a grey `not yet` (2026-12-29).
 */
export const KEPT = 50
export function kept(s: Sink, draw: () => void): void {
  const from = s.n
  draw()
  for (let i = from + FLOATS - 1; i < s.n; i += FLOATS) if (s.data[i]! < KEPT) s.data[i] = s.data[i]! + KEPT
}
