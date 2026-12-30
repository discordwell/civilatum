import { DT, clamp, wrap } from '../../ride/tuning'
import type { Frame, State, V3 } from '../../types'

// Something soft that gives way under him, a mattress, a canvas: hands off he comes to lie in the middle of it, and whoever wants to gets out.

/** How fast he goes one way of a frame, and so much faster that way: counted from what carries him. */
const speedOf = ({ ride: { yaw, v, side } }: State, way: V3): number => {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  return (c * v + n * side) * way[0] + (c * side - n * v) * way[2]
}
/** So much faster one way, for one tick. */
export function push(s: State, way: V3, v: number): void {
  const r = s.ride, [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  r.v += (way[0] * c - way[2] * n) * v
  r.side += (way[0] * n + way[2] * c) * v
}
/** For one tick: `mid` its middle, `deep` how much of a hollow it is (1: a mattress that stands still); `keeps`: he treads in it and does not get out, for whoever is driven somewhere. */
export function hollow(s: State, f: Frame, mid: V3, deep = 1, keeps = false): void {
  const go = !keeps && Math.abs(s.input.drive) > 0.1
  for (const way of [f.x, f.z]) {
    const far = (s.ride.at[0] - mid[0]) * way[0] + (s.ride.at[2] - mid[2]) * way[2], v = speedOf(s, way)
    push(s, way, clamp((go ? -3 * far - 1.1 * v : -6 * far - 3.4 * v) * deep, -14, 14) * DT)
  }
}
/** A plank from `a` to `b`, worn in its middle by everybody who has gone up it for another try: it leads him while he is on it. Neither end counts. */
export function plank(s: State, a: V3, b: V3, wide: number): void {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]], flat = Math.hypot(dx, dz), way: V3 = [-dz / flat, 0, dx / flat]
  const [x, z] = [s.ride.at[0] - a[0], s.ride.at[2] - a[2]], u = (x * dx + z * dz) / flat / flat, far = x * way[0] + z * way[2]
  if (s.fall || s.ride.air || !s.input.drive || u < 0.04 || u > 1 || Math.abs(far) > wide / 2 + 0.2 || s.ride.at[1] < a[1] + (b[1] - a[1]) * u - 0.5) return
  groove(s, way, far)
}
/** A groove he rolls along: it keeps him in its middle, leads his wheel, and leaves him his speed. `way` across it, `far` how far that way he is beside it. */
export function groove(s: State, way: V3, far: number, deep = 1): void {
  push(s, way, clamp((-5.2 * far - 2.4 * speedOf(s, way)) * deep, -14, 14) * DT)
  const r = s.ride
  if (Math.abs(r.v) < 1.5) return
  // Whichever way along it he is going.
  const along = Math.atan2(-way[0], -way[2]), off = wrap(along - r.yaw), to = Math.abs(off) > Math.PI / 2 ? wrap(off + Math.PI) : off
  r.yaw = wrap(r.yaw + clamp(to, -0.8, 0.8) * 0.045 * Math.min(1, deep))
}
