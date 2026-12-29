import { suitcase } from '../../roll/props/family'
import { at, block, box, gold, halfPi, ink, lathe, line, metal, oak, orange, piece, red, sides, teal, wheat, white,
  type Frame, type Sink } from './paint'
import { chassis, type CarPose } from './car'

export interface FamilyCarPose extends CarPose {
  closed?: number
  bags?: number
  hatch?: number
  open?: number
  door?: number
  off?: number
  tape?: number
  gone?: number
  piece?: number
}

const bags = [0, 1, 2].map(i => piece((s, f) => suitcase(s, f, i)))
const spec = { x: 2.641, z: 1.768, r: 0.67, seat: [1.041, 2.461, 0.858] as const }
// Closed, its last row of seats is folded away: there is the boot.
const shell = (rows: readonly number[]) => piece((s, f) => {
  block(s, at(f, [0, 0.886, 0]), [3.86, 0.476, 1.766], teal, 0.178, 1)
  block(s, at(f, [2.976, 1.531, 0]), [0.884, 0.289, 1.75], teal, 0.133, 1)
  for (const k of sides) {
    box(s, at(f, [3.83 * k, 0.722, 0]), [0.17, 0.148, 1.82], white)
    box(s, at(f, [-3.842, 1.163, k * 1.53]), [0.06, 0.242, 0.114], red)
    lathe(s, at(f, [3.81, 1.346, k * 1.33], 0, 0, -halfPi), [[0, 0.276], [0.09, 0.276, white]], gold, 12)
    for (const x of rows) {
      box(s, at(f, [x, 1.532, k * 0.843]), [0.858, 0.188, 0.766], orange)
      if (x < 0 || k < 0)
        box(s, at(f, [x - 0.745, 1.872, k * 0.843], 0, 0, 0.166), [0.142, 0.381, 0.659], red)
    }
  }
  box(s, at(f, [3.843, 1.3, 0]), [0.026, 0.21, 0.84], ink)
  for (const y of [1.212, 1.392]) box(s, at(f, [3.892, y, 0]), [0.038, 0.031, 0.78], metal)
  if (rows.length < 3) {
    box(s, at(f, [-2.75, 1.58, 0]), [1.02, 0.05, 1.68], ink)
    box(s, at(f, [-1.78, 1.98, 0]), [0.05, 0.44, 1.62], ink)
  }
})
const frame = shell([-2.66, -0.798, 1.039]), estate = shell([-0.798, 1.039])
const rack = piece((s, f) => {
  block(s, f, [3.019, 0.113, 1.862], white, 0.098)
  for (const k of sides) {
    line(s, f, [3.374, -2.26, k * 1.707], [2.797, 0, k * 1.707], 0.098, teal)
    box(s, at(f, [-2.91, -1.144, k * 1.72]), [0.092, 1.173, 0.088], teal)
    for (const x of [-2.3, 1.745])
      box(s, at(f, [x, 0.241, k * 1.61]), [0.109, 0.132, 0.083], ink)
    box(s, at(f, [-0.267, 0.387, k * 1.614]), [2.366, 0.059, 0.069], metal)
    box(s, at(f, [-0.267 + k * 1.994, 0.359, 0]), [0.083, 0.061, 1.594], ink)
  }
  for (const x of [-1.087, 0, 0.78]) box(s, at(f, [x, 0.359, 0]), [0.118, 0.061, 1.614], metal)
  for (const x of [-1.087, 0.78]) box(s, at(f, [x, -1.134, -1.713]), [0.062, 1.13, 0.07], teal)
  box(s, at(f, [2.878, -0.088, 0]), [0.099, 0.087, 1.742], teal)
})

function panel(s: Sink, g: Frame, k: number, r: number, tape: number, far?: number) {
  box(s, g, [r, 0.456, 0.081], teal)
  box(s, at(g, [0, -0.034, 0.081 * k]), [r - 0.025, 0.294, 0.027], oak)
  if (far) return
  for (const y of [-0.301, 0.231]) box(s, at(g, [0, y, 0.106 * k]), [r - 0.024, 0.041, 0.02], wheat)
  if (r > 0.9) box(s, at(g, [-0.632, 0.117, k * 0.133]), [0.211, 0.047, 0.04], white)
  if (tape) for (const a of sides) {
    const strip = at(g, [0, 0, k * (0.146 + a * 0.01)], 0, 0, a * 0.407)
    box(s, strip, [1.165 * tape, 0.103, 0.009], metal)
    box(s, at(strip, [0, 0.063, k * 0.011]), [1.16 * tape, 0.011, 0.004], white)
  }
}

