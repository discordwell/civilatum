import { paddle } from '../../roll/props/ramps'
import { at, block, box, clamp, ink, line, piece, red, sides, stroke, tau, white,
  type Frame, type Sink, type RGB } from './paint'

// A quick sketch on the back. Strokes sit clear of the rim on both sides.
const wishes = [0, 1, 2, 3, 4].map(id => piece((s, f) => {
  const mark = (pts: number[][], w = 0.063, c: RGB = ink) => stroke(s, f, pts, w, c)
  const oval = (x: number, y: number, a: number, b: number, w = 0.057) =>
    mark(Array.from({ length: 17 }, (_, i) => [x + a * Math.cos(i * tau / 16), y + b * Math.sin(i * tau / 16)]), w)
  if (id === 0) {
    oval(0, 0.193, 0.231, 0.19)
    for (const k of sides) {
      oval(k * 0.242, 0.363, 0.119, 0.112)
      oval(k * 0.093, 0.241, 0.018, 0.021, 0.039)
      mark([[0, -0.132], [k * 0.486, 0.037]])
      mark([[0, -0.266], [k * 0.179, -0.428], [k * 0.242, -0.417]])
    }
    mark([[0, 0.033], [0, -0.265], [0.256, -0.213], [0.386, -0.28]], 0.054)
    mark([[-0.043, 0.121], [0.043, 0.113]], 0.081, red)
  } else if (id === 1) {
    oval(0, 0.123, 0.431, 0.101)
    mark([[-0.43, 0.118], [-0.301, -0.395], [0, -0.433], [0.282, -0.413], [0.424, 0.108]])
    mark([[-0.36, 0.078], [-0.251, 0.393], [-0.02, 0.492], [0.21, 0.42], [0.34, 0.071]])
    mark([[-0.1, 0.476], [0.106, 0.469]], 0.104, red)
  } else if (id === 2) {
    for (const k of [0, ...sides]) {
      const x = k * 0.314, y = Math.abs(k) * -0.086
      for (const j of sides) mark([[x, 0.494 + y], [x + j * 0.076, 0.448 + y],
        [x + j * 0.062, 0.177 + y], [x + j * 0.122, -0.12 + y], [x + j * 0.084, -0.348 + y],
        [x, -0.351 + y]], 0.05)
      mark([[x - 0.074, 0.218 + y], [x + 0.074, 0.218 + y]], 0.082, red)
    }
  } else if (id === 3) {
    mark([[0.109, 0.492], [-0.163, 0.454], [-0.389, 0.261], [-0.46, 0.006], [-0.37, -0.269],
      [-0.21, -0.418], [0.013, -0.479], [0.253, -0.429], [0.441, -0.23], [0.168, -0.245],
      [-0.046, -0.08], [-0.103, 0.135], [-0.032, 0.349], [0.109, 0.492]])
    for (const a of [0, tau / 4]) stroke(s, at(f, [0.308, 0.203, 0], 0, 0, a),
      [[-0.141, 0], [0.141, 0]], 0.068, red)
  } else {
    oval(0, 0.024, 0.443, 0.416)
    for (const k of sides) {
      mark([[k * 0.201, 0.185], [k * 0.201, 0.111]], 0.077)
      mark([[k * 0.359, 0.306], [k * 0.078, 0.211]], 0.087)
    }
    oval(0, -0.117, 0.378, 0.116)
    mark([[-0.264, -0.118], [0.248, -0.121]], 0.049, red)
  }
}))

const boards = Array.from({ length: 12 }, (_, i) => piece((s, hand) => {
  if (i) paddle(s, hand, i - 1)
  else {
    line(s, hand, [0, -0.22, 0], [0, 1.67, 0], 0.079, ink)
    block(s, at(hand, [0, 2.31, 0]), [0.696, 0.7, 0.066], ink)
    box(s, at(hand, [0, 2.31, 0.066]), [0.623, 0.625, 0.012], white, 3)
    box(s, at(hand, [0, 2.31, 0.082]), [0.38, 0.083, 0.007], red, 3)
  }
  box(s, at(hand, [0, 2.31, -0.066]), [0.623, 0.625, 0.012], white, 3)
}))

export function scorePaddle(s: Sink, hand: Frame, score: number, wish: number, size = 1) {
  boards[Math.round(clamp(score, -1, 10)) + 1](s, hand, size)
  wishes[Math.round(clamp(wish, 0, 4))](s, at(hand, [0, 2.31 * size, -0.084 * size], Math.PI), size)
}
