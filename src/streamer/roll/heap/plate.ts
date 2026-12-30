import { dice, hex } from '../../deadwatch/ending/mesh'
import { Distant, lathe } from '../props/kit'
import { brickBar, chalkCar } from '../props/plate'
import { STUFF } from '../types'
import { lying, slab, type Part } from './draw'
import { fit, model, put } from './fit'
import { courseOf } from '../course'

export const plate: Part = {
  id: 'plate',
  way(m, c, a, b, i) {
    const x = (a + b) / 2
    slab(m, c, a, b - (i % 4 === 3 ? 0.022 : 0), -3.3, 3.3, 0, 0.49,
      i % 8 < 4 ? 0xb5c4d2 : 0xc0ccd7, 0x728aa6, STUFF.gloss)
    for (const k of [-1, 1]) {
      const edge = i % 4 < 2 ? 0x7994b6 : 0xf2f4ed
      slab(m, c, a, b - 0.014, k * 3.1 - 0.2, k * 3.1 + 0.2, 0.32, 0.36, edge, undefined, STUFF.gloss)
    }
    for (let j = -2; j <= 2; j++) {
      if (m instanceof Distant && i % 2) continue
      if (x > 7 && x < 14 && Math.abs(j) < 2 || Math.abs(x - 19) < 0.68) continue
      lathe(m, lying(c, x, -0.012, j * 1.14), [[0, 0.265], [0.058, 0.265]],
        hex(dice(i) > 0.4 ? 0xd1dbe2 : 0xcbd7de), 8, STUFF.gloss, 'top')
    }
  },
  things: {
    chalk: { still: true, draw(m, _f, t, _l, s) {
      put(m, fit(courseOf(s), t.x + t.long / 2, model(chalkCar), (x, y, z) => [x * t.long / 6, y + 0.011, z]))
    } },
    bar: { still: true, draw(m, _f, t, _l, s) {
      // It ends at the kerbs. Under them it would show red in their joints.
      put(m, fit(courseOf(s), t.x + t.long / 2, model(brickBar),
        (x, y, z) => [x * t.long / 1.1, y * (t.tops![0][1] - 0.018) / 0.6 - Math.max(0, y - 0.6) * 0.14, z * 0.885]))
    } },
  },
}
