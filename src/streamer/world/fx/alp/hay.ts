import { HATCH, HEAP, STREWN, SWEPT } from '../../alp/places/hens/plan'
import { ALP } from '../../alp/stuff'
import type { V3, World } from '../../types'

/** How much straw lies there, 0 to 1: what he stands on may be made of it, and in the yard of the hens it has been carried everywhere, and lies deep before the house and round the heaps. */
export function strawAt(w: World, [x, y, z]: V3): number {
  const on = w.solid.under(x, y + 0.6, z)
  if (on?.stuff === ALP.straw && Math.abs(on.y - y) < 0.8) return 1
  if (Math.abs(x + 152) > 56 || Math.abs(z - 100) > 46) return 0
  const near = Math.max(...[[HEAP.x, HEAP.z, 15], [SWEPT.x, SWEPT.z, 12], [STREWN.x, STREWN.z, 13], [HATCH.x, 113, 11]].map(([a, b, r]) => 1 - Math.hypot(x - a!, z - b!) / r!))
  return 0.25 + 0.75 * Math.min(1, Math.max(0, near * 2))
}
