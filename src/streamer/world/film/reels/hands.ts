import { follow, steer } from '../../isle/steer'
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
