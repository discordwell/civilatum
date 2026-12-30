import type { RGB, V3 } from '../../../deadwatch/ending/mesh'
import { soft } from '../../fx/memory'

// Soft things that are known anew in every picture: smoke, dust, water, wind. They are laid over it like all the other dust (draw/puffs.ts).

/** What is thick is not thin before half way to its edge. */
const DENSE = 2.3

/** A cloud, `r` large and `thick` from 0 to 1; `odd` is its own number, so that it stays the same one. */
export function smoke(at: V3, r: number, tint: RGB, thick: number, odd = 0): void {
  if (r > 0.03 && thick > 0.02) soft({ at, size: r * 1.35, tint, thick: thick * DENSE, odd: (odd * 0.618) % 1 })
}
/** Water in the air, as large as `r` across and drawn out the way it flies (`v`, metres a second): `much` 1 is a sheet of it, less and it tears, near 0 only drops are left. */
export function splash(at: V3, v: V3, r: number, much: number, odd: number): void {
  if (much <= 0.02 || r < 0.03) return
  const fast = Math.hypot(...v) || 1, k = (r * (1 + Math.min(1.3, fast * 0.13))) / fast
  soft({ at, size: r, tint: FOAM, thick: much, odd: (odd * 0.618) % 1, way: [v[0] * k, v[1] * k, v[2] * k], torn: true })
}
const FOAM: RGB = [0.95, 0.985, 1]
