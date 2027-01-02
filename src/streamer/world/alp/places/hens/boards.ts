import { add, clamp, cross, dice, mix3, mul, sub, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'
import { ALP } from '../../stuff'
import { cap, CUT, GREY, outwards, paler, place, SILVER } from '../hut/timber'

// Boards that somebody painted red, once. Where the rain runs down them, at their feet and along their edges the paint has gone, and the wood under it is silver.

/** Nobody has ever painted it on the inside, and the sun has never been there. */
const INSIDE: RGB = [0.5, 0.39, 0.27]
const RED: RGB = [0.4, 0.105, 0.07], FADED: RGB = [0.5, 0.2, 0.145]

export interface Board {
  /** Half of its length, thickness and width. */
  half: V3
  seed: number
  /** How much of its paint is left, 0 to 1; left out, it never had any. */
  red?: number
  c?: RGB
  /** One of its ends is worn more than the other: the one at -x. */
  foot?: number
  /** Points along it and across it. */
  every?: number
  across?: number
  /** How far its ends are from straight, and how far it has bent up at its edges. */
  ragged?: number
  cup?: number
  /** Out in the weather and trodden every day it looks as a beam does. */
  stuff?: number
}
/** As `skin` of the hut's timber, but each corner has its own colour, and one runs into the next. */
export function tinted(s: Sink, rows: readonly (readonly V3[])[], tone: (i: number, k: number) => RGB, stuff: number, closed = true): void {
  const n = rows.length, m = rows[0]!.length, cols = closed ? m : m - 1, normal = new Float64Array(n * m * 3), tint = rows.map((r, i) => r.map((_, k) => tone(i, k)))
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < cols; k++) {
    const k1 = (k + 1) % m, [a, b, d, e] = [rows[i]![k]!, rows[i]![k1]!, rows[i + 1]![k1]!, rows[i + 1]![k]!], v = cross(sub(d, a), sub(e, b))
    for (const at of [i * m + k, i * m + k1, (i + 1) * m + k1, (i + 1) * m + k]) for (let c = 0; c < 3; c++) normal[at * 3 + c] += v[c]!
  }
  s.room((n - 1) * m * 6)
  const out = closed ? outwards(rows, normal) : 1
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < cols; k++) {
    const k1 = (k + 1) % m
    for (const [q, j] of [[i, k], [i, k1], [i + 1, k1], [i, k], [i + 1, k1], [i + 1, k]] as const) { const at = (q * m + j) * 3, o = (Math.hypot(normal[at]!, normal[at + 1]!, normal[at + 2]!) || 1) * out, p = rows[q]![j]!; s.corner(p[0], p[1], p[2], normal[at]! / o, normal[at + 1]! / o, normal[at + 2]! / o, tint[q]![j]!, stuff) }
  }
}
/** A sawn board that lies along x in its frame, y out of it. */
export function board(s: Sink, f: Frame, { half: [l, h, w], seed, red = 0, c = SILVER, foot = 0, every = 1.5, across = 4, ragged = 0.12, cup = 0.05, stuff = ALP.board }: Board): void {
  const n = Math.max(1, Math.round((l * 2) / every)), m = across, rows: V3[][] = []
  for (let i = 0; i <= n; i++) {
    const x = ((i / n) * 2 - 1) * l, end = i === 0 || i === n, wave = 0.05 * hills(x / 7, seed * 1.7, 5), side = 0.05 * hills(x / 3.3, seed * 2.3, 6), row: V3[] = []
    const at = (z: number, y: number, k: number): V3 => [x + (end ? ragged * (dice(seed * 5 + i + k) - 0.5) : 0), y + wave + cup * (z / w) ** 2, z + side]
    // Its face from one edge to the other, those a little worn off, and back underneath.
    for (let k = 0; k <= m; k++) { const u = 1 - (2 * k) / m, worn = k === 0 || k === m; row.push(at(u * w * (worn ? 1 : 0.985), h - (worn ? 0.05 : 0) + 0.025 * hills(x / 1.3 + k * 9, seed + k, 7), k)) }
    row.push(at(-w, -h, m + 1), at(w, -h, m + 2))
    rows.push(row.map((p) => place(f, p)))
  }
  const own = 0.86 + 0.28 * dice(seed + 2), wood = paler(mix3(c, GREY, 0.7 * dice(seed + 4)), own), paint = paler(mix3(RED, FADED, dice(seed + 6)), 0.85 + 0.3 * dice(seed + 8))
  /** How much of the paint is left at a point: it has come off in tongues that run along the grain. */
  const left = (x: number, z: number): number => {
    if (!red) return 0
    const low = foot * clamp((-l + 3.4 - x) / 3.4), edge = 0.3 * clamp((Math.abs(z) / w - 0.8) / 0.2)
    return clamp((hills(x * 0.3 + seed * 3.1, z * 1.1 + seed, 8) * 0.7 + hills(x * 0.9 + seed, z * 2.3, 9) * 0.45 + red * 2 - 1 - edge - low * 1.4) * 3.2)
  }
  const tone = (i: number, k: number): RGB => {
    const x = ((i / n) * 2 - 1) * l, z = k > m ? (k === m + 1 ? -w : w) : (1 - (2 * k) / m) * w, bare = paler(k > m && red ? INSIDE : wood, (k > m ? 0.8 : 1) + 0.1 * hills(x * 0.7 + seed, z * 2, 3))
    return k > m ? bare : mix3(bare, paint, left(x, z))
  }
  tinted(s, rows, tone, stuff)
  const cut = mix3(wood, CUT, 0.4)
  cap(s, [...rows[0]!].reverse(), mul(f.x, -1), cut, ALP.cut)
  cap(s, rows[n]!, f.x, cut, ALP.cut)
}
/** Two heads of nails, a little rusty, where a board is fixed: at `x` along it. */
export function nails(s: Sink, f: Frame, x: number, y: number, w: number, seed: number): void {
  for (const k of [-0.55, 0.5]) {
    const o = place(f, [x + 0.12 * (dice(seed + k) - 0.5), y + 0.035, k * w]), r = 0.085
    s.room(18)
    for (let i = 0; i < 6; i++) {
      const [a, b] = [i, i + 1].map((j) => (j / 6) * Math.PI * 2) as [number, number]
      for (const p of [add(o, f.y, 0.03), add(add(o, f.x, Math.cos(b) * r), f.z, Math.sin(b) * -r), add(add(o, f.x, Math.cos(a) * r), f.z, Math.sin(a) * -r)]) s.corner(p[0], p[1], p[2], f.y[0], f.y[1], f.y[2], RUST, ALP.iron)
    }
  }
}
const RUST: RGB = [0.2, 0.1, 0.065]
