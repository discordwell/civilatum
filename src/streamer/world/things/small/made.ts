import { atIn, box, dirIn, Sink, stamp, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import type { Floor } from '../../types'
import { thing, type Thing } from '../kit'
import { fromFar } from './form'

/** Pixels a metre has from a metre away, in full HD through the usual eye; and with how few of them a thing may appear. Beyond so many metres everything is haze. */
const PIXELS = 1118, LEAST = 5, FARTHEST = 260
export interface Making { floor?: Floor; /** Plain shapes to bump into; what is lower than 0.35 m has none, one rolls over it. */ solid?: (s: Sink) => void }
/** A small thing: `draw` makes it in the axes of the map, x along it, resting on y = 0, once near by and once with a tenth of the triangles. */
export function small(id: string, size: V3, draw: (s: Sink, far: boolean) => void, { floor, solid }: Making = {}): Thing {
  const kept: [Sink?, Sink?] = []
  const part = (far: boolean): Sink => {
    const known = kept[+far]
    if (known) return known
    const s = new Sink()
    if (far) fromFar(() => draw(s, true))
    else draw(s, false)
    s.data = s.data.slice(0, s.n)
    return (kept[+far] = s)
  }
  // Small as they are, one looks at them closely; and one sees them coming. By their size alone (draw/still.ts) they would appear out of nothing when they are 22 pixels large, right before him.
  const [long, high, wide] = [Math.max(size[0], size[2]), size[1], Math.min(size[0], size[2])]
  const plain = 4.5 + Math.max(...size) * 6.5, seen = Math.min(FARTHEST, PIXELS / LEAST * Math.sqrt(long * (high + 0.1 * wide)))
  return { ...thing(`small.${id}`, size, (b) => stamp(b.s, part(false), b.f), (b) => stamp(b.s, part(true), b.f), { side: true, floor, solid: solid && ((b) => solid(b.s)) }), plain, seen }
}
/** The boxes of `solid`: middle, and half of each side. */
export const boxes = (...list: readonly (readonly [at: V3, half: V3, turned?: Frame])[]) => (s: Sink): void => {
  for (const [at, half, f = WORLD] of list) box(s, { ...f, o: atIn(f, at) }, half, [0.5, 0.5, 0.5])
}
/** `part` lying some other way, let down until it touches the ground. */
export function laid(s: Sink, part: Sink, f: Frame): void {
  let low = Infinity
  for (let i = 0; i < part.n; i += 10) low = Math.min(low, f.o[1] + dirIn(f, [part.data[i]!, part.data[i + 1]!, part.data[i + 2]!])[1])
  stamp(s, part, { ...f, o: [f.o[0], f.o[1] - low, f.o[2]] })
}
