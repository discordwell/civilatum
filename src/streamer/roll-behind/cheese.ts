// The wheel: a fat orange-yellow cheese with holes, a red wax rind round the rim and one wedge missing. Made once,
// its axle along x, the gap at the bottom; and the cube it is when it breaks.
import { Sink, add, atIn, cross, dot, hex, mix3, mul, unit } from '../deadwatch/ending/mesh'
import type { Frame, RGB, V3 } from '../deadwatch/ending/mesh'
import { MADE } from './stage'
import { WHEEL } from './tuning'

const CHEESE = hex(0xffb52e)
const INSIDE = hex(0xffd873)
const DEEP = hex(0xd9801a)
const WAX = hex(0xd8232a)
const { r: R, half: H, gap: GAP } = WHEEL

/** Across and out: from the middle of one side, over the round shoulder and the wax, to the middle of the other. */
const RIM: readonly { x: number; r: number; wax?: boolean }[] = (() => {
  const half: { x: number; r: number; wax?: boolean }[] = [{ x: H * 0.97, r: 0.03 }, { x: H, r: R * 0.45 },
    { x: H, r: R * 0.76 }]
  for (let i = 1; i <= 5; i++) {
    const a = (i / 5) * (Math.PI / 2) * 0.94
    half.push({ x: H - 0.16 * (1 - Math.cos(a)), r: R * 0.76 + 0.14 * Math.sin(a) })
  }
  half.push({ x: 0.15, r: R - 0.002, wax: true }, { x: 0.135, r: R + 0.018, wax: true },
    { x: 0.04, r: R + 0.026, wax: true })
  return [...half, ...[...half].reverse().map((p) => ({ ...p, x: -p.x }))]
})()

/** A point on the wheel: `a` from the bottom, round the way it rolls. */
const at = (x: number, r: number, a: number): V3 => [x, -Math.cos(a) * r, -Math.sin(a) * r]

/** A round hole on a surface: dark, and lit as if it went in. */
function hole(s: Sink, o: V3, n: V3, r: number, first: V3): void {
  const x = unit(add(first, n, -dot(first, n)))
  const y = cross(n, x)
  const f: Frame = { o: add(o, n, 0.004), x, y, z: n }
  const segs = 16
  const rows = [[0, 0], [0.55, 0.5], [0.85, 0.85], [1, 1]] as const
  for (let k = 0; k < rows.length - 1; k++)
    for (let i = 0; i < segs; i++) {
      const c = (row: number, j: number): void => {
        const [q, tilt] = rows[row]!
        const a = (j / segs) * 2 * Math.PI
        const p = atIn(f, [Math.cos(a) * q * r, Math.sin(a) * q * r * 0.94, 0])
        const inN = unit(add(mul(n, 1 - 0.72 * tilt), add(mul(x, -Math.cos(a)), mul(y, -Math.sin(a))), 0.95 * tilt))
        const tint = mix3(hex(0xa8560c), DEEP, tilt * tilt)
        s.corner(p[0], p[1], p[2], inN[0], inN[1], inN[2], tint, MADE.cheese)
      }
      s.room(6)
      for (const [row, j] of [[k, i], [k, i + 1], [k + 1, i + 1], [k, i], [k + 1, i + 1], [k + 1, i]] as const) c(row,
        j)
    }
}

/** Holes in the flat sides: out from the middle, round from the gap, and how big. */
const HOLES: readonly [number, number, number][] = [[0.36, 0.9, 0.105], [0.2, 1.7, 0.06], [0.4, 1.75, 0.07],
  [0.3, 2.5, 0.12], [0.42, 3.2, 0.055],
  [0.14, 3.4, 0.07], [0.37, 3.95, 0.1], [0.22, 4.6, 0.05], [0.4, 4.9, 0.085], [0.24, 5.45, 0.075]]

