import { WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { cloth as c, Sculpt, tau } from './sculpt'

const cos = Math.cos, sin = Math.sin, exp = Math.exp, abs = Math.abs
const sq = (x: number) => x * x
const round = (x: number) => Math.sign(x) * Math.abs(x) ** 0.58
const sides = [-1, 1]

function cheeks([x, y, z]: V3): V3 {
  const a = abs(z)
  const nose = 0.224 * exp(-sq((y + 0.2) / 0.212) - sq(z / 0.263))
  const jaw = 0.081 * exp(-sq((y + 0.32) / 0.162) - sq(z / 0.356))
  const cheek = 0.105 * exp(-sq((y + 0.227) / 0.146) - sq((a - 0.356) / 0.15))
  const socket = -0.076 * exp(-sq(y / 0.134) - sq((a - 0.365) / 0.153))
  const brow = 0.032 * exp(-sq((y - 0.19) / 0.122) - sq((a - 0.338) / 0.176))
  const f = Math.min(1, Math.max(x * 2.5, 0))
  const w = 0.004 * sin(x * 21 + y * 11) * sin(y * 24 - 5 * z) * cos(z * 19)
  return [x + f * (nose + jaw + cheek + socket + brow) + w, y + w,
    z * (1 + 0.065 * exp(-sq((y + 0.2) / 0.156))) + w]
}

function* ears(m: Sculpt, n: number) {
  for (const b of [2, 3]) {
    // A shallow hollow. Fold back the last few millimetres before cutting it.
    const edge = (a: number, r: number, x: number): V3 => {
      const wave = 0.007 * sin(a * 7 + b) + 0.005 * cos(a * 11)
      const t = r * (1 + wave)
      return [x + wave * t + 0.106 * r * r + 0.036 * r * sin(2 * a), 0.446 * t * sin(a), 0.42 * t * cos(a)]
    }
    m.patch(b, c.Ear, n * 3, n, (u, v) => {
      const r = sin(v * Math.PI)
      return edge(tau * u, r, -0.067 * cos(v * Math.PI) + 0.02 * exp(-sq((r - 0.93) * 20)))
    }, (u, v) => [sin(v * Math.PI), v], true)
    yield
    if (!m.level) continue
    for (let i = 0; i < 29; i++) {
      const a = tau * (i + 0.14 * sin(21 * i)) / 29
      m.line(b, c.Stitch, 4, 5, v => edge(a + v * 0.044, 0.856 + 0.129 * sin(Math.PI * v),
        0.041 * cos(v * Math.PI) + 0.016), () => 0.0054, WORLD.y)
    }
  }
  m.part('ears', 0)
}

function mouth(m: Sculpt, n: number) {
  // The lips and lining share a pattern in mouth coordinates.
  m.patch(0, c.Mouth, n * 2, 8, (u, v) => [-0.25 * (1 - v), sin(tau * u) * v, cos(tau * u) * v],
    undefined, false, () => WORLD.x)
  m.line(0, c.Thread, 7, n * 2, t => [0, sin(t * tau), cos(t * tau)], () => 0.0075)
  m.ball(0, c.Tongue, n, [0, 0, 0], [1, 1, 1])
}

function tooth(m: Sculpt, n: number) {
  m.ball(0, c.Tooth, n, [0, 0, 0], [1, 1, 1], ([x, y, z]) => [round(x), round(y), round(z)])
}

function nose(m: Sculpt, n: number) {
  m.ball(0, c.Nose, n * 2, [0.858, -0.114, 0], [0.099, 0.087, 0.136],
    ([x, y, z]) => [x + y * 0.065, y + 0.84 * z * z, z * (1 + 1.8 * (y + 0.114))])
}

function helmet(m: Sculpt, n: number) {
  const w = n * 4
  m.patch(1, c.Hat, w, n, (u, v) => {
    const t = v * Math.PI / 2
    return [cos(u * tau) * cos(t) * 0.74, 0.598 * sin(t), sin(u * tau) * cos(t) * 0.723]
  }, undefined, true)
  m.patch(1, c.Hem, w, 1, (u, v) => [0.75 * cos(tau * u) * v, -0.019, 0.729 * sin(tau * u) * v],
    undefined, false, () => [0, -1, 0])
  m.line(1, c.Hat, n, w, t => [0.738 * cos(tau * t), 0, 0.72 * sin(tau * t)], () => 0.037, WORLD.y)
  m.line(1, c.Hat, 6, w / 2, t => [0.739 * cos(Math.PI * t), 0.598 * sin(Math.PI * t), 0],
    () => 0.007, WORLD.z)
  m.patch(1, c.Badge, n * 2, n, (u, r) => {
    const z = cos(tau * u) * r, y = sin(tau * u) * r
    const a = 0.456 + y * 0.318
    const peel = 0.037 * Math.max(0, (z - y) * 2 - 2.23) ** 2
    return [0.747 * cos(a) * cos(z * 0.29) + peel, 0.605 * sin(a), 0.73 * cos(a) * sin(z * 0.29)]
  }, (u, r) => [cos(tau * u) * r, sin(tau * u) * r], false)
  // A strip of dark webbing, riveted through the bottom of the shell.
  m.patch(0, c.Tape, 6, n * 2, (u, v) => {
    const a = (v - 0.5) * 4.74
    return [0.144 + u * 0.087 + 0.064 * cos(a), -0.04 - 0.523 * cos(a), 0.669 * sin(a)]
  }, undefined, true)
  for (const d of sides) m.ball(1, c.Hem, n, [0.228, 0.061, d * 0.687], [0.044, 0.044, 0.027])
}

export function* portrait(m: Sculpt) {
  const n = [7, 13, 26][m.level]!
  // The through-object pass has no self depth buffer. Put the visible layers first
  // so the stencil keeps the helmet and features instead of a later body triangle.
  helmet(m, n)
  yield
  for (const d of sides) {
    // The eyes are the first thing a distant viewer reads. Keep them bead-like, with room for an iris in the glass.
    m.ball(0, c.Glass, n * 2, [0.508, 0.004, d * 0.367], [0.179, 0.19, 0.179])
    yield
  }
  nose(m, n)
  yield
  mouth(m, n)
  yield
  tooth(m, n)
  yield
  for (const d of sides) {
    m.line(0, c.Brow, 10, n, v => [0.594 - 0.116 * v, 0.226 + 0.038 * sin(v * Math.PI),
      d * (0.245 + 0.198 * v)], v => 0.027 * Math.max(0, sin(v * Math.PI)) ** 0.48)
    for (let j = -1; j < 2; j++) {
      m.line(0, c.Whisker, m.level ? 5 : 3, n, v => [
        0.681 - (0.19 + j * 0.16) * v - 0.18 * v * v,
        -0.249 + 0.031 * j + (0.112 + j * 0.207) * v - 0.139 * v * v,
        d * (0.249 + (0.936 - abs(j) * 0.081) * v),
      ], v => 0.006 * (1 - v * 0.88))
    }
    yield
  }
  m.ball(0, c.Face, [28, 50, 128][m.level]!, [0, -0.045, 0], [0.626, 0.536, 0.666], cheeks)
  yield
  const earStart = m.count
  yield* ears(m, n)
  m.part('ears', earStart)
  m.part('portrait', 0)
}
