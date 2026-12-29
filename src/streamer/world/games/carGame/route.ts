import { clamp } from '../../../deadwatch/ending/mesh'
import type { V3 } from '../../types'

// A way for things that have no wheels to steer with, the SUN and the green car: a point every metre.

export interface Route {
  points: readonly V3[]
  /** From this point on it goes round and round; left out, it ends. */
  loop?: number
}
export function routeOf(rough: readonly V3[], loop?: number): Route {
  let from = 0
  const points = rough.slice(1).flatMap((b, k): V3[] => {
    const a = rough[k]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2])))
    if (loop !== undefined && k < loop) from += n
    return Array.from({ length: n }, (_, m): V3 => [a[0] + ((b[0] - a[0]) * m) / n, a[1], a[2] + ((b[2] - a[2]) * m) / n])
  })
  return { points, ...(loop === undefined ? null : { loop: from }) }
}
/** Which point of it is the nearest, between two places on it. */
export function nearest({ points }: Route, p: V3, from = 0, to = points.length): number {
  let [best, d] = [Math.max(0, Math.floor(from)), Infinity]
  for (let i = best; i < Math.min(points.length, to); i++) {
    const e = Math.hypot(points[i]![0] - p[0], points[i]![2] - p[2])
    if (e < d) [d, best] = [e, i]
  }
  return best
}
const index = ({ points, loop }: Route, i: number): number =>
  i < points.length ? Math.max(0, i) : loop === undefined ? points.length - 1 : loop + ((i - loop) % (points.length - loop))
/** So far along it one is on its way again after the last point. */
export const round = (r: Route, along: number): number => (along < r.points.length ? along : r.loop === undefined ? r.points.length - 1 : r.loop + (along - r.points.length))
export function pointAt(r: Route, along: number, look = 3): { at: V3; yaw: number } {
  const i = Math.floor(clamp(along, 0, 1e9))
  const [a, c, b] = [r.points[index(r, i)]!, r.points[index(r, i + 1)]!, r.points[index(r, i + look)]!]
  const u = along - i
  return { at: [a[0] + (c[0] - a[0]) * u, a[1], a[2] + (c[2] - a[2]) * u], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) }
}
