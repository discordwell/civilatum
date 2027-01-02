import { add, cross, dot, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { rooted } from '../../foot'

// Shapes that nobody has made by hand: a skin over a grid of points, and stones, which break along their joints and are then rounded by a few thousand winters.

/** A number from 0 to 1 that changes softly from place to place, in all three directions. */
export function lump(x: number, y: number, z: number, seed = 0): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = soft(x - i), v = soft(y - j), w = soft(z - k)
  const a = Math.imul(i, 374761393), b = Math.imul(i + 1, 374761393), c = Math.imul(j, 668265263), d = Math.imul(j + 1, 668265263), e = Math.imul(k, 1274126177) ^ Math.imul(seed + 11, 974711), f = Math.imul(k + 1, 1274126177) ^ Math.imul(seed + 11, 974711)
  const p = stirred(a ^ c ^ e) * (1 - u) + stirred(b ^ c ^ e) * u, q = stirred(a ^ d ^ e) * (1 - u) + stirred(b ^ d ^ e) * u
  const r = stirred(a ^ c ^ f) * (1 - u) + stirred(b ^ c ^ f) * u, t = stirred(a ^ d ^ f) * (1 - u) + stirred(b ^ d ^ f) * u
  return (p * (1 - v) + q * v) * (1 - w) + (r * (1 - v) + t * v) * w
}
const soft = (t: number): number => t * t * (3 - 2 * t)
function stirred(n: number): number {
  const h = Math.imul(n ^ (n >>> 13), 1103515245)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
/** The same in three sizes, from -1 to 1. */
export const lumps = (p: V3, size: number, seed = 0): number => {
  const [x, y, z] = [p[0] / size, p[1] / size, p[2] / size]
  return (lump(x, y, z, seed) * 0.57 + lump(x * 2.1, y * 2.1, z * 2.1, seed + 1) * 0.29 + lump(x * 4.3, y * 4.3, z * 4.3, seed + 2) * 0.14) * 2 - 1
}

export type Tint = (p: V3, n: V3, i: number, j: number) => RGB
/** A skin over points, `wide` by `high` of them, row after row. It is seen from the side to which (along a row) x (along a column) looks; `turn`: from the other. `round`: a row ends where it begins.
 * `cols`, `rows`: only the pieces from so many on to so many; it looks the way it does with all the others, so nobody sees where one piece ends and the next begins. */
export interface Skin { turn?: boolean; round?: boolean; keep?: (i: number, j: number) => boolean; cols?: readonly [from: number, to: number]; rows?: readonly [from: number, to: number] }
export function skin(s: Sink, points: readonly V3[], wide: number, tint: RGB | Tint, stuff: number, { turn = false, round = false, keep, cols: [i0, i1] = [0, wide - 1], rows: [j0, j1] = [0, points.length / wide - 1] }: Skin = {}): void {
  const high = points.length / wide, n: V3[] = [], c: RGB[] = [], side = turn ? -1 : 1, across = i1 - i0 + 1
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const row = j * wide, a = round && i === 0 ? row + wide - 2 : row + Math.max(0, i - 1), b = round && i === wide - 1 ? row + 1 : row + Math.min(wide - 1, i + 1)
    const [u, v] = [sub(points[b]!, points[a]!), sub(points[Math.min(high - 1, j + 1) * wide + i]!, points[Math.max(0, j - 1) * wide + i]!)], up = mul(unit(cross(u, v)), side)
    n.push(up)
    c.push(typeof tint === 'function' ? tint(points[row + i]!, up, i, j) : tint)
  }
  for (let j = j0; j < j1; j++) {
    s.room(across * 6)
    for (let i = i0; i < i1; i++) {
      if (keep && !keep(i, j)) continue
      const q = [j * wide + i, j * wide + i + 1, (j + 1) * wide + i + 1, (j + 1) * wide + i], m = (j - j0) * across + i - i0, o = [m, m + 1, m + across + 1, m + across]
      for (const k of turn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const p = points[q[k]!]!, t = n[o[k]!]!; s.corner(p[0], p[1], p[2], t[0], t[1], t[2], c[o[k]!]!, stuff) }
    }
  }
}
/** Pieces of so many, from 0 to `all`. */
export const pieces = (all: number, each: number): (readonly [number, number])[] => Array.from({ length: Math.ceil(all / each) }, (_, k) => [k * each, Math.min(all, (k + 1) * each)] as const)

