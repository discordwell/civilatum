import { along, atIn, box, hex, tube, WORLD, type Sink } from '../../deadwatch/ending/mesh'
import { at, block, gold, ink, lathe, line, oak, orange, pink, puff, red, sides, tau, white } from './kit'
import { plank } from './trail'

// Injection moulding seam and two wire legs included. One copy can go on every cone.
export function flamingo(s: Sink, f = WORLD, size = 1) {
  const candy = hex(0xff2980), k = size
  const pt = (x: number, y: number, z = 0) => atIn(f, [x * k, y * k, z * k])
  for (const side of sides)
    tube(s, along([pt(0.17 * side - 0.18, 0, 0.09 * side), pt(-0.19 + 0.11 * side, 1.05, 0.09 * side)],
      () => 0.044 * k, f.z), { c: ink, segs: 4, caps: false })
  puff(s, { ...f, o: pt(-0.21, 1.204) }, [0.93 * k, 0.476 * k, 0.491 * k], candy, 8, 1, 3)
  const neck = [pt(0.26, 1.1), pt(0.719, 1.48), pt(0.423, 2.027), pt(0.443, 2.342), pt(0.75, 2.5)]
  tube(s, along(neck, u => (0.21 - u * 0.097) * k, f.z), { c: candy, segs: 5, caps: false })
  puff(s, { ...f, o: pt(0.86, 2.49) }, [0.378 * k, 0.353 * k, 0.33 * k], pink, 6, 1, 3)
  const beak = along([pt(1.03, 2.44), pt(1.388, 2.36), pt(1.43, 2.023)], u => (0.193 - u * u * 0.18) * k, f.z)
  beak[1].c = ink
  tube(s, beak, { c: orange, segs: 4, caps: false })
  for (const side of sides) {
    const eye = at(f, [0.952 * k, 2.54 * k, 0.21 * side * k], 0, side * tau / 4)
    lathe(s, eye, [[0, 0.073 * k], [0.088 * k, 0.073 * k]], ink, 4, 0, 'top')
  }
}

export function helmetFlamingo(s: Sink, f = WORLD) {
  flamingo(s, f, 0.386)
}

// Both signs expose a local centre for HTML. The visible rectangle is 2.76 by 1.48.
export const missingText = [0, 1.975, 0.152] as const
export const jumpText = [0, 2.215, -1.048] as const

export function missingMouse(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.966, -0.056]), [0.114, 0.966, 0.089], oak)
  block(s, at(f, [0, 1.975, 0]), [1.61, 0.966, 0.117], red)
  box(s, at(f, [0, 1.975, 0.128]), [1.516, 0.856, 0.02], white, 3)
  for (const i of sides) for (const j of sides)
    lathe(s, at(f, [1.415 * i, 1.975 + 0.757 * j, 0.15], 0, tau / 4), [[0, 0.062], [0.024, 0.062]], ink, 8)
}

export function jumpPlank(s: Sink, f = WORLD) {
  for (let i = -2; i <= 2; i++) plank(s, at(f, [i * 0.906, 0, 0], tau / 4))
  const board = at(f, [0, 0.24, -1.2])
  missingMouse(s, board)
  for (const k of sides)
    line(s, board, [0.06 * k, 0, 0.04], [0.59 * k, 0, 0.04], 0.081, gold)
}
