import { cone as traffic } from '../../roll/props/road'
import { at, piece, type Frame, type Sink } from './paint'
import { cart } from './figures/rides'
import { race, type RacePose } from './race'

const cargo = piece(traffic)
export function trolleyDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 3, [1.209, 0.774, 0.285, 1.395], (s, g, { cones = 0, air = 0 }) => {
    for (let i = 0; i < Math.min(9, Math.round(cones)); i++) {
      const k = i % 2 ? -1 : 1, row = Math.floor(i / 2)
      const load = at(g, [k * (0.91 + 0.45 * air) - row * 0.29 * air, 0.93 + row * 0.27 +
        air * (2.82 + Math.sin(i * 4) + row * 0.36), ((row % 3) - 1) * 0.32 + air * Math.sin(i * 6)],
      i, k * (0.23 + air * (i + 0.51)), air * (row - 1.1))
      cargo(s, load, 0.61)
    }
    cart(s, g)
  })
}
