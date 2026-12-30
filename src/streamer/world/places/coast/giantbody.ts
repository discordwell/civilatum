import { hex, tube, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, ink } from '../../../roll/props/kit'
import { write } from '../../signs'
import { STUFF, type Prop } from '../../types'

// What somebody has stuck onto the giant (cast/figures/giant.ts). In its own frame it faces +x and its foot is at the origin.

export const LEGS = 0.8
const PAPER = hex(0xf6e3ab)

/** LIGHTHOUSE, on tape round its leg, where one reads it from the pier. */
function tape(s: Sink): void {
  const [r, y] = [LEGS + 0.06, 5.1]
  tube(s, [-0.42, 0.42].map((h) => ({ o: [0, y + h, 0] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r, rz: r })), { c: PAPER, stuff: STUFF.paper, segs: 14, caps: false })
  // A strip of it stands off, so that the word fits.
  const g: Frame = { o: [r + 0.05, y, 0], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }
  block(s, g, [2.25, 0.44, 0.03], PAPER, 0.01, STUFF.paper)
  write(s, { ...g, o: [g.o[0] + 0.05, y, 0] }, 'LIGHTHOUSE', { high: 0.52, colour: ink, middle: true })
}
export const TAPE: Prop = { id: 'coast-giant', draw: tape, seen: 1200 }
/** The way over the lower half of its beak, from its tip to where he stands. */
export const TONGUE: readonly V3[] = [[5.75, -1.5, 0], [5.2, -0.75, 0], [4.4, -0.2, 0], [3.4, 0.08, 0], [2.7, 0.14, 0]]
