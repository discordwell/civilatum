import { dice, hex, stamp, type Sink } from '../../deadwatch/ending/mesh'
import { batteryLying } from '../../world/things/small/drawer'
import { place } from '../model'
import { Distant, lathe, partOf } from '../props/kit'
import { brickBar, chalkCar } from '../props/plate'
import { STUFF } from '../types'
import { lying, slab, type Part } from './draw'
import { fit, model, put } from './fit'
import { courseOf } from '../course'

/** Where on the crooked piece of it (course.ts, the soft one of its tilts) a battery lies on its outer edge. */
const WEIGHS = 5.3
const weights: Sink[] = []
const weight = (far: boolean): Sink => (weights[+far] ??= partOf((s) => (far ? batteryLying.far ?? batteryLying.draw : batteryLying.draw)(s)))

export const plate: Part = {
  id: 'plate',
  way(m, c, a, b, i) {
    const x = (a + b) / 2
    slab(m, c, a, b - (i % 4 === 3 ? 0.022 : 0), -3.3, 3.3, 0, 0.49,
      i % 8 < 4 ? 0x93a5ba : 0x9dadc0, 0x5e7591, STUFF.gloss)
    for (const k of [-1, 1]) {
      const edge = i % 4 < 2 ? 0x4f78ad : 0xf2f4ed
      slab(m, c, a, b - 0.014, k * 3.1 - 0.2, k * 3.1 + 0.2, 0.32, 0.36, edge, edge, STUFF.gloss)
    }
    // Why it hangs down there: that is heavy.
    if (a <= WEIGHS && b > WEIGHS) stamp(m, weight(m instanceof Distant), place(c, WEIGHS, 0.34, 3.02), 1.75)
    for (let j = -2; j <= 2; j++) {
      if (m instanceof Distant && i % 2) continue
      if (x > 7 && x < 14 && Math.abs(j) < 2 || Math.abs(x - 19) < 0.68) continue
      lathe(m, lying(c, x, -0.012, j * 1.14), [[0, 0.265], [0.058, 0.265]],
        hex(dice(i) > 0.4 ? 0x9fafc2 : 0x97a8bc), m instanceof Distant ? 8 : 14, STUFF.gloss, 'top')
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
