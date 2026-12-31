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
/** The stick of an ice lolly, glued to its back. It goes down to the hand that holds it up. */
export function stick(s: Sink, f: Frame, r: number, hand: V3): void {
  const down = sub(hand, f.o), way = unit(sub(down, mul(f.z, dot(down, f.z)))), from = add(f.o, f.z, -THICK * 2.5 * r), wide = cross(f.z, way)
  for (const [thick, back, c] of [[0.1, 0, WOOD], [0.1, 0.05, CORE]] as const) {
    const o = add(from, f.z, -back * r), p = (u: number, v: number): V3 => add(add(o, way, u * r), wide, v * r)
    s.quad(p(0.3, -thick), p(0.3, thick), p(STICK, thick), p(STICK, -thick), f.z, c, STUFF.matt)
    s.room(24)
    // Round at its end.
    for (let i = 0; i < 8; i++) for (const a of [null, i / 8, (i + 1) / 8]) {
      const q = a === null ? p(STICK, 0) : p(STICK + Math.sin(a * Math.PI) * thick, Math.cos(a * Math.PI) * thick)
      s.corner(q[0], q[1], q[2], f.z[0], f.z[1], f.z[2], c, STUFF.matt)
    }
  }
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
