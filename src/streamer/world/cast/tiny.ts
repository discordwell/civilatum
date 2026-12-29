import { at, block, box, gold, halfPi, ink, lathe, metal, piece, puff, red, sides, white, type Frame,
  type Sink } from './paint'
import { race, type RacePose } from './race'

const formula = piece((s, f) => {
  block(s, at(f, [0, 0.367, 0]), [1.42, 0.097, 0.653], ink)
  puff(s, at(f, [-0.08, 0.581, 0]), [1.324, 0.444, 0.716], red, 14, 1)
  puff(s, at(f, [0.856, 0.558, 0], 0, 0, -0.193), [0.951, 0.289, 0.349], red, 12, 1)
  puff(s, at(f, [1.348, 0.71, 0], 0, 0, -0.289), [0.281, 0.044, 0.162], white, 10)
  block(s, at(f, [1.634, 0.23, 0]), [0.231, 0.074, 1.113], red)
  block(s, at(f, [-1.434, 1.111, 0], 0, 0, -0.173), [0.316, 0.079, 1], red)
  for (const k of sides) {
    block(s, at(f, [0, 0.497, k * 0.637]), [0.539, 0.225, 0.203], red, 0.118)
    box(s, at(f, [0.034, 0.467, k * 0.842]), [0.413, 0.065, 0.012], white)
    box(s, at(f, [-1.359, 0.818, k * 0.38], 0, 0, 0.186), [0.062, 0.291, 0.064], ink)
    box(s, at(f, [-1.434, 1.124, k * 1.014]), [0.318, 0.196, 0.053], gold)
    box(s, at(f, [1.634, 0.246, k * 1.101]), [0.236, 0.124, 0.037], gold)
    lathe(s, at(f, [-1.17, 0.51, 0.177 * k], 0, 0, halfPi), [[0, 0.124], [0.46, 0.124, ink]], metal, 8)
  }
})

export function tinyDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 5, [0.991, 0.87, 0.462, 0.744], (s, g, { far }) => {
    if (!far) return formula(s, g)
    puff(s, at(g, [0.084, 0.588, 0]), [1.654, 0.432, 0.729], red, 8, 1, 3)
    box(s, at(g, [-1.434, 1.111, 0]), [0.327, 0.086, 1], red)
    box(s, at(g, [1.634, 0.23, 0]), [0.231, 0.074, 1.113], red)
  })
}
