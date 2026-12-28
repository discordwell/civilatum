import { atIn, box, dice, hex } from '../../deadwatch/ending/mesh'
import { courseOf, floor, gapAt } from '../course'
import { ease } from '../math'
import { stand } from '../model'
import { duckBody, duckHead, paddle } from '../props/ramps'
import { at, pennant } from '../toys'
import { lip, lying, slab, streak, type Part } from './draw'
import { model, toy } from './fit'

const heads: Float32Array[][] = [[], []], bodies: Float32Array[] = [], signs: Float32Array[] = []
export const ramps: Part = {
  id: 'ramps',
  way(m, c, a, b, i) {
    slab(m, c, a, b, -1.9, 1.9, 0, 0.39, 0x297cdb, 0x194590)
    for (const k of [-1, 1]) {
      const z = k * 1.756
      slab(m, c, a, b, z - 0.15, z + 0.15, 0.024, 0.32, 0xff384c, 0xd81b3e)
      streak(m, c, a, k * (0.21 + dice(i) * 1.19), (b - a) * 0.87, 0.067, 0x71b7ed)
    }
    if (gapAt(c, b + 0.005) || floor(c, b) - floor(c, b + 0.02) > 0.5) {
      lip(m, c, b, 1.91)
      for (const x of [b - 2.52, b - 1.71, b - 0.9]) for (const k of [-1, 1]) {
        const f = lying(c, x, 0.04)
        const p = (x: number, z: number) => atIn(f, [x, 0, z * k])
        m.quad(p(-0.4, 1.09), p(0, 0), p(0.29, 0), p(-0.11, 1.09), f.y, hex(0xfff7db), 3)
      }
    }
  },
  things: {
    ducks: { draw(m, _f, t, _l, s, _look, distant = false) {
      const level = Number(distant)
      const x = t.x + t.long / 2
      const f = stand(courseOf(s), x, 0.56, t.z - 0.46, -0.28)
      box(m, at(f, [0, -0.19, 0]), [2.95, 0.19, 1], hex(0xffe3a3))
      const age = s.jury ? (s.tick - s.jury.tick) / 60 : 99
      for (let i = 0; i < 3; i++) {
        const up = ease((age - i * 0.044) / 0.17) * (1 - ease((age - 2) / 0.21))
        const look = Math.atan2(3.1 + s.z, s.x - x - (i - 1) * 1.87)
        const d = at(f, [(i - 1) * 1.87, 0, 0])
        toy(m, bodies[level] ??= model(duckBody, distant), d, 0.74)
        const head = at(d, [0.195, 0.94, 0.19], 0.28 - look, (i - 1) * 0.11, 0.085 + up * 0.14)
        toy(m, heads[level][i] ??= model(q => duckHead(q, undefined, i), distant), head, 0.74)
        if (s.jury && up) {
          const points = s.jury.marks[i]
          const sign = at(d, [-0.46, 0.48 + up * 0.13, 0.39], -0.21, -1.61 * (1 - up), 0.06)
          toy(m, signs[points] ??= model(q => paddle(q, undefined, points)), sign, 0.81)
        }
      }
    } },
    flag: { draw(m, f, _t, _l, s) { pennant(m, f, true, s.tick / 9) } },
  },
}
