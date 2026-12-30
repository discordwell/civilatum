import { box, dice, FLOATS, hex } from '../../deadwatch/ending/mesh'
import { courseOf, gapAt } from '../course'
import { along, clamp } from '../math'
import { boxCar, cone } from '../props/road'
import { at } from '../toys'
import { PALE, STUFF } from '../types'
import { lip, lying, profile, slab, streak, type Part } from './draw'
import { fit, model, put, toy } from './fit'

let car: Float32Array, honk: Float32Array, orange: Float32Array

export const road: Part = {
  id: 'road',
  way(m, c, a, b, i) {
    const patch = a >= 95 && a < 97
    slab(m, c, a, b, -2.45, 2.45, 0, 0.55, 0x677493, 0x363a58)
    for (const k of [-1, 1]) {
      const z = k * 2.22
      const line = (from: number, to: number) => {
        if (to - from > 0.02) slab(m, c, from, to, z - 0.086, z + 0.086, 0.012, 0, 0xffdfa2)
      }
      // Worn: here and there a hole in it, and a chip out of one side.
      const u = dice(i * 3 + k), len = b - a
      if (u > 0.24) line(a, b)
      else {
        line(a, a + len * u * 2)
        line(a + len * (u * 2 + 0.2 + dice(i + 51) * 0.3), b)
      }
      if (u > 0.8) streak(m, c, a + len * (u - 0.8) * 3, z + 0.08 * Math.sign(dice(i + 8) - 0.5), len * 0.38, 0.045, 0x677493, 0.019)
      streak(m, c, a, k * (0.43 + dice(i) * 1.33), 0.43, 0.034, 0x4d5b76)
    }
    if (i % 3 && b - a > 0.02) slab(m, c, a, b - 0.02, -0.088, 0.088, 0.013, 0, 0xfff7df)
    if (patch) {
      slab(m, c, a, b, -0.52, 1.76, 0.022, 0.02, 0x444966)
      for (const k of [-1, 1]) streak(m, c, a, 0.6 + k * 1.14, 0.58, 0.14, 0x383852, 0.029)
    }
    if (gapAt(c, b + 0.01)) lip(m, c, b, 2.45)
  },
  things: {
    cone: { draw(m, _f, t, l, s) {
      const c = courseOf(s)
      const down = l.gone && l.hit < 0
      if (l.gone && !down) return
      orange ??= model(q => cone(q))
      if (!down) return toy(m, orange, at(lying(c, t.x + l.x, l.y, t.z + l.z), [0, 0, 0], 0, 0, -l.a), 0.89)
      // The seed's missing cones have rolled off the inner side and lie there on their sides, stripes to us: out of his way,
      // so as pale as the rest of the junk.
      const first = m.n
      const turn = dice(Math.round(t.x * 10)) - 0.5
      toy(m, orange, at(lying(c, t.x, 0.1, -2.98), [0.5, 0, 0], turn, 0, 1.5 + turn * 0.3), 0.89)
      for (let i = first + 9; i < m.n; i += FLOATS) m.data[i] += PALE
    } },
    car: { draw(m, _f, t, l, s) {
      const c = courseOf(s)
      const make = (hit: number) => {
        const shape = fit(c, t.x + 3, model(q => boxCar(q, undefined, hit * 0.3, hit, 0, 1)),
          (x, y, z) => [x, y * 0.6, t.z + z * 1.09])
        return model(q => {
          put(q, shape)
          profile(t, (a, b, h, end, i, closed) => {
            const k = hit * 0.024
            const paint = i === 2 || i === 4 ? 0x37608b : 0xf22737
            slab(q, c, a, b, t.z - t.wide, t.z + t.wide, h - k, 0.14, paint, 0xdd1a34, 1, end - k, closed)
            if (i > 1 && i < 5) for (const side of [-1, 1]) {
              const z = t.z + side * 1.62
              slab(q, c, a, b, z - 0.115, z + 0.115, h + 0.012 - k, 0.1, 0xff4851, 0xe61736, 1, end + 0.012 - k)
            }
          })
        })
      }
      const age = (s.tick - l.hit) / 60
      const hit = age > 0.7 ? 0 : Math.sin(Math.min(1, age * 6) * Math.PI / 2) * clamp(1.6 - age * 2.5)
      put(m, car ??= make(0), honk ??= make(1), hit)
    } },
    rail: { still: true, draw(m, _f, t, _l, s) {
      const c = courseOf(s)
      profile(t, (a, b, h, end, _i, closed) => {
        const z = t.z, w = t.wide
        slab(m, c, a, b, z - w, z + w, h, 0.21, 0xff3944, 0xae1635, 1, end, closed)
        slab(m, c, a, b, z - 0.15, z + 0.15, h - 0.2, 0.29, 0xbf1737, 0xae1635, STUFF.metal, end - 0.2, closed)
        slab(m, c, a, b, z + w - 0.1, z + w, h + 0.009, 0, 0xffb194, 0, STUFF.metal, end + 0.009)
      })
      for (let i = 2; i < t.long - 2; i += 3) {
        const h = along(t.tops!, i)
        const f = lying(c, t.x + i, 0, t.z)
        box(m, at(f, [0, h / 2 - 0.16, 0]), [0.11, h / 2, 0.18], hex(0x392c4a), STUFF.metal)
        box(m, at(f, [0, h - 0.39, 0]), [0.16, 0.12, 0.58], hex(0xffad1b), STUFF.metal)
      }
    } },
  },
}
