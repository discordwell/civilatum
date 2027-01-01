// Smooth hills and valleys that fit at their ends, in three sizes: the tile `blots` of the painter (draw/marks.ts), for everything that must not look even. The wind in the grass is made of it too (draw/alp/glsl.ts, `blown`), and whoever wants to hear that asks here.

export const rolling = (seed: number): (() => number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const N = [4, 9, 23] as const
const kept: ((u: number, v: number) => number)[] = []
/** The `k`th of them: over a tile of one by one, about a half on the whole. */
export function blot(k: 0 | 1 | 2): (u: number, v: number) => number {
  if (kept[k]) return kept[k]
  // For each a coarse one and one twice as fine.
  const n = N[k], [wide, fine] = [n, n * 2].map((m) => Array.from({ length: m * m }, rolling(m * 77 + k))) as [number[], number[]]
  const at = (g: number[], n: number, x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const u = x - xi, v = y - yi
    const [a, b] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]
    const p = (i: number, j: number) => g[((j % n) + n) % n * n + ((i % n) + n) % n]!
    return (p(xi, yi) * (1 - a) + p(xi + 1, yi) * a) * (1 - b) + (p(xi, yi + 1) * (1 - a) + p(xi + 1, yi + 1) * a) * b
  }
  return (kept[k] = (u, v) => at(wide, n, u * n, v * n) * 0.68 + at(fine, n * 2, u * n * 2, v * n * 2) * 0.32)
}
