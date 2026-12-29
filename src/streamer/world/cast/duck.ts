import { aim, type Gaze } from './pose'
import { at, box, clamp, gold, halfPi, ink, lathe, orange, piece, pink, puff, red, sides, teal, white, yellow,
  type Frame, type Sink, type View } from './paint'

export interface Bird extends View, Gaze {
  wave?: number
  nod?: number
  flap?: number
  quack?: number
  sleep?: number
  style?: number
  bank?: number
}

const belly = piece((s, f) => {
  puff(s, at(f, [-0.09, 0.48, 0]), [0.96, 0.51, 0.69], yellow, 14, 1)
  puff(s, at(f, [-0.83, 0.76, 0], 0, 0, -0.58), [0.46, 0.21, 0.36], yellow, 10, 1)
})
const face = piece((s, f) => {
  puff(s, f, [0.68, 0.668, 0.66], yellow, 16, 1)
  puff(s, at(f, [0.661, -0.095, 0]), [0.476, 0.139, 0.47], orange, 12, 1)
  for (const k of sides)
    puff(s, at(f, [0.357, -0.079, k * 0.539], -0.96 * k), [0.036, 0.086, 0.14], pink)
})
const cap = piece((s, f) => {
  puff(s, at(f, [0, 0.49, 0]), [0.64, 0.373, 0.64], red, 12)
  puff(s, at(f, [0.07, 0.85, 0]), [0.085, 0.072, 0.087], white)
  puff(s, at(f, [-0.563, 0.435, 0], 0, 0, -0.16), [0.535, 0.064, 0.56], red, 10)
})
const helmet = piece((s, f) => {
  puff(s, at(f, [-0.167, 0.149, 0]), [0.703, 0.691, 0.729], teal, 14, 1)
  for (const k of sides) {
    const ear = at(f, [-0.028, 0.12, k * 0.616], 0, k * halfPi)
    lathe(s, ear, [[0, 0.289], [0.135, 0.263], [0.166, 0.21, white]], ink, 10)
  }
  puff(s, at(f, [0.414, 0.502, 0]), [0.337, 0.155, 0.581], teal, 10)
})

export function duck(s: Sink, f: Frame, p: Bird = {}) {
  const { far, wave = 0, nod = 0, quack = 0, flap = 0, bank = 0, sleep = 0, style = 0 } = p
  const root = at(f, [0.31, 1.211, 0])
  const { yaw, pitch } = aim(root, p)
  const head = at(root, [0, 0, 0], yaw, bank, nod + clamp(pitch, -0.84, 0.84))
  const height = [0.64, 0.982, 0.865 - 0.165 * sleep, 0.64, 0.64, 0.817][style] ?? 0.64
  const frames = { head, crown: at(head, [0, height, 0]), bill: at(head, [1.13, -0.09, 0]) }
  if (far) {
    puff(s, at(f, [-0.13, 0.48, 0]), [1.09, 0.55, 0.73], yellow, 7, 1, 3)
    puff(s, head, [0.69, 0.69, 0.69], yellow, 8, 1, 4)
    puff(s, at(head, [0.72, -0.1, 0]), [0.46, 0.16 + quack * 0.08, 0.46], orange, 6, 0, 3)
    for (const k of sides)
      puff(s, at(head, [0.514, 0.12, k * 0.39]), [0.113, 0.153, 0.116], ink, 4, 0, 2)
    if (style === 3 || style === 4)
      box(s, at(head, [0.554, 0.132, 0]), [0.082, 0.124, 0.526], ink)
    if (style === 2 || style === 5)
      puff(s, at(head, [-0.12, 0.51, 0]), [0.72, 0.36, 0.714], style === 2 ? red : teal, 6, 0, 3)
    return frames
  }
  belly(s, f)
  for (const k of sides) {
    const wing = at(f, [-0.08, 0.642, k * 0.56], 0, -k * (0.023 + (k > 0 ? Math.max(flap, wave * 1.28) : flap) * 2.121), 0.273)
    puff(s, at(wing, [0, -0.31, 0.062 * k]), [0.37, 0.493, 0.177], gold, 10, 1)
  }
  face(s, head)
  const jaw = at(head, [0.46, -0.165, 0], 0, 0, -0.12 - quack * 0.68)
  puff(s, at(jaw, [0.258, -0.044, 0]), [0.364, 0.095, 0.39], red, 10)
  if (quack > 0.16) puff(s, at(jaw, [0.29, 0.011, 0]), [0.32, 0.067, 0.32], pink, 8)
  for (const k of sides) {
    const eye = at(head, [0.504, 0.123, k * 0.389], -k * 0.67)
    if (style === 3) {
      box(s, at(eye, [0.077, 0, 0]), [0.079, 0.181, 0.311], ink)
      box(s, at(eye, [0.16, 0.018, 0.059], 0, 0.41), [0.008, 0.134, 0.045], white)
    } else {
      const h = (style === 1 ? 0.092 : 0.15) * (1 - sleep) + 0.022
      puff(s, eye, [0.113, h, sleep ? 0.14 : 0.106], ink)
      if (sleep < 0.65) puff(s, at(eye, [0.094, h * 0.36, 0.014]), [0.028, 0.037, 0.03], white, 6, 3)
      if (style === 2 || style === 5 || style === 4)
        box(s, at(eye, [0.071, 0.159, 0], 0, (style === 4 ? 0.44 : -0.46) * k), [0.052, 0.044, 0.188], ink)
      if (style === 4) lathe(s, at(eye, [0.13, -0.031, 0], 0, 0, -halfPi),
        [[0, 0.24], [0.061, 0.24], [0.061, 0.191], [0, 0.191]], ink, 12, 0, 'loop')
    }
  }
  if (style === 3 || style === 4) box(s, at(head, [0.746, 0.132, 0]), [0.054, 0.035, 0.244], ink)
  if (style === 2) cap(s, at(head, [0, -sleep * 0.173, 0], sleep * Math.PI, 0, -sleep * 0.246))
  if (style === 5) helmet(s, head)
  if (style === 1) {
    for (const [x, y, z, r] of [[0, 0.57, 0.19, 0.236], [-0.14, 0.62, -0.064, 0.291],
      [0.18, 0.71, -0.075, 0.21], [-0.04, 0.92, 0.053, 0.121]])
      puff(s, at(head, [x, y, z]), [r, r, r], white, 8, 1)
  }
  return frames
}
