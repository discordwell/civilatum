import { suitcase } from '../../roll/props/family'
import { at, block, box, gold, halfPi, ink, lathe, line, metal, oak, orange, piece, red, sides, teal, wheat, white,
  type Frame, type Sink } from './paint'
import { chassis, type CarPose } from './car'

const woodie = piece((s, f) => {
  block(s, at(f, [0, 0.98, 0]), [3.86, 0.57, 1.766], teal, 0.178, 1)
  block(s, at(f, [2.976, 1.531, 0]), [0.884, 0.289, 1.75], teal, 0.133, 1)
  for (const k of sides) {
    const z = 1.691 * k
    box(s, at(f, [3.83 * k, 0.722, 0]), [0.17, 0.148, 1.82], white)
    box(s, at(f, [0, 1.425, k * 1.717]), [3.704, 0.418, 0.081], teal)
    box(s, at(f, [0, 1.391, k * 1.798]), [3.704, 0.294, 0.027], oak)
    for (const y of [1.124, 1.656]) box(s, at(f, [0, y, k * 1.823]), [3.71, 0.041, 0.02], wheat)
    for (const x of [-1.544, 0.256]) box(s, at(f, [x, 1.542, k * 1.85]), [0.211, 0.047, 0.04], white)
    box(s, at(f, [-3.842, 1.163, k * 1.437]), [0.06, 0.242, 0.15], red)
    lathe(s, at(f, [3.81, 1.346, k * 1.33], 0, 0, -halfPi), [[0, 0.276], [0.09, 0.276, white]], gold, 12)
    line(s, f, [2.553, 1.731, z], [2.14, 2.46, z], 0.082, teal)
    box(s, at(f, [-3.648, 2.121, z]), [0.081, 0.621, 0.089], teal)
    for (const x of [-2.66, -0.798, 1.039]) {
      box(s, at(f, [x, 1.628, k * 0.843]), [0.858, 0.091, 0.766], orange)
      if (x < 0 || k < 0)
        box(s, at(f, [x - 0.745, 1.872, k * 0.843], 0, 0, 0.166), [0.142, 0.381, 0.659], red)
    }
  }
  box(s, at(f, [2.14, 2.46, 0]), [0.074, 0.075, 1.787], white)
  box(s, at(f, [3.843, 1.3, 0]), [0.026, 0.21, 0.84], ink)
  for (const y of [1.212, 1.392]) box(s, at(f, [3.892, y, 0]), [0.038, 0.031, 0.78], metal)
  box(s, at(f, [-3.802, 1.269, 0]), [0.084, 0.424, 1.711], teal)
  box(s, at(f, [-3.904, 1.187, 0]), [0.025, 0.192, 0.43], gold)
})
const bags = [0, 1, 2].map(i => piece((s, f) => suitcase(s, f, i)))
const spec = { x: 2.641, z: 1.768, r: 0.67, seat: [1.041, 2.461, 0.858] as const }

export function familyCar(s: Sink, f: Frame, p: CarPose & { bags?: number } = {}) {
  const { far, honk = 0, hit = 0, bags: n = 3 } = p
  const car = chassis(s, f, p, spec)
  const { body, trim, show } = car
  if (show(5)) {
    if (far) {
      box(s, at(body, [0, 1.018, 0]), [3.937, 0.653, 1.772], teal)
      for (const k of sides) box(s, at(body, [0, 1.291, k * 1.779]), [3.68, 0.244, 0.042], oak)
      box(s, at(body, [2.14, 2.46, 0]), [0.074, 0.075, 1.787], white)
    } else {
      woodie(s, body)
      for (const k of sides) {
        const mirror = at(body, [2.426, 1.809, k * 1.74], 0, k * (0.245 + honk * 0.891))
        line(s, mirror, [0, 0, 0], [0, 0.262, k * 0.195], 0.057, ink, 5)
        box(s, at(mirror, [0, 0.318, k * 0.256]), [0.107, 0.163, 0.211], white)
      }
    }
  }
  // All three on the short roof over the left half of the boot. Leave the right sightline clear.
  if (show(6)) {
    const roof = at(trim, [-2.825, 2.73, -0.779])
    box(s, roof, [0.982, 0.091, 1.034], white)
    for (const k of sides) box(s, at(roof, [k * 0.801, -0.591, -0.908]), [0.081, 0.61, 0.072], teal)
    for (let i = 0; i < n && i < 3; i++) {
      const g = at(roof, [i === 1 ? -0.36 : 0, [0.097, 0.097, 1.194][i] + i * hit * 0.461, i === 1 ? -0.476 : 0.382],
        i * -0.085, hit * i * 0.198, i === 2 ? hit * 0.311 : 0)
      if (far) box(s, at(g, [0, 0.548, 0]), [0.807, 0.54, 0.344], i === 1 ? teal : red)
      else bags[i](s, g)
    }
  }
  const passenger = (x: number, z: number) => at(body, [x, 1.719, z])
  return { ...car, mom: passenger(1.039, -0.86), kid: passenger(-0.74, 0.86),
    grandma: passenger(-0.82, -0.86), dog: passenger(-2.598, 0.998) }
}
