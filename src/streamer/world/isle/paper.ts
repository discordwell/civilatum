import { add, cross, dot, hex, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { spoken } from '../draw/said'
import { STUFF } from '../types'

// The paper on which somebody says, thinks or wants something. It is a thing out there like all others: as thick as a carton, with a soft brown rim, bent a little at its edge, in the light and the shade of where it is
// (draw/surface.ts `said`), and it throws a shadow on whoever stands behind it. A white plate with a black line had been the brightest thing in fourteen of forty pictures, and lay over his face (an art director, 2026-12-31).

export const PAPER = spoken(0xf1e3c4), RIM = spoken(0x8f6b4c)
const CUT = spoken(0xd9bd92)
/** How thick it is, of what is one metre across; and its rim, of half of that. */
const THICK = 0.06, SOFT = 0.04

/** From its middle to its edge: how far out, how far back, how much it looks outwards there, and of what colour it is. */
const ROUND: readonly (readonly [out: number, back: number, turned: number, c: RGB])[] = [[0.62, 0, 0.05, PAPER], [0.9, 0.012, 0.3, PAPER], [1 - SOFT, 0.03, 0.62, PAPER], [1, 0.07, 1.1, RIM]]

/** A round piece, `r` large, that looks along z. */
export function roundel(s: Sink, { o, x, y, z }: Frame, r: number, n = 44): void {
  const deep = THICK * 2 * r
  const at = (i: number, out: number, back: number): V3 => { const a = (i / n) * Math.PI * 2; return add(add(add(o, x, Math.cos(a) * out * r), y, Math.sin(a) * out * r), z, -back * r) }
  const looks = (i: number, by: number): V3 => { const a = (i / n) * Math.PI * 2; return unit(add(add(z, x, Math.cos(a) * by), y, Math.sin(a) * by)) }
  const corner = (p: V3, q: V3, c: RGB): void => s.corner(p[0], p[1], p[2], q[0], q[1], q[2], c, STUFF.flat)
  s.room(n * 27)
  for (let i = 0; i < n; i++) {
    const [first, , t0, c0] = ROUND[0]!
    corner(o, z, PAPER); corner(at(i, first, 0), looks(i, t0), c0); corner(at(i + 1, first, 0), looks(i + 1, t0), c0)
    for (let k = 1; k < ROUND.length; k++) {
      const [[a, ab, at_, ac], [b, bb, bt, bc]] = [ROUND[k - 1]!, ROUND[k]!]
      corner(at(i, a, ab), looks(i, at_), ac); corner(at(i, b, bb), looks(i, bt), bc); corner(at(i + 1, b, bb), looks(i + 1, bt), bc)
      corner(at(i, a, ab), looks(i, at_), ac); corner(at(i + 1, b, bb), looks(i + 1, bt), bc); corner(at(i + 1, a, ab), looks(i + 1, at_), ac)
    }
    // Its cut edge.
    const back = ROUND.at(-1)![1], [p, q] = [looks(i, 9), looks(i + 1, 9)]
    corner(at(i, 1, back), p, CUT); corner(at(i, 1, deep / r), p, CUT); corner(at(i + 1, 1, deep / r), q, CUT)
    corner(at(i, 1, back), p, CUT); corner(at(i + 1, 1, deep / r), q, CUT); corner(at(i + 1, 1, back), q, CUT)
  }
}

const WOOD = hex(0xe0b070), CORE = hex(0x9a6a3c)
/** So long is the stick from the middle of the paper, of half of how wide that is. */
const STICK = 1.85
/** The stick of an ice lolly, glued to its back. It goes towards the hand that holds it up, and `there`: as far as that. */
export function stick(s: Sink, f: Frame, r: number, hand: V3, there = false): void {
  if (r < 0.01) return
  const down = sub(hand, f.o), flat = sub(down, mul(f.z, dot(down, f.z))), way = unit(flat), long = there ? Math.max(STICK, Math.hypot(...flat) / r) : STICK, from = add(f.o, f.z, -THICK * 2.5 * r), wide = cross(f.z, way)
  for (const [thick, back, c] of [[0.1, 0, WOOD], [0.1, 0.05, CORE]] as const) {
    const o = add(from, f.z, -back * r), p = (u: number, v: number): V3 => add(add(o, way, u * r), wide, v * r)
    s.quad(p(0.3, -thick), p(0.3, thick), p(long, thick), p(long, -thick), f.z, c, STUFF.matt)
    s.room(24)
    // Round at its end.
    for (let i = 0; i < 8; i++) for (const a of [null, i / 8, (i + 1) / 8]) {
      const q = a === null ? p(long, 0) : p(long + Math.sin(a * Math.PI) * thick, Math.cos(a * Math.PI) * thick)
      s.corner(q[0], q[1], q[2], f.z[0], f.z[1], f.z[2], c, STUFF.matt)
    }
  }
}
const INK = hex(0x302035), PEN = 40
/** A question mark in one stroke of a thick felt pen, and a dot: round everywhere, for it is seen as large as he is. `high`: how high all of it is; its middle is the frame's. */
export function asks(s: Sink, { o, x, y, z }: Frame, high: number): void {
  const nib = 0.098 * high, at = (p: readonly [number, number], out: number): V3 => add(add(add(o, x, p[0] * high), y, p[1] * high), z, out)
  // Round over the top from the left to where it turns down, then down to its foot.
  const line = Array.from({ length: PEN + 1 }, (_, i): readonly [number, number] => {
    const u = i / PEN
    if (u < 0.72) { const a = 3.05 - (u / 0.72) * 3.75; return [0.215 * Math.cos(a), 0.2 + 0.2 * Math.sin(a)] }
    const v = (u - 0.72) / 0.28, [a, b, c, d] = [(1 - v) ** 3, 3 * v * (1 - v) ** 2, 3 * v * v * (1 - v), v ** 3]
    return [a * 0.1645 + b * 0.095 + c * 0.005 + d * 0.005, a * 0.0712 - b * 0.012 - c * 0.03 - d * 0.17]
  })
  const blot = (p: readonly [number, number], r: number): void => {
    const mid = at(p, 0)
    s.room(60)
    for (let i = 0; i < 20; i++) for (const q of [mid, ...[i, i + 1].map((k) => add(add(mid, x, Math.cos(k * 0.31416) * r), y, Math.sin(k * 0.31416) * r))]) s.corner(q[0], q[1], q[2], z[0], z[1], z[2], INK, STUFF.flat)
  }
  // The pen presses a little harder in the bend.
  const thick = (i: number): number => nib * (0.92 + 0.12 * Math.sin((i / PEN) * Math.PI))
  const side = (i: number): V3 => { const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(PEN, i + 1)]!], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return add(mul(x, (-(b[1] - a[1]) / l) * thick(i)), y, ((b[0] - a[0]) / l) * thick(i)) }
  for (let i = 0; i < PEN; i++) {
    const [p, q, u, v] = [at(line[i]!, 0), at(line[i + 1]!, 0), side(i), side(i + 1)]
    s.quad(add(p, u, 1), add(p, u, -1), add(q, v, -1), add(q, v, 1), z, INK, STUFF.flat)
  }
  blot(line[0]!, thick(0))
  blot(line[PEN]!, thick(PEN))
  blot([0.02, -0.4], nib * 1.12)
}
/** Tipped a little to one side, as a hand holds it. */
export const tipped = ({ o, x, y, z }: Frame, by: number): Frame => {
  const [c, n] = [Math.cos(by), Math.sin(by)]
  return { o, x: add(mul(x, c), y, n), y: add(mul(y, c), x, -n), z }
}

