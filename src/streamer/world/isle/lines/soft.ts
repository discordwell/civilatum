import { DT, clamp } from '../../ride/tuning'
import type { Frame, State, V3 } from '../../types'

// Something soft that gives way under him, a mattress, a canvas: hands off he comes to lie in the middle of it, and whoever wants to gets out.

/** How fast he goes one way of a frame, and so much faster that way: counted from what carries him. */
const speedOf = ({ ride: { yaw, v, side } }: State, way: V3): number => {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  return (c * v + n * side) * way[0] + (c * side - n * v) * way[2]
}
function push(s: State, way: V3, v: number): void {
  const r = s.ride, [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  r.v += (way[0] * c - way[2] * n) * v
  r.side += (way[0] * n + way[2] * c) * v
}
/** For one tick: `mid` its middle, `deep` how much of a hollow it is (1: a mattress that stands still). */
export function hollow(s: State, f: Frame, mid: V3, deep = 1): void {
  const go = Math.abs(s.input.drive) > 0.1
  for (const way of [f.x, f.z]) {
    const far = (s.ride.at[0] - mid[0]) * way[0] + (s.ride.at[2] - mid[2]) * way[2], v = speedOf(s, way)
    push(s, way, clamp((go ? -3 * far - 1.1 * v : -6 * far - 3.4 * v) * deep, -14, 14) * DT)
  }
}
