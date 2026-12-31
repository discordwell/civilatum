import { dice, hex } from '../../deadwatch/ending/mesh'
import { courseOf, gapAt, HEM } from '../course'
import { clamp } from '../math'
import { stand } from '../model'
import { lathe } from '../props/kit'
import { coveredWagon } from '../props/trail'
import { lip, lying, slab, streak, type Part } from './draw'
import { fit, model, put } from './fit'
import { ox, sees } from './folk'
import { STUFF } from '../../world/types'
import { river } from './river'

const boards = [0xeeb163, 0xe89c49, 0xdf9650, 0xf0bb74, 0xe5a352]
export const trail: Part = {
  id: 'trail',
  way(m, c, a, b, i) {
    const x = (a + b) / 2
    const l = -1.5 - dice(i) * 0.14, r = 1.5 + dice(i + 33) * 0.14
    const len = b - a
    slab(m, c, a, b - Math.min(0.046, len / 4), l, r, 0, 0.27, boards[i % 5], 0xa94c2a, STUFF.wood)
    for (const k of [-1, 1]) {
      slab(m, c, a, b, k - 0.14, k + 0.14, -0.25, 0.34, 0x83392b, undefined, STUFF.wood)
      lathe(m, lying(c, x, -0.04, k * 1.16), [[0, 0.083], [0.071, 0.073]], hex(0x522a39), 7, STUFF.metal, 'top')
      streak(m, c, a + len * 0.16, k * (0.48 + dice(i + k) * 0.39), len * 0.62, 0.022, 0xc9743a)
    }
    if (gapAt(c, b + 0.01)) lip(m, c, b, 1.5)
  },
  set: river,
  things: {
    canvas: { rests: (l, s) => s.tick - l.hit > 20, draw(m, _f, t, l, s) {
      const c = courseOf(s)
      const long = t.long - HEM
      const cloth = (sag: number) => fit(c, t.x + HEM + long / 2, model(q => coveredWagon(q, undefined, sag, 1)),
        (x, y, z) => [x * long / 8.78, y - 5.05 + t.tops![0][1], z])
      const age = (s.tick - l.hit) / 60
      const k = clamp(age * 3)
      const dip = Math.sin(k * Math.PI * 2) * (1 - k) * 0.76
      put(m, cart ??= cloth(0), dent ??= cloth(1), dip)
    } },
    ox: { draw(m, _f, t, _l, s) {
      const f = stand(courseOf(s), t.x + t.long / 2, -3.85, t.z, -0.19)
      ox(m, f, 0.5 + 0.5 * Math.sin(s.tick / 7), sees(s, 0))
    } },
  },
}
let cart: Float32Array, dent: Float32Array
