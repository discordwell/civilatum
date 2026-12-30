import { atIn, box, FLOATS, hex, turned, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { at, block, gold, honey, ink, lathe, metal, oak, puff, red, sides, tau, tri, tyreBlack,
  wheat, white } from '../../roll/props/kit'
import { suitcase } from '../../roll/props/family'
import { paddle } from '../../roll/props/ramps'
import { cone } from '../../roll/props/road'
import { hat, lemon, mint, navy, pos, star } from './millinery'

// A carton sealed with one piece of tape. Two very important holes.
export const boxHat = hat('box', 0.98, 0.58, s => {
  const kraft = hex(0xd99153), tape = hex(0xffcd83)
  block(s, pos(0, 0.48, 0), [0.543, 0.48, 0.656], kraft, 0.02)
  box(s, pos(0, 0.963, 0), [0.117, 0.017, 0.665], tape)
  for (const k of sides) {
    box(s, pos(0, 0.801, 0.657 * k), [0.117, 0.161, 0.01], tape)
    const eye = turned([0.543, 0.477, 0.294 * k], 0, 0, -tau / 4)
    lathe(s, eye, [[0, 0.198, wheat], [0.014, 0.174, oak], [0.021, 0.157, ink]], navy, 10, 0, 'top')
    const p = (x: number, y: number): V3 => [x * k, y, 0.659 * k]
    for (const x of [0.17, 0.343]) {
      box(s, pos(x * k, 0.266, k * 0.658), [0.022, 0.126, 0.005], oak)
      tri(s, p(x - 0.074, 0.315), p(x + 0.074, 0.315), p(x, 0.421), [0, 0, k], oak)
    }
    box(s, pos(0.253 * k, 0.125, 0.658 * k), [0.16, 0.015, 0.004], oak)
  }
}, (s, _t, { works = 0 }) => {
  // It has taken a fall for him: a plaster on every side, until it is as good as new.
  if (works < 0.1) return
  for (const [yaw, r] of [[0, 0.665], [tau / 2, 0.665], [tau / 4, 0.553], [-tau / 4, 0.553]] as const) for (const k of sides)
    box(s, turned([Math.sin(yaw) * r, 0.6, Math.cos(yaw) * r], yaw, 0, k * 0.78), [0.27, 0.07, 0.012], white)
})

export const golden = hat('cone', 1.38 * 0.87, 1, s => {
  const start = s.n
  cone(s, WORLD, 0.87)
  for (let i = start; i < s.n; i += FLOATS) {
    const [r, g] = [s.data[i + 6], s.data[i + 7]]
    const paint = r < 0.5 ? honey : g > 0.7 ? lemon : gold
    s.data.set(paint, i + 6)
    s.data[i + 9] = 1
  }
  for (const k of sides) {
    const shine = turned([0, k > 0 ? 0.394 : 0.765, 0], 0.746 + k * 0.689)
    star(s, at(shine, [0, 0, k > 0 ? 0.341 : 0.224], 0, -0.29), 0.144)
  }
})

// The wheel hit the edge of a ramp. The goggles are still miraculously intact.
export const goggles = hat('goggles', 0.636, 1.29, s => {
  const start = s.n
  lathe(s, WORLD, [[0, 0.49], [0.069, 0.694], [0.12, 0.613, tyreBlack], [0.445, 0.613],
    [0.492, 0.698], [0.537, 0.539, navy], [0.51, 0.186, metal], [0.636, 0.109]], metal, 14)
  for (let i = start; i < s.n; i += FLOATS) {
    if (s.data[i] < -0.27 && s.data[i + 2] > 0) {
      s.data[i] += 0.15
      s.data[i + 1] *= 0.72
    }
  }
  for (const k of sides) {
    const glass = turned([0.493, 0.309, k * 0.31], -0.47 * k, 0, -tau / 4)
    lathe(s, glass, [[-0.08, 0.289, red], [0.095, 0.28, ink], [0.105, 0.215, mint],
      [0.152, 0.192, hex(0x27baff)]], ink, 12)
    box(s, at(glass, [-0.022, 0.157, -0.058], 0.59), [0.122, 0.007, 0.032], white, 3)
  }
  box(s, pos(0.615, 0.367, 0), [0.065, 0.04, 0.097], red)
})

export const dad = hat('dad', 1.362, 1.63, s => {
  const start = s.n
  suitcase(s)
  // Shorten the two straps at the foot, where it rests on the helmet.
  for (let i = start; i < s.n; i += FLOATS) s.data[i + 1] = Math.max(s.data[i + 1], 0)
  for (const k of sides) {
    const glass = turned([k * 0.351, 0.629, 0.467], k * 0.085, 0, -0.067)
    block(s, glass, [0.323, 0.249, 0.054], navy, 0.065)
    block(s, at(glass, [0, -0.017, 0.048]), [0.249, 0.169, 0.021], hex(0x95e4ff))
    box(s, at(glass, [-0.055, 0, 0.071], 0, 0, -0.57), [0.044, 0.15, 0.005], white, 3)
    box(s, at(glass, [k * 0.311, 0.128, 0]), [0.083, 0.051, 0.055], ink)
  }
  box(s, pos(0, 0.681, 0.474), [0.122, 0.059, 0.045], ink)
})

export const cube = hat('cube', 0.89, 1, s => {
  block(s, pos(0, 0.445, 0), [0.445, 0.445, 0.445], hex(0xa7a7a7), 0.038)
  for (let i = 0; i < 4; i++) {
    const f = turned([0, 0.445, 0], i * tau / 4)
    for (const k of sides) {
      box(s, at(f, [0.286 * k, 0.355 * k, 0.445]), [0.083, 0.014, 0.002], hex(0x656565))
      box(s, at(f, [0.355 * k, 0.286 * k, 0.445]), [0.014, 0.082, 0.002], hex(0x656565))
    }
  }
})

// Small enough to leave the ox at home. A wooden skid sits between the wheels.
export const wagon = hat('wagon', 1.045, 1.32, s => {
  box(s, pos(0, 0.116, 0), [0.228, 0.116, 0.26], oak)
  box(s, pos(0, 0.334, 0), [0.75, 0.15, 0.36], honey)
  const canvas = hex(0xffe8b0)
  for (const side of sides) {
    box(s, pos(0, 0.461, side * 0.358), [0.79, 0.048, 0.042], oak)
    for (const x of [-0.51, 0.51]) {
      const hub = turned([x, 0.23, 0.423 * side], 0, side * tau / 4)
      lathe(s, hub, [[-0.061, 0.222], [0.061, 0.222, wheat], [0.063, 0.151, red],
        [0.089, 0.065, gold]], oak, 8)
    }
    const end = turned([0.778 * side, 0.652, 0], 0, 0, -side * tau / 4)
    puff(s, end, [0.255, 0.031, 0.263], ink, 8)
  }
  const hoops = [-0.774, -0.412, -0.345, 0.345, 0.412, 0.774]
  function point(i: number, j: number): V3 {
    const a = (j / 8 - 0.5) * Math.PI
    return [hoops[i], 0.466 + 0.579 * Math.cos(a), 0.386 * Math.sin(a)]
  }
  for (let j = 0; j < 8; j++) {
    const a = ((j + 0.5) / 8 - 0.5) * Math.PI
    for (let i = 0; i < 5; i++)
      s.quad(point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1),
        [0, Math.cos(a), Math.sin(a)], i % 2 ? wheat : canvas, 0)
    for (const i of [0, 5]) {
      const x = hoops[i]
      tri(s, [x, 0.46, 0], point(i, j), point(i, j + 1), [Math.sign(x), 0, 0], canvas)
    }
  }
})