export function familyCar(s: Sink, f: Frame, p: FamilyCarPose = {}) {
  const { far, honk = 0, hit = 0, bags: n = 3, closed, hatch = 0, door = 0,
    off = 0, open = 0, tape = 0, gone = 0, piece = 0 } = p
  // Each click of the pointer has exactly one group. Wheels and driver furniture are shared by all cars.
  const keep = (i: number) => piece ? piece === i : i > gone
  const car = chassis(s, f, p, spec, keep)
  const { body, trim, show } = car
  const roof = closed ? at(trim, [-0.771, 4.096, 0]) : at(trim, [-2.825, 2.73, -0.779])
  const lid = at(trim, [-3.815, closed ? 3.989 : 2.677, 0], 0, 0, -1.816 * hatch)
  const doors: Frame[] = []
  if (show(5) && keep(7)) {
    if (far) box(s, at(body, [0, 1.018, 0]), [3.937, 0.653, 1.772], teal)
    else (closed ? estate : frame)(s, body)
    for (const k of sides) {
      panel(s, at(body, [-2.844, 1.425, k * 1.717]), k, 0.871, 0, far)
      panel(s, at(body, [2.98, 1.425, k * 1.717]), k, 0.733, 0, far)
      if (!far) {
        const mirror = at(body, [2.426, 1.809, k * 1.74], 0, k * (0.245 + honk * 0.891))
        line(s, mirror, [0, 0, 0], [0, 0.262, k * 0.195], 0.057, ink, 5)
        box(s, at(mirror, [0, 0.318, k * 0.256]), [0.107, 0.163, 0.211], white)
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const k = i % 2 ? 1 : -1, active = !door || i + 1 === door
    const drop = active ? off : 0
    const pivot = at(body, [(i < 2 ? 2.24 : 0.134) - drop * 0.76, 1.425 - drop * 1.17,
      k * (1.717 + drop * 1.72)], active ? k * open * 1.237 : 0, k * drop * 1.46)
    const g = at(pivot, [-1.053, 0, 0])
    doors.push(g)
    if (show(5) && keep(3 + i)) panel(s, g, k, 1.038, active ? tape : 0, far)
  }
  if (show(6) && keep(2)) {
    if (closed) {
      if (far) box(s, roof, [3.019, 0.113, 1.862], white)
      else rack(s, roof)
      for (const k of sides) box(s, at(lid, [0, -1.173, 1.732 * k]), [0.079, 1.203, 0.072], teal)
      box(s, lid, [0.086, 0.088, 1.807], teal)
      box(s, at(lid, [0, -2.441, 0]), [0.086, 0.154, 1.801], teal)
      box(s, at(lid, [-0.081, -2.437, 0]), [0.054, 0.092, 0.299], white)
    } else {
      box(s, roof, [0.982, 0.091, 1.034], white)
      for (const k of sides) {
        box(s, at(roof, [k * 0.801, -0.591, -0.908]), [0.081, 0.61, 0.072], teal)
        line(s, trim, [2.553, 1.731, 1.691 * k], [2.14, 2.46, 1.691 * k], 0.082, teal)
        box(s, at(trim, [-3.648, 2.121, 1.691 * k]), [0.081, 0.621, 0.089], teal)
      }
      box(s, at(trim, [2.14, 2.46, 0]), [0.074, 0.075, 1.787], white)
      box(s, at(lid, [0, -1.408, 0]), [0.084, 0.424, 1.711], teal)
    }
  }
  const load = closed ? at(roof, [0, 0.42, 0]) : at(roof, [0, 0.091, 0])
  if (show(6) && keep(1)) {
    for (let i = 0; i < n && i < 3; i++) {
      const g = at(load, [i === 1 ? -0.36 : 0, (i === 2 ? 1.103 : 0.006) + i * hit * 0.461,
        i === 1 ? -0.476 : 0.382], i * -0.085, hit * i * 0.198, i === 2 ? hit * 0.311 : 0)
      if (far) box(s, at(g, [0, 0.548, 0]), [0.807, 0.54, 0.344], i === 1 ? teal : red)
      else bags[i](s, g)
    }
  }
  const passenger = (x: number, z: number) => at(body, [x, 1.719, z])
  return { ...car, roof: load, boot: at(body, [-3.61, 1.711, 0]), hatch: lid, doors,
    mom: passenger(1.039, -0.86), kid: passenger(-0.74, 0.86),
    grandma: passenger(-0.82, -0.86), dog: passenger(-2.598, 0.998) }
}
