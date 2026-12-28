import { box, hex } from '../../deadwatch/ending/mesh'
import { width } from '../course'
import { at } from '../toys'
import { slab, type Part } from './draw'

export const grey: Part = {
  id: 'grey',
  way(m, c, a, b) {
    const w = width(c, (a + b) / 2)
    slab(m, c, a, b, -w, w, 0, 0.5, 0xbac0c6, 0x808894)
    for (let j = -Math.floor(w); j <= w; j++)
      slab(m, c, a, b, Math.max(-w, j - 0.022), Math.min(w, j + 0.022), 0.007, 0, 0x919ba8)
    if (Number.isInteger(a)) slab(m, c, a, a + 0.04, -w, w, 0.01, 0, 0x919ba8)
  },
  things: {
    cube: { still: true, draw(m, f) {
      box(m, at(f, [0, 1, 0]), [1, 1, 1], hex(0x38f45a))
    } },
  },
}
