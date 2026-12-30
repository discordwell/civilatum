import { add, cross, mul, sub, unit } from '../../../deadwatch/ending/mesh'
import type { RGB, Sink, V3 } from '../../types'

// A skin over a line of ribs, soft along both ways: each corner knows which way the skin looks there.

/** Four corners with a way each looks, in order round. */
export function patch(s: Sink, p: readonly V3[], n: readonly V3[], c: RGB, stuff: number): void {
  s.room(6)
  for (const i of [0, 1, 2, 0, 2, 3]) s.corner(p[i]![0], p[i]![1], p[i]![2], n[i]![0], n[i]![1], n[i]![2], c, stuff)
}
/** Ribs of as many points each, one after another. `out`: a point well outside of rib `i`, so that the skin looks that way. */
export function skin(s: Sink, ribs: readonly (readonly V3[])[], paint: (i: number, k: number) => readonly [c: RGB, stuff: number], flip = 1): void {
  const m = ribs[0]!.length
  const ways = ribs.map((rib, i) => rib.map((_, k): V3 => {
    const [a, b] = [ribs[Math.max(0, i - 1)]![k]!, ribs[Math.min(ribs.length - 1, i + 1)]![k]!], [c, d] = [rib[Math.max(0, k - 1)]!, rib[Math.min(m - 1, k + 1)]!]
    return unit(mul(cross(sub(b, a), sub(d, c)), flip))
  }))
  for (let i = 1; i < ribs.length; i++) for (let k = 1; k < m; k++) {
    const [c, stuff] = paint(i - 1, k - 1)
    patch(s, [ribs[i - 1]![k - 1]!, ribs[i - 1]![k]!, ribs[i]![k]!, ribs[i]![k - 1]!], [ways[i - 1]![k - 1]!, ways[i - 1]![k]!, ways[i]![k]!, ways[i]![k - 1]!], c, stuff)
  }
}
export { add, mul }
