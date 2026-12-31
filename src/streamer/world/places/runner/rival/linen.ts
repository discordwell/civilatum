import { FLOATS, hex, mix3, Sink, unit } from '../../../../deadwatch/ending/mesh'
import { write } from '../../../signs'
import { triangles, type P2 } from '../../../signs/cut'
import { STUFF, type RGB, type V3 } from '../../../types'

// What hangs on the line behind the rug, each piece made once: flat, x to the right, and y down from the rope is below 0.

const INK = hex(0x241a30), CREAM = hex(0xfff3dc), KRAFT = hex(0xe0ab70), LINEN = hex(0xfff8ea)
const HEELS = [0xd8452f, 0x2f7f8a, 0xf0a92e, 0x2f6ea8, 0x4d8f56].map(hex)

/** Which way linen looks, from either side: the sun stands behind it, and comes through. */
const LIT: V3 = unit([0.25, 0.5, -0.8])
/** Flat pieces, seen from both sides: x to the right, y down from the rope is below 0. */
function sheet(s: Sink, line: readonly P2[], c: RGB, z = 0, stuff: number = STUFF.matt): void {
  const all = triangles(line)
  s.room(all.length * 2)
  for (const side of [1, -1]) for (let i = 0; i < all.length; i += 3) for (const k of side > 0 ? [0, 1, 2] : [0, 2, 1]) s.corner(all[i + k]![0], all[i + k]![1], z * side, ...LIT, c, stuff)
}
/** The same words on both sides. All of them can be read at once: they are one time, and not four boards that wait for their turn (draw/reading.ts). */
function words(s: Sink, text: string, x: number, y: number, high: number, wide: number, z = 0.02, sides: readonly (1 | -1)[] = [1, -1]): void {
  for (const side of sides) write(s, { o: [x, y, z * side], x: [side, 0, 0], y: [0, 1, 0], z: [0, 0, side] }, text, { high, wide, lines: 1, middle: true, fat: 1.05, colour: INK, seed: text.length * 7 + text.charCodeAt(0), stuff: STUFF.flat })
}
/** Down the front of the leg, round the heel, along the sole, round the toe and up again: hung up by its cuff. */
const SOCK: readonly P2[] = [[-0.58, 0], [-0.56, -1.5], [-0.63, -1.82], [-0.57, -2.12], [-0.36, -2.33], [0.02, -2.38], [0.72, -2.34], [1.16, -2.3], [1.38, -2.14], [1.44, -1.94], [1.36, -1.73], [1.14, -1.6], [0.82, -1.54], [0.64, -1.4], [0.58, -1.15], [0.58, 0]]
const HEEL: readonly P2[] = [[-0.57, -1.52], [-0.63, -1.82], [-0.57, -2.12], [-0.36, -2.33], [0.02, -2.38], [-0.06, -2.05], [-0.26, -1.72]], TOE: readonly P2[] = [[0.98, -2.32], [1.16, -2.3], [1.38, -2.14], [1.44, -1.94], [1.36, -1.73], [1.14, -1.6], [0.98, -1.57], [1.06, -1.95]]
const band = (from: number, to: number, w: number): P2[] => [[-w, from], [-w, to], [w, to], [w, from]]
/** So much larger the socks are where they have the line to themselves. */
export const BIG = 1.2
const heelOf = (figure: string, i: number): RGB => HEELS[(i * 2 + figure.charCodeAt(0)) % HEELS.length]!
/** With a heel and a toe of another colour, and two rings. */
export function sock(s: Sink, figure: string, i: number): void {
  const c = heelOf(figure, i)
  sheet(s, SOCK, CREAM)
  for (const line of [HEEL, TOE, band(0.03, -0.17, 0.6), band(-0.25, -0.33, 0.585)]) sheet(s, line, c, 0.012)
  words(s, figure, 0, -0.98, 1.16, 1.06)
}
/** That of a child, for the point. */
export function little(s: Sink): void {
  sheet(s, SOCK.map(([x, y]): P2 => [x * 0.42, y * 0.42]), CREAM)
  for (const line of [HEEL, TOE, band(0.03, -0.2, 0.6)]) sheet(s, line.map(([x, y]): P2 => [x * 0.42, y * 0.42]), HEELS[0]!, 0.012)
  sheet(s, circle(0, -0.52, 0.16), INK, 0.02)
}
const circle = (x: number, y: number, r: number): P2[] => Array.from({ length: 12 }, (_, i): P2 => [x + Math.cos((i / 12) * 2 * Math.PI) * r, y + Math.sin((i / 12) * 2 * Math.PI) * r])
/** What he has done best; and what he has done better now, struck out. */
export function towel(s: Sink, text: string, struck: boolean): void {
  const w = 1.4, h = 1.8
  sheet(s, [[-w, 0], [-w, -h], [w, -h], [w, 0]], LINEN)
  for (const y of [-0.16, -0.27, -h + 0.34, -h + 0.23]) sheet(s, [[-w, y + 0.035], [-w, y - 0.035], [w, y - 0.035], [w, y + 0.035]], HEELS[1]!, 0.012)
  words(s, text, 0, -h / 2, 0.92, w * 1.8)
  if (struck) sheet(s, [[-1.25, -h / 2 - 0.3], [1.25, -h / 2 + 0.16], [1.25, -h / 2 + 0.33], [-1.25, -h / 2 - 0.13]], HEELS[0]!, 0.03)
}
/** Torn off a box. */
export function board(s: Sink, text: string): void {
  const w = 1.9, h = 1.85
  sheet(s, [[-w, 0], [-w + 0.05, -h + 0.1], [-w + 0.6, -h], [-0.3, -h + 0.07], [0.5, -h - 0.04], [w, -h + 0.06], [w - 0.04, -0.9], [w, -0.02], [0.6, 0.04]], KRAFT, 0.03, STUFF.card)
  words(s, text, 0, -h / 2, 1.4, w * 1.86, 0.05)
}

