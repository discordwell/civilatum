import type { Contact, Ground, Land, Solid, V3 } from '../types'
import { FLOORS } from '../solid/floors'

/** Every still triangle one can stand on: nine numbers each, and its floor. */
export interface Tris { at: Float32Array; floor: Uint8Array; n: number }

/** The height of the land, on the two triangles its squares are cut into. NaN off the map and in a hole. */
export function heightOn(land: Land, x: number, z: number): number {
  const { half, cell, side, y } = land
  const [a, b] = [(x + half) / cell, (z + half) / cell]
  if (!(a >= 0 && b >= 0 && a <= side - 1 && b <= side - 1)) return NaN
  const [i, j] = [Math.min(side - 2, Math.floor(a)), Math.min(side - 2, Math.floor(b))]
  const [u, v] = [a - i, b - j]
  const at = j * side + i
  const [p, q] = [y[at], y[at + side + 1]]
  return u >= v ? p + (y[at + 1] - p) * u + (q - y[at + 1]) * v : p + (y[at + side] - p) * v + (q - y[at + side]) * u
}

/** Stands in until the job `ride` has its own: the land alone, no shapes. */
export function* solidOf(land: Land, _tris: Tris, _rest: () => Generator<void, void, void>): Generator<void, Solid, void> {
  const normal = (x: number, z: number): V3 => {
    const [dx, dz] = [heightOn(land, x + 0.5, z) - heightOn(land, x - 0.5, z), heightOn(land, x, z + 0.5) - heightOn(land, x, z - 0.5)]
    const k = 1 / Math.hypot(dx, 1, dz)
    return [-dx * k, k, -dz * k]
  }
  const under = (x: number, from: number, z: number): Ground | null => {
    const y = heightOn(land, x, z)
    if (!(y <= from)) return null
    const at = Math.round((z + land.half) / land.cell) * land.side + Math.round((x + land.half) / land.cell)
    return { y, n: normal(x, z), floor: FLOORS[land.floor[at]] }
  }
  return {
    under,
    touch(at, r): Contact[] {
      const g = under(at[0], Infinity, at[2])
      if (!g || at[1] - r >= g.y) return []
      return [{ at: [at[0], g.y, at[2]], n: g.n, deep: g.y - at[1] + r, floor: g.floor }]
    },
    ray(a, b): Contact | null {
      const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]))
      for (let i = 1; i <= n; i++) {
        const p = a.map((v, k) => v + ((b[k] - v) * i) / n) as unknown as V3
        const g = under(p[0], Infinity, p[2])
        if (g && g.y > p[1]) return { at: p, n: g.n, deep: 0, floor: g.floor }
      }
      return null
    },
  }
}
