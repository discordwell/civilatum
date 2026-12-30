import { hex, type Frame } from '../../../deadwatch/ending/mesh'
import { at, block, lathe } from '../../../roll/props/kit'
import { clamp } from '../../ride/tuning'
import type { Sink, State, V3, World } from '../../types'
import { loosen } from '../../ride/loose'
import type { Kind } from './kind'

// A toy brick. Heavy: whoever comes his way flies aside, a wall of boxes is no wall, and slow he goes round to the right whether he wants to or not.

const HOPS = 5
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
    hop(w, s, r.at, clamp(Math.abs(r.v) / 9))
  },
  draw: (sink, f) => toy(sink, f),
}

/** Everything loose round there jumps. */
function hop(w: World, s: State, at: V3, hard: number): void {
  const about = new Map(s.loose.map((l) => [l.i, l]))
  w.loose.forEach((k, i) => {
    const l = about.get(i), p = l?.at ?? k.at
    const far = Math.hypot(p[0] - at[0], p[2] - at[2])
    if (l?.held || far > HOPS || far < 1.5 || Math.abs(p[1] - at[1]) > 2.5 || (l && l.quiet < 16)) return
    loosen(w, s, i, { at: p, q: l?.q ?? k.q, v: [0, 3.2 * hard * (1 - far / (HOPS * 1.3)), 0], w: [(i % 3) - 1, 0, (i % 2) - 0.5] })
  })
}

const green = hex(0x18a04a), dark = hex(0x118240)
export function toy(s: Sink, f: Frame, c = green): void {
  block(s, at(f, [0, 0.8, 0]), [0.4, 0.3, 0.64], c, 0.05, 1)
  for (const x of [-0.2, 0.2]) for (const z of [-0.42, 0, 0.42])
    lathe(s, at(f, [x, 1.09, z]), [[0, 0.14, c], [0.09, 0.14], [0.11, 0.115, dark]], c, 14, 1, 'top')
}
