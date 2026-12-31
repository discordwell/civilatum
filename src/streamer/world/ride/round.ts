import type { V3 } from '../types'
import { wrap } from './tuning'

// From one eye to another straight through his face: where that would happen it goes round him.

/** So far round it goes, kept from tick to tick: the two may stand opposite each other, and then it does not turn back half way. */
export interface Turning { by?: number }
interface Polar { far: number; way: number; up: number }
const mix = (a: number, b: number, u: number): number => a + (b - a) * u

/** From `a` (u = 0) to `b` (u = 1) round a third point, no nearer to that than either of the two is; and up before it goes round, or the edge he hung from would come before him. */
export function about([x, y, z]: V3, a: V3, b: V3, u: number, turning: Turning): V3 {
  const [p, q] = [a, b].map((o) => ({ far: Math.hypot(o[0] - x, o[2] - z), way: Math.atan2(o[2] - z, o[0] - x), up: o[1] - y })) as [Polar, Polar]
  const by = q.way - p.way
  turning.by = turning.by === undefined ? wrap(by) : turning.by + wrap(by - turning.by)
  const far = mix(p.far, q.far, u), way = p.way + turning.by * u
  return [x + Math.cos(way) * far, y + mix(p.up, q.up, u * u * u), z + Math.sin(way) * far]
}

/** Whether the straight way from one to the other comes too near to him. */
export function through(him: V3, a: V3, b: V3): boolean {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e: V3 = [him[0] - a[0], him[1] - a[1], him[2] - a[2]]
  const u = Math.max(0, Math.min(1, (d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)))
  const near = Math.hypot(e[0] - d[0] * u, e[1] - d[1] * u, e[2] - d[2] * u)
  return near < 0.6 * Math.min(5, Math.hypot(...e), Math.hypot(b[0] - him[0], b[1] - him[1], b[2] - him[2]))
}
