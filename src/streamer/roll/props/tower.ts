import { atIn, box, dot, FLOATS, hex, sub, WORLD, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { at, block, face, gold, honey, ink, lathe, line, metal, oak, puff, red, sides, teal, tri,
  wheat, white } from './kit'

// Each piece spans 5.4 by 2.4. Drop its centre 34 cm, leaving both ends on the supports.
// Split long faces first, then warp just the vertices appended by this builder, including the hardware.
function flex(s: Sink, f: Frame, start: number, bend: number) {
  if (!bend) return
  const d = s.data
  for (let i = start; i < s.n; i += FLOATS) {
    const x = dot(sub([d[i], d[i + 1], d[i + 2]], f.o), f.x) / 2.7
    const slope = 0.68 * bend * x / 2.7
    const ny = dot([d[i + 3], d[i + 4], d[i + 5]], f.y)
    for (let k = 0; k < 3; k++) {
      d[i + k] += f.y[k] * 0.34 * bend * (x * x - 1)
      d[i + k + 3] -= f.x[k] * slope * ny
    }
  }
}

function beam(s: Sink, f: Frame, w: number, h: number, d: number, tint: V3, n = 12) {
  for (let j = 0; j < n; j++)
    box(s, at(f, [w * ((2 * j + 1) / n - 1), 0, 0]), [w / n, h, d], tint, STUFF.wood)
}

export function door(s: Sink, f = WORLD, bend = 0) {
  const start = s.n
  beam(s, at(f, [0, 0.134, 0]), 2.7, 0.134, 1.2, oak, 20)
  for (const sign of sides) {
    for (const x of [-1.56, 0, 1.56]) {
      beam(s, at(f, [x, 0.28, 0.511 * sign]), 0.66, 0.033, 0.39, wheat, 4)
      beam(s, at(f, [x, 0.317, 0.511 * sign]), 0.568, 0.024, 0.302, honey, 4)
    }
    box(s, at(f, [1.92 * sign, 0.15, -1.22]), [0.226, 0.087, 0.064], metal, STUFF.metal)
  }
  lathe(s, at(f, [0, 0.26, 1.012]), [[0, 0.181], [0.078, 0.181, gold], [0.118, 0.08], [0.27, 0.08]],
    ink, 12, STUFF.metal)
  puff(s, at(f, [0, 0.61, 1.012]), [0.224, 0.212, 0.221], gold, 12, STUFF.metal)
  flex(s, f, start, bend)
}

export function ladder(s: Sink, f = WORLD, bend = 0) {
  const start = s.n
  for (const k of sides) {
    beam(s, at(f, [0, 0.173, 1.066 * k]), 2.7, 0.173, 0.133, gold)
    for (const x of sides) block(s, at(f, [2.566 * x, 0.176, 1.066 * k]), [0.139, 0.194, 0.15], ink, 0.08, STUFF.metal)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.64
    line(s, f, [x, 0.18, -1.23], [x, 0.18, 1.23], 0.134, metal, 8, STUFF.metal)
    box(s, at(f, [x, 0.305, 0]), [0.126, 0.018, 0.934], white, STUFF.metal)
  }
  flex(s, f, start, bend)
}

export function towerSign(s: Sink, f = WORLD, bend = 0) {
  const start = s.n
  beam(s, at(f, [0, 0.124, 0]), 2.7, 0.124, 1.2, teal, 20)
  for (const k of sides) {
    beam(s, at(f, [0, 0.252, k * 1.045]), 2.56, 0.021, 0.055, white)
    box(s, at(f, [k * 2.51, 0.252, 0]), [0.052, 0.021, 1.04], white, STUFF.metal)
    box(s, at(f, [1.91 * k, 0.066, 0]), [0.116, 0.066, 1.29], metal, STUFF.metal)
  }
  beam(s, at(f, [-0.505, 0.267, 0]), 1.46, 0.021, 0.155, white)
  const p = (x: number, z: number) => atIn(f, [x, 0.295, z])
  for (let i = 0; i < 6; i++) {
    const a = 0.73 + i * 1.385 / 6, b = a + 1.385 / 6
    const l = 0.788 * (1 - i / 6), r = 0.788 * (1 - (i + 1) / 6)
    if (r) s.quad(p(a, -l), p(a, l), p(b, r), p(b, -r), f.y, white, STUFF.metal)
    else tri(s, p(a, -l), p(a, l), p(b, 0), f.y, white, STUFF.metal)
  }
  flex(s, f, start, bend)
}

export function surfboard(s: Sink, f = WORLD, bend = 0) {
  const start = s.n
  const edge = hex(0xff6831)
  const p = (i: number, z: number, y = 0.25) => {
    const x = i / 8
    return atIn(f, [x * 2.7, y + 0.21 * x ** 4, 1.18 * z * Math.sqrt(1 - 0.68 * x ** 4) * (1 - 0.1 * x)])
  }
  for (let i = -8; i < 8; i++) {
    for (const side of sides) {
      for (const [a, b, c] of [[0, 0.17, red], [0.17, 0.25, gold], [0.25, 0.89, white],
        [0.89, 1, edge]] as const) {
        const [lo, hi] = side > 0 ? [a, b] : [-b, -a]
        face(s, p(i, hi), p(i + 1, hi), p(i + 1, lo), p(i, lo), c, STUFF.gloss)
      }
      face(s, p(i, side, 0), p(i + 1, side, 0), p(i + 1, side), p(i, side), edge, STUFF.gloss)
    }
    face(s, p(i, -1, 0), p(i + 1, -1, 0), p(i + 1, 1, 0), p(i, 1, 0), teal, STUFF.gloss)
  }
  for (const i of [-8, 8]) face(s, p(i, -1, 0), p(i, 1, 0), p(i, 1), p(i, -1), edge, STUFF.gloss)
  tri(s, p(-7, 0, 0.07), p(-4, 0, 0.07), atIn(f, [-2.55, -0.64, 0]), f.z, teal, STUFF.gloss)
  flex(s, f, start, bend)
}