/** Where its tail goes, in the sheet's own measure: its tip, and where it leaves the edge, half as wide there as `half`; `beside`: out of its left or right side, else out of the upper or lower one. */
export interface Tail { tip: readonly [number, number]; root: number; half: number; beside: boolean }
const CORNER = 5
/** A whole sheet with round corners: `a` and `b` are half of what is written on it, `q` how far its edge is from that, `rim` how broad its line. Its tail is of the same piece. */
export function sheet(s: Sink, { o, x, y, z }: Frame, a: number, b: number, q: number, rim: number, tail: Tail | null): void {
  const at = (u: number, v: number, back: number): V3 => add(add(add(o, x, u), y, v), z, -back)
  const corner = (p: V3, n: V3, c: RGB): void => s.corner(p[0], p[1], p[2], n[0], n[1], n[2], c, STUFF.flat)
  /** One layer: its middle looks straight on, its edge a little outwards. */
  const layer = (grow: number, back: number, c: RGB, [dx, dy]: readonly [number, number] = [0, 0], turned = 0): void => {
    const edge: [V3, V3][] = []
    for (const [i, [su, sv]] of ([[1, 1], [-1, 1], [-1, -1], [1, -1]] as const).entries()) for (let k = 0; k <= CORNER; k++) {
      const w = (i + k / CORNER) * Math.PI / 2, [cu, cv] = [Math.cos(w), Math.sin(w)]
      edge.push([at(su * a + cu * (q + grow) + dx, sv * b + cv * (q + grow) + dy, back), unit(add(add(z, x, cu * turned), y, cv * turned))])
    }
    s.room(3 * edge.length + 3)
    const mid = at(dx, dy, back)
    for (let i = 0; i < edge.length; i++) {
      const [p, n] = edge[i]!, [r, m] = edge[(i + 1) % edge.length]!
      corner(mid, z, c); corner(p, n, c); corner(r, m, c)
    }
    if (!tail) return
    // It begins well inside of the edge, so that nothing is to be seen of where.
    const { tip: [tu, tv], root, half, beside } = tail, way = Math.sign(beside ? tu : tv), w = half + grow, from = (beside ? a : b) * way
    const [p, r] = beside ? [at(from + dx, root - w + dy, back), at(from + dx, root + w + dy, back)] : [at(root - w + dx, from + dy, back), at(root + w + dx, from + dy, back)]
    const l = Math.hypot(tu - (beside ? from : root), tv - (beside ? root : from)) || 1, on = (grow * 2.2) / l
    const e = at(tu + (tu - (beside ? from : root)) * on + dx, tv + (tv - (beside ? root : from)) * on + dy, back)
    for (const v of [p, r, e]) corner(v, z, c)
  }
  // How thick it is one sees below and to one side; then its rim; then the paper.
  layer(rim * 0.8, rim * 1.6, CUT, [rim * 0.5, -rim * 1.5])
  layer(rim, rim * 0.8, RIM)
  layer(0, 0, PAPER, undefined, 0.35)
}
const TAPE = spoken(0xdcb35c), TORN = 5
/** A strip of packing tape over the upper left corner of such a sheet, `size` wide: somebody has stuck it up there in passing. */
export function taped(s: Sink, f: Frame, a: number, b: number, q: number, size: number): void {
  const o = add(add(add(f.o, f.x, -a - q * 0.1), f.y, b + q * 0.12), f.z, size * 0.12), [c, n] = [Math.cos(0.62), Math.sin(0.62)], along = add(mul(f.x, c), f.y, n), over = add(mul(f.y, c), f.x, -n)
  const p = (u: number, v: number): V3 => add(add(o, along, u * size), over, v * size)
  // Its two ends are torn, each tooth another length.
  const end = (k: number, side: number): number => side * (1.15 + 0.14 * (k % 2) + 0.05 * Math.sin(k * 2.7 + side))
  for (let k = 0; k < TORN; k++) {
    const [v, w] = [k / TORN - 0.5, (k + 1) / TORN - 0.5]
    s.quad(p(end(k, -1), v), p(end(k, 1), v), p(end(k + 1, 1), w), p(end(k + 1, -1), w), f.z, TAPE, STUFF.flat)
  }
}
