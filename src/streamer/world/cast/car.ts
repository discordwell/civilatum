import { at, atIn, block, blue, box, gold, halfPi, ink, lathe, line, metal, piece, red, sides, teal,
  tyreBlack, white, type Frame, type RGB, type Sink, type V3, type View } from './paint'
import type { Car } from '../types'

export interface CarPose extends View {
  turn?: number
  turnFL?: number
  turnFR?: number
  turnBL?: number
  turnBR?: number
  fl?: number
  fr?: number
  bl?: number
  br?: number
  steer?: number
  pitch?: number
  roll?: number
  honk?: number
  hit?: number
  part?: number
  burst?: number
}

export function carPose(car: Car): CarPose {
  const [a, b, c, d] = car.wheels
  return { pitch: car.pitch, roll: car.roll, steer: car.steer,
    fl: a.press, fr: b.press, bl: c.press, br: d.press, turnFL: a.turn, turnFR: b.turn, turnBL: c.turn, turnBR: d.turn }
}

interface Spec {
  x: number
  z: number
  r: number
  seat: V3
  tire?: (s: Sink, f: Frame) => void
  peel?: number
  spring?: (s: Sink, a: V3, b: V3) => void
  steering?: 'plate' | 'reins' | 'empty'
}
export function rubber(r: number, depth: number, paint: RGB) {
  return piece((s, f) => {
    const hub = at(f, [0, 0, 0], 0, halfPi)
    lathe(s, hub, [[-depth, r * 0.91], [-depth * 0.75, r], [depth * 0.72, r],
      [depth, r * 0.9, white], [depth, r * 0.669], [depth + 0.024, r * 0.588, paint]], tyreBlack, 14)
    lathe(s, hub, [[depth, r * 0.315], [depth + 0.084, r * 0.247, white]], metal, 8, 1, 'top')
    for (const k of sides) box(s, at(f, [k * r * 0.449, 0, depth + 0.027]),
      [0.078, 0.057, 0.012], k > 0 ? ink : gold)
  })
}
const normal = rubber(0.67, 0.31, metal)
const booster = piece((s, f) => {
  block(s, at(f, [0, -0.619, 0]), [0.552, 0.148, 0.614], red, 0.104)
  block(s, at(f, [-0.484, -0.281, 0], 0, 0, 0.126), [0.138, 0.46, 0.605], red, 0.11)
})
const books = [teal, blue, gold].map((cover, i) => piece((s, f) => {
  const book = at(f, [0.06, -0.079 - 0.156 * i, 0], i === 1 ? 0.17 : -0.07)
  box(s, book, [0.368, 0.078, 0.455], cover)
  box(s, at(book, [0.017, 0, 0]), [0.364, 0.041, 0.46], white)
  box(s, at(book, [-0.342, 0, 0]), [0.045, 0.071, 0.469], cover)
}))
const rim = piece((s, f) => {
  lathe(s, at(f, [0, 0, 0], 0, 0, -halfPi),
    [[-0.05, 0.353], [0.05, 0.353], [0.05, 0.262], [-0.05, 0.262]], ink, 16, 0, 'loop')
  box(s, f, [0.034, 0.044, 0.323], metal)
  box(s, at(f, [0, -0.167, 0]), [0.034, 0.156, 0.045], metal)
  lathe(s, at(f, [0, 0, 0], 0, 0, halfPi), [[-0.062, 0.116], [0.092, 0.091, red]], ink, 10)
})
const plate = piece((s, f) => {
  lathe(s, at(f, [0, 0, 0], 0, 0, halfPi),
    [[-0.05, 0.255], [0.029, 0.376], [0.062, 0.371], [-0.018, 0.241]], white, 19)
  lathe(s, at(f, [0, 0, 0], 0, 0, halfPi), [[-0.031, 0.082], [0.048, 0.074]], red, 8)
  box(s, at(f, [-0.059, 0.309, 0]), [0.016, 0.056, 0.049], blue)
})

// Fender, bonnet and passengers all follow body. The wheel transforms stay in ground space.
export function chassis(s: Sink, f: Frame, p: CarPose, spec: Spec,
  keep: (i: number) => boolean = () => true) {
  const { fl = 0, fr = 0, bl = 0, br = 0, turn = 0, steer = 0, roll = 0, pitch = 0,
    burst = 0, far, part = 0 } = p
  const { x, z, r, steering, peel = 0 } = spec
  const travel = spec.spring ? 0.62 : 0.324
  const mean = (fl + fr + bl + br) / 4
  const pivot = at(f, [0, r - mean * travel, 0], 0,
    roll + travel * (fr + br - fl - bl) / (4 * z), pitch + travel * (bl + br - fl - fr) / (4 * x))
  const body = at(pivot, [0, -r, 0])
  const trim = at(body, [-1.45 * burst, 2.79 * burst, -1.18 * burst], burst, -0.44 * burst)
  const seat = at(body, [spec.seat[0], spec.seat[1] + burst * 3.86, spec.seat[2] + burst * 2.11],
    -burst, burst * 0.59)
  const column = at(seat, [0.613, 0.391, 0], 0, 0, -0.486)
  const wheel = steering === 'reins' ? column : at(column, [0, 0, 0], 0, -steer * 2)
  const show = (n: number) => !part || part === n
  for (let i = 0; i < 4; i++) {
    if (!show(i + 1) || !keep(8 + i)) continue
    const k = i % 2 ? 1 : -1, a = i < 2 ? 1 : -1
    const spin = [p.turnFL, p.turnFR, p.turnBL, p.turnBR][i] ?? turn
    const dy = ([fl, fr, bl, br][i] - mean) * travel * 0.53
    const edge = Math.sin(Math.PI * peel)
    const axle = at(f, [a * (x + burst * 1.94) + peel * peel * (3.6 - i * 0.393),
      r + dy + burst * (1.6 + k) + edge * 0.219, k * (z + burst * 2.26 + peel * (2.39 - i * 0.152))],
      (i < 2 ? steer : 0) + a * burst - k * edge * 0.304, k * (burst * 0.98 + edge * 0.951), -spin - peel * 4)
    const tire = at(axle, [0, 0, 0], k < 0 ? Math.PI : 0)
    if (far) lathe(s, at(tire, [0, 0, 0], 0, halfPi),
      [[-0.274, r], [0.261, r], [0.291, r * 0.54, white]], tyreBlack, 7)
    else {
      const draw = spec.tire ?? normal
      draw(s, tire)
      if (spec.spring && burst < 0.01) spec.spring(s, atIn(f, [a * (x - 0.672), r + dy - 0.33, k * (z - 0.475)]),
        atIn(body, [a * (x - 1.144), 2.155, k * (z - 0.617)]))
    }
  }
  if (show(7) && steering !== 'empty') {
    if (keep(12)) {
      if (far) box(s, at(seat, [0, -0.612, 0]), [0.536, 0.152, 0.594], red)
      else booster(s, seat)
    }
    for (let i = 0; i < 3; i++) if (keep(15 - i)) {
      if (far) box(s, at(seat, [0, -0.079 - i * 0.156, 0]), [0.38, 0.078, 0.461], [teal, blue, gold][i])
      else books[i](s, seat)
    }
    if (steering !== 'reins' && keep(16)) {
      if (far) box(s, wheel, [0.079, 0.29, 0.316], ink)
      else {
        line(s, seat, [0.624, 0.38, 0], [1.083, -0.66, 0], 0.081, ink)
        if (steering === 'plate') plate(s, wheel)
        else rim(s, wheel)
      }
    }
  }
  return { body, trim, seat, wheel, show }
}
