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
  soft({ at, size: r, tint: FOAM, thick: much, odd: (odd * 0.618) % 1, way: [v[0] * k, v[1] * k, v[2] * k], kind: 'water' })
}
/** A bit of paper or a petal, as it turns in the air: `way` is half its length, `turn` how often it has gone round about that. It has two tones, a soft edge and the light of the place. */
export function flake(at: V3, way: V3, wide: number, turn: number, tint: RGB, thick = 1): void {
  if (thick > 0.02 && wide > 0.004) soft({ at, size: wide, tint, thick, odd: turn - Math.floor(turn), way, kind: 'flake' })
}
/** Air that goes somewhere, with dust in it: a soft stroke from end to end of twice `way`. */
export function wisp(at: V3, way: V3, wide: number, tint: RGB, thick: number): void {
  if (thick > 0.02) soft({ at, size: wide, tint, thick, odd: 0, way })
}
/** A drop of rain, `long` metres of it, on its way down along `v`. */
export function drip(at: V3, v: V3, long: number, thick = 1, wide = 0.03): void {
  const k = long / 2 / (Math.hypot(...v) || 1)
  soft({ at, size: wide, tint: DRIP, thick, odd: 0, way: [v[0] * k, v[1] * k, v[2] * k], kind: 'rain' })
}
const FOAM: RGB = [0.95, 0.985, 1], DRIP: RGB = [0.82, 0.93, 1]
