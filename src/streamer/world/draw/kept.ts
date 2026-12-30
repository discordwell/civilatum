import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'

/**
 * Added to the stuff of a corner: it keeps its colour where the place is still a plan (surface.ts). For what is written there and for the goal: a newcomer rode past
 * a grey flag on a grey mountain, twice, and under a grey `not yet` (2026-12-29).
 */
export const KEPT = 50
<<<<<<< HEAD
/** Added to it: it is drawn also where the arrow has cut a hole into the world, for it falls through it (draw/cuts.ts). On what is the arrow's own already, which is never cut, it
 * means that this is a sign and not a thing: the line round a box, the scroll bar at the edge of the picture. It throws no shadow. */
export const UNCUT = 100
=======
/** Added to it: it is drawn also where the arrow has cut a hole into the world, for it falls through it (draw/cuts.ts). */
const UNCUT = 100
/** The stuff of whatever belongs to the storm that eats the world: nothing of it is eaten itself, and it hardly pales. A figure says so with both (toys.ts). */
export const clouded = (stuff: number): number => (stuff < -500 ? stuff + KEPT + UNCUT : stuff === STUFF.flat ? STUFF.cloudlit : STUFF.cloud)
>>>>>>> boat/beat-odd~1
export function uncut(s: Sink, draw: () => unknown): void {
  const from = s.n
  draw()
  for (let i = from + FLOATS - 1; i < s.n; i += FLOATS) s.data[i] = s.data[i]! + UNCUT
}
export function kept(s: Sink, draw: () => void): void {
  const from = s.n
  draw()
  for (let i = from + FLOATS - 1; i < s.n; i += FLOATS) if (s.data[i]! < KEPT) s.data[i] = s.data[i]! + KEPT
}