export const ten = hat('ten', 1.42, 0.48, s => {
  const start = s.n
  for (const k of sides) paddle(s, turned([0, 0.22, k * 0.001], k === 1 ? 0.43 : Math.PI + 0.43))
  for (let i = start; i < s.n; i += FLOATS) {
    s.data[i] *= 0.638
    s.data[i + 1] *= 1.42 / 3.23
    s.data[i + 2] *= 0.638
  }
  lathe(s, WORLD, [[0, 0.21], [0.087, 0.206], [0.139, 0.131]], ink, 9)
})

// The piece that is missing: the shark had it. He looks at the hole in his cheese, and puts it on.
export const wedge = hat('wedge', 0.6, 0.7, s => {
  const rind = hex(0xff293c), paste = hex(0xffc22e), pit = hex(0xe58a14)
  const f = turned([-0.5, 0, 0], 0)
  const p = (a: number, r: number, y: number): V3 => atIn(f, [Math.cos(a) * r, y, Math.sin(a) * r])
  const [n, half, long, high] = [6, 0.42, 1.25, 0.6]
  for (let i = 0; i < n; i++) {
    const [a, b] = [-half + (2 * half * i) / n, -half + (2 * half * (i + 1)) / n]
    for (const [y, up] of [[high, 1], [0, -1]] as const) {
      tri(s, p(0, 0, y), p(a, long - 0.08, y), p(b, long - 0.08, y), [0, up, 0], paste)
      s.quad(p(a, long - 0.08, y), p(a, long, y), p(b, long, y), p(b, long - 0.08, y), [0, up, 0], rind, 1)
    }
    s.quad(p(a, long, 0), p(b, long, 0), p(b, long, high), p(a, long, high), [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], rind, 1)
  }
  for (const k of sides) {
    const way: V3 = [-Math.sin(half), 0, k * Math.cos(half)]
    s.quad(p(0, 0, 0), p(k * half, long, 0), p(k * half, long, high), p(0, 0, high), way, paste, 0)
    for (const [r, y, size] of [[0.45, 0.24, 0.1], [0.78, 0.4, 0.075], [0.98, 0.17, 0.085]]) {
      const o = p(k * half, r, y)
      lathe(s, turned([o[0] + way[0] * 0.004, o[1], o[2] + way[2] * 0.004], k * -half, k * tau / 4), [[0, size], [0.006, size * 0.8, pit]], pit, 9, 0, 'top')
    }
  }
})