function makeWheel(): Sink {
  const s = new Sink()
  const segs = 60
  const from = GAP / 2
  const sweep = 2 * Math.PI - GAP
  const n = RIM.map((_, i) => {
    const [a, b] = [RIM[Math.max(0, i - 1)]!, RIM[Math.min(RIM.length - 1, i + 1)]!]
    const l = Math.hypot(b.x - a.x, b.r - a.r) || 1
    return { x: (b.r - a.r) / l, r: (a.x - b.x) / l }
  })
  for (let k = 0; k < segs; k++)
    for (let i = 0; i < RIM.length - 1; i++) {
      const wax = Boolean(RIM[i]!.wax && RIM[i + 1]!.wax) || Boolean(RIM[i]!.wax) !== Boolean(RIM[i + 1]!.wax)
      const c = (q: number, j: number): void => {
        const p = RIM[q]!
        const a = from + (sweep * j) / segs
        const o = at(p.x, p.r, a)
        const m = at(n[q]!.x, n[q]!.r, a)
        const old = 0.94 + 0.06 * Math.sin(a * 7 + p.r * 9)
        const tint: RGB = wax ? mul(WAX, 0.96 + 0.06 * Math.sin(a * 5)) : mul(CHEESE, old)
        s.corner(o[0], o[1], o[2], m[0], m[1], m[2], tint, wax ? MADE.wax : MADE.cheese)
      }
      s.room(6)
      for (const [q, j] of [[i, k], [i + 1, k], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i, k + 1]] as const) c(q, j)
    }
  // The two cut sides, paler, down to the middle.
  for (const side of [-1, 1]) {
    const a = side * from
    const face: V3 = [0, -side * Math.sin(a), side * Math.cos(a)]
    for (let i = 0; i < RIM.length - 1; i++) {
      const [p, q] = [RIM[i]!, RIM[i + 1]!]
      s.room(3)
      for (const v of [at(0, 0.02, a), at(p.x, p.r, a), at(q.x, q.r, a)]) s.corner(v[0], v[1], v[2], face[0], face[1],
        face[2], INSIDE, MADE.cheese)
    }
    for (const [x, r, q] of [[0.1, 0.42, 0.06], [-0.12, 0.3, 0.05], [0.02, 0.2, 0.035],
      [-0.09, 0.5, 0.035]] as const) hole(s, at(x, r, a), face, q, [1, 0, 0])
  }
  for (const side of [-1, 1])
    HOLES.forEach(([r, a, q], i) => {
      const b = side > 0 ? a : a + 0.35 * Math.sin(i * 3)
      if (b > GAP / 2 + 0.2 && b < 2 * Math.PI - GAP / 2 - 0.2) hole(s, at(side * (H + 0.001), r, b), [side, 0, 0], q,
        [0, 1, 0])
    })
  // A few small ones on the shoulders, which is what shows from behind.
  for (let i = 0; i < 17; i++) {
    const a = 0.6 + i * 0.315
    const side = i % 2 ? 1 : -1
    const m = unit([side * 0.8, -Math.cos(a) * 0.6, -Math.sin(a) * 0.6])
    hole(s, at(side * (H - 0.045), R * 0.76 + 0.104, a), m, 0.022 + 0.011 * (i % 3), at(0, 1, a + Math.PI / 2))
  }
  return s
}

/** It should have been round. */
function makeCube(): Sink {
  const s = new Sink()
  const k = R * 0.92
  const face = (n: V3, u: V3, tint: RGB, made: number, half: number): void => {
    const v = cross(n, u)
    const P = (a: number, b: number): V3 => add(add(mul(n, n[0] ? H * 1.25 : k), mul(u, a * half)), mul(v, b * half))
    s.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n, tint, made)
  }
  for (const n of [[1, 0, 0], [-1, 0, 0]] as const) {
    face(n, [0, 1, 0], CHEESE, MADE.cheese, k)
    for (const [a, b, q] of [[0.24, 0.2, 0.13], [-0.25, 0.1, 0.09], [0.05, -0.28, 0.11], [-0.2, -0.32, 0.06],
      [-0.02, 0.36, 0.06]] as const)
      hole(s, [n[0] * H * 1.25, a, b], n, q, [0, 1, 0])
  }
  for (const n of [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
    const v = cross(n, [1, 0, 0])
    const wide = H * 1.25
    const P = (x: number, b: number, up = 0): V3 => add(add(mul(n, k + up), [x, 0, 0]), mul(v, b * k))
    s.quad(P(-wide, -1), P(wide, -1), P(wide, 1), P(-wide, 1), n, CHEESE, MADE.cheese)
    s.quad(P(-0.17, -1, 0.006), P(0.17, -1, 0.006), P(0.17, 1, 0.006), P(-0.17, 1, 0.006), n, WAX, MADE.wax)
    for (const [x, b, q] of [[0.32, 0.4, 0.06], [-0.3, -0.35, 0.075], [0.3, -0.6, 0.045],
      [-0.33, 0.65, 0.04]] as const) hole(s, P(x, b), n, q, [1, 0, 0])
  }
  return s
}

const once = (make: () => Sink): (() => Sink) => {
  let it: Sink | null = null
  return () => (it ??= make())
}
export const wheelPart = once(makeWheel)
export const cubePart = once(makeCube)
