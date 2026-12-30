import { atIn, box, hex, mul, rod, stamp, WORLD, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'
import { write } from '../strokes'
import { at, block, blue, Distant, face, gold, ink, lathe, line, orange, partOf, puff, red, sides, teal, tri, white }
  from './kit'

const frames: Sink[] = []
export function strut(s: Sink, f = WORLD) {
  const id = +(s instanceof Distant)
  if (!frames[id]) frames[id] = partOf(frame, !!id)
  stamp(s, frames[id], f)
}

export function strutSolid(s: Sink) {
  frame(s, true)
}

function frame(s: Sink, solid = false) {
  for (const sign of sides) {
    const x = 1.38 * sign
    box(s, at(WORLD, [x, 1.21, 0]), [0.12, 1.21, 0.11], blue, STUFF.metal)
    box(s, at(WORLD, [0, 1.21 + sign * 1.1, 0]), [1.52, 0.11, 0.13], blue, STUFF.metal)
    box(s, at(WORLD, [0, 1.21, sign * 0.068], 0, 0, sign * 0.66), [1.72, 0.091, 0.066], red, STUFF.metal)
    for (const y of [0.14, 2.28]) for (const k of sides) {
      if (solid) {
        if (k > 0) box(s, at(WORLD, [x, y, 0.16]), [0.1, 0.1, 0.045], gold, STUFF.metal)
        continue
      }
      const pt = (a: number, b: number, z = 0.135): V3 => [x + a, y + b, k * z]
      if (s instanceof Distant) {
        s.quad(pt(-0.07, -0.07), pt(0.07, -0.07), pt(0.07, 0.07), pt(-0.07, 0.07), [0, 0, k], gold, STUFF.metal)
        continue
      }
      tri(s, pt(-0.114, -0.039), pt(0.19, 0.015), pt(0.004, 0.086), [0, 0, k], hex(0x877674), STUFF.metal)
      rod(s, pt(0, 0), pt(0, 0, 0.16), 0.086, ink, STUFF.metal, 9)
      rod(s, pt(0, 0, 0.158), pt(0, 0, 0.204), 0.065, gold, STUFF.metal, 6)
    }
  }
}

export function bunting(s: Sink, f = WORLD) {
  const pt = (u: number, drop = 0, z = 0) => atIn(f, [6 * u - 3, 1.47 - drop - 2.18 * u * (1 - u), z])
  for (let i = 0; i < 7; i++) {
    const a = i / 7, b = (i + 1) / 7
    s.quad(pt(a), pt(b), pt(b, 0.05), pt(a, 0.05), f.z, ink, STUFF.cloth)
    const tint = [red, white, blue, gold][i % 4]
    const tip = pt(a + 0.074, i === 3 ? 0.92 : 0.82, 0.13)
    const mid = pt(a + 0.072, 0.025, 0.078)
    tri(s, pt(a + 0.008, 0.025), mid, tip, f.z, tint, STUFF.cloth)
    tri(s, pt(b - 0.008, 0.025), mid, tip, f.z, mul(tint, 0.86), STUFF.cloth)
  }
}

export function kicker(s: Sink, f = WORLD) {
  const point = (i: number, z: number, d = 0) =>
    atIn(f, [i * 0.5 - 2.5, 0.19 + 0.018 * (i * i + (i % 1) * (1 - i % 1)) - d, z])
  for (let i = 0; i < 10; i++) {
    for (const side of sides) {
      const z = side * 1.8
      s.quad(point(i, z), point(i + 1, z), point(i + 1, z, 0.19), point(i, z, 0.19), mul(f.z, side), blue, STUFF.wood)
    }
    for (const [a, b] of [[-1.8, -1.5], [-1.5, 1.5], [1.5, 1.8]])
      face(s, point(i, b), point(i + 1, b), point(i + 1, a), point(i, a),
        a === -1.5 ? blue : i % 2 ? red : white, STUFF.wood)
    face(s, point(i, -1.8, 0.19), point(i + 1, -1.8, 0.19), point(i + 1, 1.8, 0.19),
      point(i, 1.8, 0.19), ink, STUFF.wood)
  }
  for (let i = 2; i < 10; i += 3) for (const side of sides)
    s.quad(point(i - 0.84, 1.12 * side, -0.048), point(i, 0, -0.048), point(i + 0.69, 0, -0.048),
      point(i - 0.15, 1.12 * side, -0.048), f.y, white, STUFF.wood)
  for (const i of [0, 10]) {
    s.quad(point(i, 1.8), point(i, -1.8), point(i, -1.8, 0.19), point(i, 1.8, 0.19),
      mul(f.x, i ? 1 : -1), red, STUFF.wood)
  }
  for (const side of sides) {
    const z = side * 1.55
    for (const i of [4, 7, 10]) {
      const h = 0.009 * i * i
      box(s, at(f, [i * 0.5 - 2.6, h, z]), [0.1, h, 0.11], red, STUFF.wood)
    }
    box(s, at(f, [1.63, 0.83, z], 0, 0, 0.82), [1.14, 0.096, 0.076], red, STUFF.wood)
    box(s, at(f, [1.38, 0.09, z]), [1.12, 0.09, 0.13], red, STUFF.wood)
  }
}

function score(s: Sink, g: Frame, value: number) {
  block(s, g, [0.696, 0.7, 0.066], ink)
  box(s, at(g, [0, 0, 0.066]), [0.623, 0.625, 0.012], white, 3)
  const size = value === 10 ? 0.128 : 0.15
  write(s, at(g, [0, -0.4 * size, 0.081]), [String(value)], size, value ? ink : red, 0.6)
}

const yellow = hex(0xffcc19)
export function duckBody(s: Sink, f = WORLD, lift = 0) {
  const body = at(f, [0, 0, 0], -0.77)
  puff(s, at(body, [0, 0.51, 0]), [1.02, 0.56, 0.726], yellow, 12, 1)
  puff(s, at(body, [-0.77, 0.782, 0], 0, 0, -0.58), [0.47, 0.242, 0.38], yellow, 8, 1)
  for (const side of sides)
    puff(s, at(body, [-0.12, 0.58, 0.6 * side], 0, 0, side * lift * 0.51), [0.645, 0.269, 0.21], gold, 8)
}

export function duckHead(s: Sink, head = WORLD, model = 0) {
  puff(s, head, [0.633, 0.638, 0.62], yellow, 12, 1)
  puff(s, at(head, [0.648, -0.096, 0]), [0.425, 0.132, 0.438], orange, 10, 1)
  puff(s, at(head, [0.692, -0.178, 0]), [0.33, 0.084, 0.39], red, 8)
  for (const side of sides) {
    const eye = at(head, [0.478, 0.128, 0.345 * side], -0.64 * side)
    if (model === 1) {
      box(s, at(eye, [0.05, 0, 0]), [0.066, 0.166, 0.29], ink)
      box(s, at(eye, [0.12, 0.043, 0.091], 0, 0.54), [0.01, 0.1, 0.037], white)
    } else {
      puff(s, eye, [0.092, 0.134, 0.09], ink, 7)
      puff(s, at(eye, [0.076, 0.046, 0.019]), [0.021, 0.041, 0.03], white, 5, 3)
      if (model === 2) box(s, at(eye, [0, 0.146, 0], 0, -side * 0.49), [0.057, 0.041, 0.16], ink)
    }
  }
  if (model === 1) box(s, at(head, [0.666, 0.16, 0]), [0.036, 0.042, 0.17], ink)
  if (!model) lathe(s, at(head, [0, 0.51, 0]), [[0, 0.292], [0.185, 0.17], [0.48, 0.027]], teal, 9)
}

/** Held up over the duck, or `down` in front of it. */
export function paddle(s: Sink, paddle = WORLD, points = 10, down = false) {
  line(s, paddle, [0, down ? -0.6 : -0.22, 0], [0, down ? 0.22 : 1.67, 0], 0.079, ink)
  puff(s, paddle, [0.24, 0.181, 0.16], yellow, 6)
  score(s, at(paddle, [0, down ? -1.13 : 2.31, 0], 0, 0, 0), points)
}

// The optimist, the referee in shades and the one who never gives a point.
export function duck(s: Sink, f = WORLD, lift = 1, points = 10, model = 0) {
  duckBody(s, f, lift)
  const body = at(f, [0, 0, 0], -0.77)
  duckHead(s, at(body, [0.365, 1.26, 0], -0.24, 0.11 * (model - 1), -0.085 + lift * 0.14), model)
  if (lift) paddle(s, at(f, [-0.66, 0.644, 0.53], 0, -1.46 * (1 - lift), 0.14), points)
}

export function jury(s: Sink, f = WORLD, left = 1, middle = 1, right = 1, a = 10, b = 9, c = 0) {
  for (const i of [0, 1, 2])
    duck(s, at(f, [(i - 1) * 2.55, 0, 0]), [left, middle, right][i], [a, b, c][i], i)
}
