import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'

/**
 * Added to the stuff of a corner: it keeps its colour where the place is still a plan (surface.ts). For what is written there and for the goal: a newcomer rode past
 * a grey flag on a grey mountain, twice, and under a grey `not yet` (2026-12-29).
 */
export const KEPT = 50
/** Added to it: it is drawn also where the arrow has cut a hole into the world, for it falls through it (draw/cuts.ts). On what is the arrow's own already, which is never cut, it
 * means that this is a sign and not a thing: the line round a box, the scroll bar at the edge of the picture. It throws no shadow. */
export const UNCUT = 100
/** Added to the stuff of what somebody has written on in a dark pen: it never gets so dark that one could not read it, for it has a little light of its own (surface.ts). `write` adds it by itself (signs/hand.ts). */
export const BOARD = 200
/** The same for a board that keeps its colour: nothing that is made of triangles is both `KEPT` and `UNCUT`. */
export const KEPT_BOARD = 150
/** What is drawn here is a board, for whoever writes on it from somewhere else: `write` only finds what has been drawn right before it. */
export function boards(s: Sink, draw: () => void): void {
  const from = s.n
  draw()
  for (let i = from + FLOATS - 1; i < s.n; i += FLOATS) if (s.data[i]! >= 0 && s.data[i]! < KEPT && s.data[i] !== STUFF.flat && s.data[i] !== STUFF.glow) s.data[i] = s.data[i]! + BOARD
}
/** What it is made of, whatever has been added. */
export const plainly = (stuff: number): number => (stuff >= BOARD ? stuff - BOARD : stuff >= KEPT_BOARD ? stuff - KEPT_BOARD : stuff)
/** The stuff of whatever belongs to the storm that eats the world: nothing of it is eaten itself, and it hardly pales. A figure says so with both (toys.ts). */
export const clouded = (stuff: number): number => (stuff < -500 ? stuff + KEPT + UNCUT : stuff === STUFF.flat ? STUFF.cloudlit : STUFF.cloud)
export function uncut(s: Sink, draw: () => unknown): void {
  const from = s.n
  draw()
  for (let i = from + FLOATS - 1; i < s.n; i += FLOATS) s.data[i] = s.data[i]! + UNCUT
}
export function kept(s: Sink, draw: () => void): void {
  const from = s.n
  draw()
  for (let i = from + FLOATS - 1; i < s.n; i += FLOATS) {
    const stuff = s.data[i]!
    if (stuff < KEPT) s.data[i] = stuff + KEPT
    else if (stuff >= BOARD) s.data[i] = stuff - BOARD + KEPT_BOARD
  }
}
