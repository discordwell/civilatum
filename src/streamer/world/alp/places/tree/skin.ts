import type { V3 } from './plan'

// Makes a skin over something that is only said by how far a point is from it: so what grows together has no seam (trunk, roots, limbs). A net of cubes; where the surface goes through one it has a corner, and four neighbours make a square of it.
// Only cubes near the surface are ever looked at.

export type Far = (x: number, y: number, z: number) => number
export interface Skin { at: Float32Array; n: number; /** Three corners for each triangle. */ order: Uint32Array; many: number }

/** Cubes to a side of a block, that is looked at first as one. */
const BLOCK = 4

export function* skin(far: Far, low: V3, high: V3, cell: number): Generator<void, Skin> {
  const [nx, ny, nz] = [0, 1, 2].map((a) => Math.ceil((high[a]! - low[a]!) / cell / BLOCK) * BLOCK + 1) as [number, number, number]
  const d = new Float32Array(nx * ny * nz).fill(NaN), who = new Int32Array(nx * ny * nz).fill(-1), at: number[] = [], order: number[] = [], busy: number[] = []
  const id = (i: number, j: number, k: number): number => (k * ny + j) * nx + i
  const value = (i: number, j: number, k: number): number => {
    const o = id(i, j, k), v = d[o]!
    return v === v ? v : (d[o] = far(low[0] + i * cell, low[1] + j * cell, low[2] + k * cell))
  }
  const reach = BLOCK * cell * 0.87 * 1.25
  let work = 0
  for (let k = 0; k < nz - 1; k += BLOCK) for (let j = 0; j < ny - 1; j += BLOCK) for (let i = 0; i < nx - 1; i += BLOCK) {
    const h = BLOCK / 2, m = far(low[0] + (i + h) * cell, low[1] + (j + h) * cell, low[2] + (k + h) * cell)
    if (Math.abs(m) < reach) busy.push(i, j, k)
    if (++work % 200 === 0) yield
  }
  const v = new Float64Array(8)
  // A corner in each cube the surface goes through: the middle of where it cuts its edges.
  for (let b = 0; b < busy.length; b += 3) {
    for (let c = 0; c < BLOCK ** 3; c++) {
      const i = busy[b]! + (c % BLOCK), j = busy[b + 1]! + ((c >> 2) % BLOCK), k = busy[b + 2]! + (c >> 4)
      let below = 0
      for (let q = 0; q < 8; q++) { const w = value(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)); v[q] = w; if (w < 0) below++ }
      if (!below || below === 8) continue
      let [x, y, z, n] = [0, 0, 0, 0]
      for (let q = 0; q < 8; q++) for (let a = 0; a < 3; a++) {
        const p = q | (1 << a)
        if (p === q || v[q]! < 0 === v[p]! < 0) continue
        const u = v[q]! / (v[q]! - v[p]!)
        x += (q & 1) + (a === 0 ? u : 0); y += ((q >> 1) & 1) + (a === 1 ? u : 0); z += (q >> 2) + (a === 2 ? u : 0)
        n++
      }
      who[id(i, j, k)] = at.length / 3
      at.push(low[0] + (i + x / n) * cell, low[1] + (j + y / n) * cell, low[2] + (k + z / n) * cell)
    }
    if (b % 21 === 0) yield
  }
  // Round each edge that it cuts stand four of them.
  for (let b = 0; b < busy.length; b += 3) {
    for (let c = 0; c < BLOCK ** 3; c++) {
      const i = busy[b]! + (c % BLOCK), j = busy[b + 1]! + ((c >> 2) % BLOCK), k = busy[b + 2]! + (c >> 4)
      if (who[id(i, j, k)]! < 0 || !i || !j || !k) continue
      const o = value(i, j, k) < 0
      for (let a = 0; a < 3; a++) {
        if (o === value(i + +(a === 0), j + +(a === 1), k + +(a === 2)) < 0) continue
        const [p, q] = [(a + 1) % 3, (a + 2) % 3], to = (u: number, v: number): number => who[id(i - +(p === 0) * u - +(q === 0) * v, j - +(p === 1) * u - +(q === 1) * v, k - +(p === 2) * u - +(q === 2) * v)]!
        const s = [to(0, 0), to(1, 0), to(1, 1), to(0, 1)]
        if (s.some((n) => n < 0)) continue
        if (o) order.push(s[0]!, s[1]!, s[2]!, s[0]!, s[2]!, s[3]!)
        else order.push(s[0]!, s[2]!, s[1]!, s[0]!, s[3]!, s[2]!)
      }
    }
    if (b % 150 === 0) yield
  }
  return { at: Float32Array.from(at), n: at.length / 3, order: Uint32Array.from(order), many: order.length / 3 }
}

/** Two that grow into one another over `k` metres; and what is left of the first where the second has been taken out, its edge as soft. */
export const joined = (a: number, b: number, k: number): number => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
export const without = (a: number, b: number, k: number): number => -joined(-a, b, k)
export const both = (a: number, b: number, k: number): number => -joined(-a, -b, k)
