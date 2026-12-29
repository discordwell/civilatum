import { cone as traffic } from '../../roll/props/road'
import { at, box, gold, ink, line, metal, piece, red, sides, type Frame, type Sink } from './paint'
import { race, type RacePose } from './race'

const cargo = piece(traffic)
const basket = piece((s, f) => {
  box(s, at(f, [0, 0.815, 0]), [1.26, 0.082, 0.784], metal)
  for (const k of sides) {
    const z = k * 0.774
    line(s, f, [-1.32, 0.304, z], [1.284, 0.304, z], 0.067, metal)
    line(s, f, [0.971, 0.304, z], [-1.19, 0.81, z], 0.071, metal)
    line(s, f, [-1.316, 0.304, z], [-1.452, 1.799, z], 0.078, metal)
    line(s, f, [-1.452, 1.799, z], [-1.854, 2.189, z], 0.09, ink)
    line(s, f, [-1.501, 1.799, z], [1.44, 1.799, z], 0.078, red)
    for (let i = -5; i <= 5; i++) line(s, f, [i * 0.244, 0.83, z], [i * 0.283, 1.81, z], 0.032, metal, 4)
    for (let i = -3; i <= 3; i++)
      line(s, f, [k * 1.22, 0.83, i * 0.2], [k * 1.415, 1.81, i * 0.2], 0.032, metal, 4)
    for (const h of [1.159, 1.467]) {
      const x = 1.218 + (h - 0.84) * 0.2
      line(s, f, [-x, h, z], [x, h, z], 0.033, metal, 4)
      line(s, f, [x * k, h, -0.78], [x * k, h, 0.78], 0.032, metal, 4)
    }
    box(s, at(f, [0, 1.401, z], 0, 0, 0.09), [0.395, 0.247, 0.052], red)
    box(s, at(f, [0.061, 1.401, z], 0, 0, 0.09), [0.229, 0.059, 0.057], gold)
    line(s, f, [k * 1.415, 1.799, -0.784], [k * 1.415, 1.799, 0.784], 0.069, red)
  }
  line(s, f, [-1.854, 2.189, -0.898], [-1.854, 2.189, 0.898], 0.126, red, 9)
})

export function trolleyDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 3, [1.209, 0.774, 0.285, 1.395], (s, g, { far, cones = 0, air = 0 }) => {
    for (let i = 0; i < Math.min(9, Math.round(cones)); i++) {
      const k = i % 2 ? -1 : 1, row = Math.floor(i / 2)
      const load = at(g, [k * (0.91 + 0.45 * air) - row * 0.29 * air, 0.93 + row * 0.27 +
        air * (2.82 + Math.sin(i * 4) + row * 0.36), ((row % 3) - 1) * 0.32 + air * Math.sin(i * 6)],
      i, k * (0.23 + air * (i + 0.51)), air * (row - 1.1))
      cargo(s, load, 0.61)
    }
    if (!far) return basket(s, g)
    box(s, at(g, [0, 0.847, 0]), [1.29, 0.164, 0.77], metal)
    box(s, at(g, [0, 1.734, 0]), [1.444, 0.092, 0.82], red)
    for (const k of sides) for (const a of sides)
      line(s, g, [a * 1.223, 0.28, k * 0.76], [a * 1.42, 1.74, k * 0.76], 0.08, metal, 3)
  })
}
