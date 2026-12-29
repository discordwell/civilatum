import { wrap } from '../ride/tuning'
import type { Input, State, V3 } from '../types'

/** The hands of somebody who knows the way: towards a point on the ground, at so many metres a second. */
export function steer(s: State, to: V3, speed = 8): Input {
  const r = s.ride
  const off = wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) - r.yaw)
  const v = r.v
  // Behind him: slower, and round.
  const want = Math.abs(off) > 1.2 ? Math.min(speed, 3) : Math.abs(off) > 0.6 ? Math.min(speed, 5.5) : speed
  return { drive: v < want ? 1 : v > want + 1.2 ? -1 : 0, lean: Math.max(-1, Math.min(1, -off * 2.6)) }
}

/** Where on a line of points he is, from `k` on: the number of the point to steer for, `ahead` metres before him. */
export function follow(points: readonly V3[], at: V3, k: number, ahead = 6): number {
  let i = k
  while (i < points.length - 1 && Math.hypot(points[i][0] - at[0], points[i][2] - at[2]) < ahead) i++
  return i
}
