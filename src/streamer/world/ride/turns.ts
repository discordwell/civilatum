import { add, cross, dot, mul, unit } from '../../deadwatch/ending/mesh'
import type { Frame, Quat, State, V3, Wheel } from '../types'

// Which way things are turned. A quaternion [x, y, z, w] turns a thing's own axes (x ahead, y up, z to its right) into the map's.

export const NONE: Quat = [0, 0, 0, 1]
export const times = ([ax, ay, az, aw]: Quat, [bx, by, bz, bw]: Quat): Quat => [
  aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
  aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz]
export function about(axis: V3, a: number): Quat {
  const k = Math.sin(a / 2)
  return [axis[0] * k, axis[1] * k, axis[2] * k, Math.cos(a / 2)]
}
export function normal(q: Quat): Quat {
  const l = Math.hypot(...q) || 1
  return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]
}
/** Turned on for `dt` seconds at `w` radians a second, in the axes of the map. */
export function spun(q: Quat, w: V3, dt: number): Quat {
  const s = Math.hypot(...w)
  return s < 1e-6 ? q : normal(times(about(mul(w, 1 / s), s * dt), q))
}
export function toFrame(q: Quat, o: V3): Frame {
  const [x, y, z, w] = q
  return {
    o,
    x: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    y: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    z: [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
  }
}
export function toQuat({ x, y, z }: Pick<Frame, 'x' | 'y' | 'z'>): Quat {
  const t = x[0] + y[1] + z[2]
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2
    return [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = Math.sqrt(1 + x[0] - y[1] - z[2]) * 2
    return [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]
  }
  if (y[1] > z[2]) {
    const s = Math.sqrt(1 + y[1] - x[0] - z[2]) * 2
    return [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]
  }
  const s = Math.sqrt(1 + z[2] - x[0] - y[1]) * 2
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]
}
/** Part of the way from one turn to another, the short way round. */
export function between(a: Quat, b: Quat, u: number): Quat {
  const k = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -u : u
  return normal([a[0] * (1 - u) + b[0] * k, a[1] * (1 - u) + b[1] * k, a[2] * (1 - u) + b[2] * k, a[3] * (1 - u) + b[3] * k])
}
/** Turned as far as takes straight up to `n`. */
export function tipped(n: V3): Quat {
  const a = cross([0, 1, 0], n)
  return normal([a[0], a[1], a[2], 1 + n[1]])
}

/**
 * A wheel's axes without its rolling: x ahead, y up through his feet, z the axle to its right. `up` is where up is for him
 * before he leans: straight up, or on a rail whatever is up there.
 */
export function leaning(yaw: number, lean: number, up: V3 = [0, 1, 0]): Omit<Frame, 'o'> {
  const x = unit(cross(up, [Math.sin(yaw), 0, Math.cos(yaw)]))
  const z = cross(x, up)
  const [c, s] = [Math.cos(lean), Math.sin(lean)]
  return { x, y: [up[0] * c + z[0] * s, up[1] * c + z[1] * s, up[2] * c + z[2] * s],
    z: [z[0] * c - up[0] * s, z[1] * c - up[1] * s, z[2] * c - up[2] * s] }
}

/** How far its axle is above its lowest point when it leans: it stands on the edge of its tread. */
export const hubHeight = (lean: number): number => Math.abs(Math.cos(lean)) + 0.42 * Math.abs(Math.sin(lean))

/** Which way is up for him as one sees him: on a rail, or in somebody's hands, his own. (Pressed flat he is drawn as he stood: land/stage.ts.) */
export const upright = (s: State, r: Wheel): V3 => (s.rail || (s.held && s.act?.kind !== 'sticker') ? r.up : [0, 1, 0])

/** His wheel as one sees it, its axle in the origin; it has not rolled yet: turn it by `-turn` about z. */
export function wheelFrame(s: State, r: Wheel): Frame {
  const up = upright(s, r)
  const f = leaning(r.yaw, r.lean, up)
  const h = hubHeight(r.lean) * r.radius
  // It leans about where it touches the ground: the axle goes sideways with it.
  const side = Math.sin(r.lean) * r.radius + Math.sign(r.lean) * 0.42 * (1 - Math.cos(r.lean)) * r.radius
  const z = cross(f.x, up)
  return { ...f, o: [r.at[0] + up[0] * h + z[0] * side, r.at[1] + up[1] * h + z[1] * side, r.at[2] + up[2] * h + z[2] * side] }
}
export const along = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]
export { add, cross, dot, mul, unit }
