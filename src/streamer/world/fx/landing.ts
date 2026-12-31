import { ball, turned } from '../../deadwatch/ending/mesh'
import { STUFF, type RGB, type Sink, type V3 } from '../types'
import type { Lands } from './memory'

// How far he would jump if he let go of Space now: crumbs of cheese in the air along the way he would take, one after the other, from him to where he comes down. Too short, and they fall into the hole.
// The strip on which to let go, and the ring where he is down again, lie on the ground (draw/puffs.ts).

const GOOD: RGB = [1.5, 1.12, 0.3], SHORT: RGB = [0.86, 0.72, 0.52]
/** Half as large as the first, the last one; and the first so many points away from him, or it would lie on his face. */
const SIZE = 0.13, FROM = 2

export function crumbs(m: Sink, { way, over, full }: Lands, much: number, eye: V3): void {
  for (let i = FROM; i < way.length; i++) {
    const [x, y, z] = way[i]!, u = i / Math.max(1, way.length - 1)
    // Right before the lens it would be as large as he is.
    const near = Math.min(1, Math.max(0, (Math.hypot(x - eye[0], y - eye[1], z - eye[2]) - 2) / 3))
    const r = SIZE * (1 - 0.45 * u) * much * near * (over ? 1 : 0.8) * (full >= 1 ? 1.2 : 1)
    // As high as the middle of his cheese goes.
    if (r > 0.01) ball(m, turned([x, y + 1, z], i), [r, r, r], over ? GOOD : SHORT, over ? STUFF.glow : STUFF.matt, 6)
  }
}
