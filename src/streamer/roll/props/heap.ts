import { along, atIn, box, cross, dice, dot, hex, mul, sub, tube, unit, WORLD, type Sink, type V3 }
  from '../../deadwatch/ending/mesh'
import { at, block, blue, gold, ink, lathe, metal, orange, sides, tau, teal, tri, wheat, white } from './kit'

// The yellow folder can barely close.
export function folder(s: Sink, f = WORLD) {
  box(s, at(f, [0, 0.82, -0.134]), [1.18, 0.82, 0.047], orange)
  block(s, at(f, [-0.659, 1.67, -0.139]), [0.521, 0.184, 0.046], orange, 0.046)
  for (const k of sides)
    box(s, at(f, [0, 0.906, 0.03 + k * 0.068], 0, 0.163, k * 0.077), [1.07, 0.771, 0.04], white)
  block(s, at(f, [0, 0.738, 0.251], 0, 0.353), [1.18, 0.768, 0.049], gold)
  box(s, at(f, [0.616, 0.994, 0.406], 0, 0.353), [0.338, 0.132, 0.016], white)
}

// A blank stare and a frozen cursor, cast in plastic.
export function screen(s: Sink, f = WORLD) {
  const grey = hex(0xb2a39c)
  box(s, at(f, [0, 0.132, 0]), [0.91, 0.132, 0.621], grey)
  box(s, at(f, [0, 1.11, -0.526]), [0.86, 0.736, 0.721], grey)
  block(s, at(f, [0, 1.23, 0.4]), [1.22, 1.012, 0.53], white, 0.169)
  box(s, at(f, [0, 1.32, 0.933]), [1.052, 0.749, 0.038], ink)
  block(s, at(f, [0, 1.32, 0.964]), [0.974, 0.68, 0.083], hex(0x214174), 0.079, 1)
  box(s, at(f, [0.84, 0.435, 0.944]), [0.107, 0.043, 0.024], teal, 3)
  box(s, at(f, [-0.597, 1.709, 1.052]), [0.18, 0.046, 0.012], white, 5)
}

export function carton(s: Sink, f = WORLD) {
  block(s, at(f, [0, 0.91, 0]), [1.21, 0.91, 0.922], hex(0xcb824d), 0.045)
  box(s, at(f, [0, 1.667, 0]), [1.22, 0.163, 0.938], wheat)
  box(s, at(f, [0, 1.58, 0]), [0.211, 0.26, 0.948], white)
  box(s, at(f, [-0.548, 0.811, 0.93], 0, 0, 0.12), [0.396, 0.263, 0.017], white)
  // Both arrows point up, until the box doesn't.
  for (const k of sides) {
    const p = (x: number, y: number) => atIn(f, [0.644 + k * 0.173 + x, y, 0.942])
    s.quad(p(-0.054, 0.314), p(0.054, 0.314), p(0.054, 0.7), p(-0.054, 0.7), f.z, ink, 0)
    tri(s, p(-0.142, 0.68), p(0.142, 0.68), p(0, 0.926), f.z, ink)
  }
}

export function paperBall(s: Sink, f = WORLD, seed = 0, high = 7) {
  const around = Math.round(1.4 * high), fine = high > 7
  const point = (i: number, j: number): V3 => {
    const a = (i + 0.5 * (j % 2)) * tau / around, b = Math.PI * j / high
    const push = dice((i % around) * high + j + seed * 113)
    const r = j === 0 || j === high ? 0.85 : fine ? 0.65 + 0.38 * push : 0.49 + 0.59 * push
    return atIn(f, [Math.cos(a) * Math.sin(b) * r, Math.max(0, 0.855 + Math.cos(b) * r), Math.sin(a) * Math.sin(b) * r])
  }
  // One lined corner didn't get balled up. Leave the margin and a dog-ear on it.
  const tip = at(f, [0.295, 1.45, 0.275], -0.14, 0.28, -0.457)
  const p = (x: number, y: number, z = 0) => atIn(tip, [x, y, z])
  s.quad(p(-0.41, -0.84), p(0.412, -0.84), p(0.412, 0.46), p(-0.41, 0.46), tip.z, white, 3)
  for (const y of [0.092, 0.224, 0.356])
    s.quad(p(-0.33, y, 0.01), p(0.326, y, 0.01), p(0.326, y + 0.033, 0.01),
      p(-0.33, y + 0.033, 0.01), tip.z, metal, 0)
  tri(s, p(0.16, 0.461, 0.012), p(0.415, 0.461, 0.012), p(0.41, 0.26, 0.096), tip.z, wheat)
  const middle = atIn(f, [0, 0.855, 0])
  const fold = (a: V3, b: V3, c: V3) => {
    const n = unit(cross(sub(b, a), sub(c, a)))
    tri(s, a, b, c, dot(n, sub(a, middle)) > 0 ? n : mul(n, -1), white)
  }
  for (let j = 0; j < high; j++) for (let i = 0; i < around; i++) {
    if (j) fold(point(i, j), point(i + 1, j), point(i, j + 1))
    if (j < high - 1) fold(point(i, j + 1), point(i + 1, j), point(i + 1, j + 1))
  }
}

// One foundation, not a repeating piece of the flank. Rim at y = 6.4, outside diameter 45.
// The wires cross with an open diamond between them, including on the far side.
export function wastebasket(s: Sink, f = WORLD) {
  const steel = hex(0x536380)
  lathe(s, f, [[0, 19.52], [0.36, 19.79, metal], [0.694, 19.79, steel]], blue, 48)
  lathe(s, f, [[5.52, 21.8], [5.93, 22.5, metal], [6.4, 22.5], [6.4, 21.53], [5.52, 21.53]], steel, 48, 1, 'loop')
  for (let j = 0; j < 40; j++) for (const side of sides) {
    const points = [0, 0.5, 1].map(u => {
      const a = tau * (j + u * side * 1.7) / 40, r = 19.471 + u * 2.31
      return atIn(f, [r * Math.cos(a), 0.57 + 5.17 * u, r * Math.sin(a)])
    })
    tube(s, along(points, () => 0.137, f.y), { c: side > 0 ? metal : steel, segs: 5, caps: false })
  }
}
