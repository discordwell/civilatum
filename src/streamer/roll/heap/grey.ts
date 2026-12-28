import { box, hex, type Sink } from '../../deadwatch/ending/mesh'
import { width } from '../course'
import { at } from '../toys'
import type { Course } from '../types'
import { slab, type Part } from './draw'

/**
 * MOUSE GAME (1): a grey floor with a grid of a metre, and a green cube. The Heap above the beta's flag stands in the same
 * grey, not built yet.
 */
function floorOf(m: Sink, c: Course, a: number, b: number, i: number) {
  const w = width(c, (a + b) / 2)
  for (let j = 0; j < Math.round(w * 2); j++) {
    const l = -w + j
    slab(m, c, a, b, l, Math.min(w, l + 1), 0, 0.5, (i + j) % 2 ? 0xb2b6ba : 0xa4a8ad, 0x8b8f94)
  }
}

export const grey: Part = {
  id: 'grey',
  way: floorOf,
  flank() {},
  things: {
    cube: { still: true, draw(m, f) {
      box(m, at(f, [0, 1, 0]), [1, 1, 1], hex(0x38f45a))
    } },
  },
}
