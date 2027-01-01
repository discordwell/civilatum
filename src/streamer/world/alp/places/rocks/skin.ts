import { add, cross, dot, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'

// Shapes that nobody has made by hand: a skin over a grid of points, and stones, which break along their joints and are then rounded by a few thousand winters.

/** A number from 0 to 1 that changes softly from place to place, in all three directions. */
export function lump(x: number, y: number, z: number, seed = 0): number {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)], soft = (t: number): number => t * t * (3 - 2 * t), [u, v, w] = [soft(x - i), soft(y - j), soft(z - k)]
  const at = (a: number, b: number, c: number): number => {
    let h = Math.imul(i + a, 374761393) ^ Math.imul(j + b, 668265263) ^ Math.imul(k + c, 1274126177) ^ Math.imul(seed + 11, 974711)
    h = Math.imul(h ^ (h >>> 13), 1103515245)
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296
  }
  const line = (b: number, c: number): number => at(0, b, c) * (1 - u) + at(1, b, c) * u
  return (line(0, 0) * (1 - v) + line(1, 0) * v) * (1 - w) + (line(0, 1) * (1 - v) + line(1, 1) * v) * w
}
/** The same in three sizes, from -1 to 1. */
export const lumps = (p: V3, size: number, seed = 0): number => {
  const [x, y, z] = [p[0] / size, p[1] / size, p[2] / size]
  return (lump(x, y, z, seed) * 0.57 + lump(x * 2.1, y * 2.1, z * 2.1, seed + 1) * 0.29 + lump(x * 4.3, y * 4.3, z * 4.3, seed + 2) * 0.14) * 2 - 1
}

export type Tint = (p: V3, n: V3, i: number, j: number) => RGB
/** A skin over points, `wide` by `high` of them, row after row. It is seen from the side to which (along a row) x (along a column) looks; `turn`: from the other. `round`: a row ends where it begins. */
export function skin(s: Sink, points: readonly V3[], wide: number, tint: RGB | Tint, stuff: number, { turn = false, round = false, keep }: { turn?: boolean; round?: boolean; keep?: (i: number, j: number) => boolean } = {}): void {
  const high = points.length / wide, n: V3[] = [], c: RGB[] = [], side = turn ? -1 : 1
  for (let j = 0; j < high; j++) for (let i = 0; i < wide; i++) {
    const row = j * wide, a = round && i === 0 ? row + wide - 2 : row + Math.max(0, i - 1), b = round && i === wide - 1 ? row + 1 : row + Math.min(wide - 1, i + 1)
    const [u, v] = [sub(points[b]!, points[a]!), sub(points[Math.min(high - 1, j + 1) * wide + i]!, points[Math.max(0, j - 1) * wide + i]!)], up = mul(unit(cross(u, v)), side)
    n.push(up)
    c.push(typeof tint === 'function' ? tint(points[row + i]!, up, i, j) : tint)
  }
  for (let j = 0; j < high - 1; j++) {
    s.room(wide * 6)
    for (let i = 0; i < wide - 1; i++) {
      if (keep && !keep(i, j)) continue
      const q = [j * wide + i, j * wide + i + 1, (j + 1) * wide + i + 1, (j + 1) * wide + i]
      for (const k of turn ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) { const p = points[q[k]!]!, m = n[q[k]!]!; s.corner(p[0], p[1], p[2], m[0], m[1], m[2], c[q[k]!]!, stuff) }
    }
  }
}

/** How a stone is cut: the planes it has broken along, how round its edges have become (small is rounder), and how rough it is. */
export interface Stone { seed: number; r: V3; planes?: readonly (readonly [n: V3, at: number])[]; round?: number; rough?: number }
const dice = (n: number): number => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
const broken = (seed: number): readonly (readonly [V3, number])[] => Array.from({ length: 13 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 13, a = i * 2.4 + dice(seed + i) * 1.1, h = Math.sqrt(1 - y * y)
  return [unit([Math.cos(a) * h, y * 1.15 + 0.4 * (dice(seed + i * 3) - 0.5), Math.sin(a) * h]), 0.74 + 0.26 * dice(seed + i * 7)] as const
})
/** Where its skin is, looked at from its middle. */
export function shapeOf({ seed, r, planes = broken(seed), round = 13, rough = 1 }: Stone): (d: V3) => V3 {
  const ways = planes.map(([n, at]) => [unit(n), at] as const)
  return (d) => {
    let sum = 0
    for (const [n, at] of ways) { const k = dot(d, n) / at; if (k > 0) sum += k ** round }
    const l = sum ** (-1 / round), p: V3 = [d[0] * l * r[0], d[1] * l * r[1], d[2] * l * r[2]], size = Math.max(r[0], r[1], r[2])
    // Dents and noses, and the layers it is made of, of which some have held better than others.
    const lies = p[1] * 0.95 + p[0] * 0.22 + p[2] * 0.19 + 0.3 * lumps(p, size * 0.8, seed + 5), bed = lump(lies * 1.7, seed, 0.5, seed + 9) - 0.5
    const by = rough * (0.085 * size * lumps(p, size * 0.75, seed) + Math.min(0.3, 0.05 * size) * bed * (1 - 0.8 * Math.abs(d[1])) + 0.05 * lumps(p, 0.9, seed + 3))
    return add(p, d, by)
  }
}
/** The stone, its middle in the origin, each of the six sides of a cube blown up in `n` by `n` pieces. */
export function stone(s: Sink, it: Stone, n: number, tint: RGB | Tint, stuff: number, o: V3 = [0, 0, 0]): void {
  const at = shapeOf(it)
  for (const [x, y, z] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [1, 0, 0], [0, -1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [0, 0, 1], [-1, 0, 0]]] as const) {
    const points: V3[] = [], normals: V3[] = [], e = 0.6 / n
    const dir = (u: number, v: number): V3 => unit([0, 1, 2].map((k) => x[k]! * 1 + y[k]! * Math.tan(u * 0.7854) + z[k]! * Math.tan(v * 0.7854)) as unknown as V3)
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const [u, v] = [(2 * i) / n - 1, (2 * j) / n - 1]
      const p = at(dir(u, v)), m = unit(cross(sub(at(dir(u + e, v)), at(dir(u - e, v))), sub(at(dir(u, v + e)), at(dir(u, v - e)))))
      points.push(add(o, p))
      normals.push(dot(m, p) < 0 ? mul(m, -1) : m)
    }
    s.room(n * n * 6)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (const k of [0, 1, n + 2, 0, n + 2, n + 1]) {
      const q = j * (n + 1) + i + k, p = points[q]!, m = normals[q]!, c = typeof tint === 'function' ? tint(p, m, i, j) : tint
      s.corner(p[0], p[1], p[2], m[0], m[1], m[2], c, stuff)
    }
  }
}