const made = new Map<string, Sink>()
/** Each piece is made once. */
export const piece = (key: string, make: (s: Sink) => void): Sink => {
  let it = made.get(key)
  if (!it) {
    if (made.size > 40) made.clear()
    made.set(key, (it = new Sink()))
    make(it)
  }
  return it
}

const inside = (line: readonly P2[], x: number, y: number): boolean => { let is = false; for (let i = 0, j = line.length - 1; i < line.length; j = i++) { const [a, b] = [line[i]!, line[j]!]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) is = !is } return is }
/** From where to where it goes at a height. */
function across(y: number): readonly [number, number] {
  const cuts = SOCK.flatMap((a, i) => { const b = SOCK[(i + 1) % SOCK.length]!; return a[1] > y !== b[1] > y ? [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1])] : [] })
  return [Math.min(...cuts), Math.max(...cuts)]
}
const ROWS = 24, COLS = 8, DEEP = 2.36
/** The same in triangles with no side longer than a fifth of a metre: the strokes of a figure are long, and bent round something their middles would sink into it. */
function small(s: Sink, it: Sink): void {
  const cuts = (a: V3, b: V3, c: V3, i: number): void => {
    const [ab, bc, ca] = [[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(p![0] - q![0], p![1] - q![1])) as [number, number, number], most = Math.max(ab, bc, ca), mid = (p: V3, q: V3): V3 => mix3(p, q, 0.5)
    if (most > 0.2) {
      const [p, q, r] = most === ab ? [a, b, c] : most === bc ? [b, c, a] : [c, a, b], m = mid(p, q)
      cuts(p, m, r, i)
      return cuts(m, q, r, i)
    }
    s.room(3)
    for (const v of [a, b, c]) s.corner(v[0], v[1], v[2], 0, 0, 1, [it.data[i + 6]!, it.data[i + 7]!, it.data[i + 8]!], it.data[i + 9]!)
  }
  const at = (i: number): V3 => [it.data[i]!, it.data[i + 1]!, it.data[i + 2]!]
  for (let i = 0; i < it.n; i += FLOATS * 3) cuts(at(i), at(i + FLOATS), at(i + FLOATS * 2), i)
}
/** The same sock in small pieces, so that it can lie round something. */
export const soft = (figure: string, i: number): Sink => piece(`soft ${figure}${i}`, (s) => {
  const c = heelOf(figure, i), p = (r: number, k: number): V3 => { const y = -0.01 - (DEEP * r) / ROWS, [a, b] = across(y); return [a + ((b - a) * k) / COLS, y, 0] }
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
    const q = [p(r, k), p(r + 1, k), p(r + 1, k + 1), p(r, k + 1)] as const, [x, y] = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]
    s.quad(...q, [0, 0, 1], y > -0.17 || (y < -0.23 && y > -0.36) || x > 1 || inside(HEEL, x, y) ? c : CREAM, STUFF.cloth)
  }
  const pen = new Sink()
  words(pen, figure, 0, -0.98, 1.16, 1.06, 0.04, [1])
  small(s, pen)
})
/** Bends a flat piece: `to` says where a point of it is, `out` in front of it, and which way it looks there. */
export function bends(s: Sink, it: Sink, to: (x: number, y: number, out: number) => { at: V3; n: V3 }): void {
  s.room(it.n / FLOATS)
  for (let i = 0; i < it.n; i += FLOATS) {
    const d = it.data, { at, n } = to(d[i]!, d[i + 1]!, d[i + 2]!)
    s.corner(at[0], at[1], at[2], n[0], n[1], n[2], [d[i + 6]!, d[i + 7]!, d[i + 8]!], d[i + 9]!)
  }
}
