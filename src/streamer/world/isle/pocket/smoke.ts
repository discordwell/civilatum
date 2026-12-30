import type { RGB, V3 } from '../../../deadwatch/ending/mesh'
import { soft } from '../../fx/memory'

// Soft things that are known anew in every picture: smoke, dust, spray, wind. They are laid over it like all the other dust (draw/puffs.ts).

/** What is thick is not thin before half way to its edge. */
const DENSE = 2.3

/** A cloud, `r` large and `thick` from 0 to 1; `odd` is its own number, so that it stays the same one. */
export function smoke(at: V3, r: number, tint: RGB, thick: number, odd = 0): void {
  if (r > 0.03 && thick > 0.02) soft({ at, size: r * 1.35, tint, thick: thick * DENSE, odd: (odd * 0.618) % 1 })
}
/** A streak along a line, thickest in its middle and nothing at its edges. `wide` and `thick` at a part of its way, 0 to 1. */
export function wisp(line: readonly V3[], wide: (u: number) => number, thick: (u: number) => number, tint: RGB): void {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!], u = (i - 0.5) / (line.length - 1), t = thick(u)
    if (t < 0.02) continue
    // Each a little longer than its part: they run into one another.
    soft({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], size: wide(u), tint, thick: t * 1.5, odd: 0, way: [(b[0] - a[0]) * 0.85, (b[1] - a[1]) * 0.85, (b[2] - a[2]) * 0.85] })
  }
}
