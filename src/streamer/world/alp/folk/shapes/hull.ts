import { add, atIn, dirIn, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { AT, Heap, melt, NUMBERS, Shape, type Lump } from '../../../cast/craft/clay'

/** Somebody's lumps as plain triangles to stand on: a net \`cell\` metres wide, \`below\` his skin by so much, for a wheel sinks into hair. */
export function* hull(s: Sink, f: Frame, lumps: readonly Lump[], soft: number, cell: number, below: number): Generator<void, void, void> {
  const heap = new Heap()
  yield* melt(heap, new Shape(lumps, soft, () => 0), cell, { stuff: 0, paints: 0, wrap: (p) => p, marks: () => [9, 9, 9, 0] })
  s.room(heap.ix.length)
  const d = heap.data
  for (const i of heap.ix) {
    const o = i * NUMBERS, n: V3 = [d[o + AT.normal]!, d[o + AT.normal + 1]!, d[o + AT.normal + 2]!], p = atIn(f, add([d[o]!, d[o + 1]!, d[o + 2]!], n, -below)), w = dirIn(f, n)
    s.corner(p[0], p[1], p[2], w[0], w[1], w[2], [0.5, 0.4, 0.3], 0)
  }
}
