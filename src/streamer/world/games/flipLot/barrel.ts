import { FLOATS, Sink, sub, dot, type V3 } from '../../../deadwatch/ending/mesh'
import { squash } from '../../hero/frame'
import { himself } from '../../land/stage'
import { BARREL, barrelOf, cannon, type CannonState } from '../../places/flips/cannon'
import { frameOf } from '../../ride/cars'
import type { Car, Shot, State, World } from '../../types'

// While he is in the cannon. The painter shows him through whatever stands before him. A barrel is there to hide what is in it: so that part of him
// is drawn among the things, and only what looks out of its mouth is he, paper edge and all.

const all = new Sink(), small = new Sink()
/** Copies one triangle. */
const put = (to: Sink, from: Sink, i: number): void => {
  to.room(3)
  to.data.set(from.data.subarray(i, i + 3 * FLOATS), to.n)
  to.n += 3 * FLOATS
}
/** All of it past the lip, which stands before him on the side one looks from. */
const looksOut = (s: State): ((i: number) => boolean) => {
  const f = barrelOf(s.cast[cannon.id] as CannonState), d = small.data
  return (i) => [0, 1, 2].every((k) => {
    const at: V3 = [d[i + k * FLOATS]!, d[i + k * FLOATS + 1]!, d[i + k * FLOATS + 2]!]
    return dot(sub(at, f.o), f.x) > BARREL.long + (s.fall ? 0.2 : 0.5)
  })
}

/** Before he is drawn: what of him is inside. */
export function drawInside(sink: Sink, w: World, s: State, shot: Shot): void {
  if (s.held !== cannon.id) return
  all.clear()
  small.clear()
  himself(all, w, s, shot)
  for (let i = 0; i < all.n; i += 3 * FLOATS) put(small, all, i)
  // As the stage will do it to the rest of him.
  const c = s.ride as Car
  if (c.squash) squash(small, 0, frameOf(c), c.squash)
  const out = looksOut(s)
  for (let i = 0; i < small.n; i += 3 * FLOATS) if (!out(i)) put(sink, small, i)
}
/** He himself. */
export function drawHim(sink: Sink, w: World, s: State, shot: Shot): void {
  if (s.held !== cannon.id) return himself(sink, w, s, shot)
  const out = looksOut(s)
  for (let i = 0; i < small.n; i += 3 * FLOATS) if (out(i)) put(sink, all, i)
}
