import { atIn, box, dice, hex, mul, WORLD, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { at, block, blue, gold, green, lathe, red, sides, violet, white } from './kit'

export const paints = [red, gold, blue, green, violet]

export function brick(s: Sink, f = WORLD, colour = 0) {
  const c = paints[colour]
  block(s, at(f, [0, 0.49, 0]), [1.5, 0.49, 0.75], c, 0.075, STUFF.gloss)
  for (const x of [-0.75, 0.75])
    lathe(s, at(f, [x, 0.98, 0]), [[0, 0.435], [0.22, 0.435], [0.26, 0.39]], c, s.bevel ? 16 : 9, STUFF.gloss, 'top')
  box(s, at(f, [0, 0.025, 0]), [1.44, 0.025, 0.69], mul(c, 0.7), STUFF.gloss)
}

// 6.6 across the plate, a single row high. White chevrons face the approach.
export function brickBar(s: Sink, f = WORLD) {
  for (const z of [-2.2, 0, 2.2]) {
    const g = at(f, [0, 0, z])
    block(s, at(g, [0, 0.3, 0]), [0.55, 0.3, 1.09], red, 0.05, STUFF.gloss)
    for (const side of sides) {
      lathe(s, at(g, [0, 0.6, side * 0.55]), [[0, 0.32], [0.14, 0.32]], red, s.bevel ? 16 : 12, STUFF.gloss, 'top')
      box(s, at(g, [-0.552, 0.31, 0.18 * side], 0, side * 0.54), [0.008, 0.067, 0.245], white, STUFF.gloss)
    }
  }
}

// Trace the car in profile on the plate, with a second, broken pass and a stick of chalk left behind.
export function chalkCar(s: Sink, f = WORLD) {
  const path = [[-3, 0.72], [-3, -0.28], [-2.1, -0.32], [-1.66, -1.35], [0.86, -1.35],
    [1.71, -0.28], [2.96, -0.24], [3, 0.72]]
  const stroke = (p: number[], q: number[], w: number, i: number) => {
    const x = q[0] - p[0], z = q[1] - p[1], h = Math.hypot(x, z)
    const point = (u: number, d: number): V3 => atIn(f, [p[0] + u * x - d * z / h, 0.018, p[1] + u * z + d * x / h])
    s.quad(point(-0.04, -w), point(1.04, -w), point(1.04, w), point(-0.04, w), f.y, white, 3)
    s.quad(point(0, w * 1.4), point(0.9, w * 1.3), point(0.5, w * 1.85), point(dice(i) * 0.3, w * 1.7), f.y, white, 3)
  }
  for (const x of [1.8, -1.8]) {
    for (let i = 0; i <= 9; i++)
      path.push([x + 0.63 * Math.cos(i * Math.PI / 9), 0.72 + 0.63 * Math.sin(i * Math.PI / 9)])
  }
  path.forEach((p, i) => stroke(p, path[(i + 1) % path.length], 0.063 + dice(i) * 0.027, i))
  stroke([-2.1, -0.32], [1.71, -0.28], 0.045, 7)
  stroke([-0.5, -1.35], [-0.5, -0.32], 0.049, 8)
  box(s, at(f, [2.78, 0.06, 1.28], 0.42), [0.31, 0.06, 0.06], hex(0xfff9eb))
}
