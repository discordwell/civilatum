import { hex, type Frame } from '../../../deadwatch/ending/mesh'
import { at, block, lathe } from '../../../roll/props/kit'
import { clamp } from '../../ride/tuning'
import type { Sink } from '../../types'
import { hop } from './hop'
import type { Kind } from './kind'

// A toy brick. Heavy: whoever comes his way flies aside, a wall of boxes is no wall, and slow he goes round to the right whether he wants to or not.

export const brick: Kind = {
  id: 'brick', says: 'kadunk', foot: 0.5, mid: 0.84,
  rim: [[-0.4, 1.1], [0.4, 1.1], [-0.33, 1.2], [0.33, 1.2]],
  rides(_g, _s, _w, r, c) {
    c.heavy = 0.35
    c.through = true
    c.fast = 1.15
    // It hangs down on one side of him as long as he has no speed to carry it round.
    c.tug = r.air ? 0 : 3.1 * clamp(1 - (Math.abs(r.v) - 1.5) / 5) * clamp(Math.abs(r.v) / 1.2)
  },
  round(_g, s, w, r) {
    if (r.air || Math.abs(r.v) < 2) return
    hop(w, s, r.at, 5, 3.2 * clamp(Math.abs(r.v) / 9))
  },
  draw: (sink, f) => toy(sink, f),
}

const green = hex(0x18a04a), dark = hex(0x118240)
export function toy(s: Sink, f: Frame, c = green): void {
  block(s, at(f, [0, 0.8, 0]), [0.4, 0.3, 0.64], c, 0.05, 1)
  for (const x of [-0.2, 0.2]) for (const z of [-0.42, 0, 0.42])
    lathe(s, at(f, [x, 1.09, z]), [[0, 0.14, c], [0.09, 0.14], [0.11, 0.115, dark]], c, 14, 1, 'top')
}
