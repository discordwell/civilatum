import { follow, steer } from '../../isle/steer'
import { along as ring, whereOn } from '../../places/ring/road'
import type { Input, State, V3 } from '../../types'

/** Rolls along a line of points on the map, x and z, `speed` metres a second. */
export function along(points: readonly (readonly [x: number, z: number])[], speed: number | ((i: number) => number)): (s: State, i: number) => Input {
  const line = points.map(([x, z]): V3 => [x, 0, z])
  let k = 0
  return (s, i) => {
    k = follow(line, s.ride.at, k, 4)
    return steer(s, line[k]!, typeof speed === 'number' ? speed : speed(i))
  }
}
/** Brakes until he stands, and lets go. */
export const brake = (s: State): Input => (Math.abs(s.ride.v) > 0.35 ? { drive: -Math.sign(s.ride.v) * Math.min(1, Math.abs(s.ride.v) / 2) } : {})
/** A key is down in tick `i`, for so many ticks from `from` on. */
export const taps = (i: number, from: number, long = 5): boolean => i >= from && i < from + long

/** Along the ring road, and over every piece of it that the arrow has deleted: Space is down while the edge is near. */
export function leaps(s: State): Input {
  const { at: [x, , z], v, yaw } = s.ride, to = ring(whereOn(x, z).s + 7 + v * 0.3), go: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
  const holes = (s.cuts ?? []).filter((c) => c.gone && Math.abs((c.at[0] - x) * go[2] - (c.at[2] - z) * go[0]) < 6).map((c) => (c.at[0] - x) * go[0] + (c.at[2] - z) * go[2]).filter((far) => far > 0)
  const edge = Math.min(...holes) - 3.4
  return { ...steer(s, [to.x, 0, to.z], 9.5), jump: edge > 1.2 && edge < 9 }
}