/** How a stone is cut: the planes it has broken along, how round its edges have become (small is rounder), and how rough it is. */
export interface Stone { seed: number; r: V3; /** So much deeper it goes on in the ground (foot.ts). */ root?: number; planes?: readonly (readonly [n: V3, at: number])[]; round?: number; rough?: number }
const dice = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const broken = (seed: number): readonly (readonly [V3, number])[] => Array.from({ length: 13 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 13, a = i * 2.4 + dice(seed + i) * 1.1, h = Math.sqrt(1 - y * y)
  return [unit([Math.cos(a) * h, y * 1.15 + 0.4 * (dice(seed + i * 3) - 0.5), Math.sin(a) * h]), 0.74 + 0.26 * dice(seed + i * 7)] as const
})
/** Where its skin is, looked at from its middle. */
export function shapeOf({ seed, r, root = 0, planes = broken(seed), round = 13, rough = 1 }: Stone): (d: V3) => V3 {
  const ways = planes.map(([n, at]) => [unit(n), at] as const)
  return (d) => {
    let sum = 0
    for (const [n, at] of ways) { const k = dot(d, n) / at; if (k > 0) sum += k ** round }
    const l = sum ** (-1 / round), p: V3 = [d[0] * l * r[0], d[1] * l * r[1], d[2] * l * r[2]], size = Math.max(r[0], r[1], r[2])
    // Dents and noses, and the layers it is made of, of which some have held better than others.
    const lies = p[1] * 0.95 + p[0] * 0.22 + p[2] * 0.19 + 0.3 * lumps(p, size * 0.8, seed + 5), bed = lump(lies * 1.7, seed, 0.5, seed + 9) - 0.5
    const by = rough * (0.085 * size * lumps(p, size * 0.75, seed) + Math.min(0.3, 0.05 * size) * bed * (1 - 0.8 * Math.abs(d[1])) + 0.05 * lumps(p, 0.9, seed + 3))
    return rooted(d, add(p, d, by), root)
  }
}
/** The stone, its middle in the origin, each of the six sides of a cube blown up in `n` by `n` pieces. */
export function stone(s: Sink, it: Stone, n: number, tint: RGB | Tint, stuff: number, o: V3 = [0, 0, 0]): void {
  const at = shapeOf(it)
  // Where two of the sides meet each had asked its own neighbours which way it looks there, and the two did not agree: a straight seam of light ran over the boulder (an art director, 2027-01-02). There both ask the same ones.
  const looks = (d: V3): V3 => { const a = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(d, a), e = 1.6 / n, off = (way: V3, k: number): V3 => at(unit(add(d, way, k))); return unit(cross(sub(off(a, e), off(a, -e)), sub(off(b, e), off(b, -e)))) }
  for (const [x, y, z] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, 1], [-1, 0, 0]]] as const) {
    // One row more on each side, so that it goes on round the edge as it does here.
    const points: V3[] = [], normals: V3[] = [], m = n + 3, grid: V3[] = []
    const dir = (u: number, v: number): V3 => unit([0, 1, 2].map((k) => x[k]! * 1 + y[k]! * Math.tan(u * 0.7854) + z[k]! * Math.tan(v * 0.7854)) as unknown as V3)
    for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) grid.push(at(dir((2 * i) / n - 1, (2 * j) / n - 1)))
    for (let j = 1; j <= n + 1; j++) for (let i = 1; i <= n + 1; i++) {
      const k = j * m + i, p = grid[k]!, rim = i === 1 || j === 1 || i === n + 1 || j === n + 1, out = rim ? looks(dir((2 * (i - 1)) / n - 1, (2 * (j - 1)) / n - 1)) : unit(cross(sub(grid[k + 1]!, grid[k - 1]!), sub(grid[k + m]!, grid[k - m]!)))
      points.push(add(o, p))
      normals.push(dot(out, p) < 0 ? mul(out, -1) : out)
    }
    s.room(n * n * 6)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const k of [0, 1, n + 2, 0, n + 2, n + 1]) {
      const q = j * (n + 1) + i + k, p = points[q]!, m = normals[q]!, c = typeof tint === 'function' ? tint(p, m, i, j) : tint
      s.corner(p[0], p[1], p[2], m[0], m[1], m[2], c, stuff)
    }
  }
}
