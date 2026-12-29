import { cross, dot, len, sub, unit } from '../../deadwatch/ending/mesh'
import { multiply, perspective } from '../../deadwatch/looks/gl'
import type { Eye, Shot, V3 } from '../types'

/** What an eye sees in a picture of w by h CSS pixels. */
export function lens(eye: Eye, w: number, h: number): Shot {
  // From high above, as the map is seen, the picture begins farther off.
  const off = len(sub(eye.at, eye.aim))
  const [near, far] = off > 900 ? [off / 2, off * 2] : [0.3, 1600]
  const back = unit(sub(eye.at, eye.aim))
  const right = unit(cross(eye.up, back))
  const up = cross(back, right)
  const view = new Float32Array([right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0,
    -dot(right, eye.at), -dot(up, eye.at), -dot(back, eye.at), 1])
  const vp = multiply(perspective(eye.wide, w / h, near, far), view)
  return { ...eye, w, h, vp, see(p) {
    const at = (r: number) => vp[r] * p[0] + vp[r + 4] * p[1] + vp[r + 8] * p[2] + vp[r + 12]
    const far = at(3)
    return far <= near ? null : { x: (at(0) / far + 1) * w / 2, y: (1 - at(1) / far) * h / 2, far }
  } }
}

/** Whether a box may be in the picture. */
export function boxSeen(vp: Float32Array, low: V3, high: V3): boolean {
  for (let axis = 0; axis < 2; axis++) for (const sign of [-1, 1]) {
    const [a, b, c, d] = [0, 4, 8, 12].map((k) => vp[k + 3] + sign * vp[k + axis])
    if (a * (a > 0 ? high[0] : low[0]) + b * (b > 0 ? high[1] : low[1]) + c * (c > 0 ? high[2] : low[2]) + d < 0) return false
  }
  return vp[3] * (vp[3] > 0 ? high[0] : low[0]) + vp[7] * (vp[7] > 0 ? high[1] : low[1]) + vp[11] * (vp[11] > 0 ? high[2] : low[2]) + vp[15] > 0
}

/** The sun's eye: a square of twice `half` metres round a point, looked at from the sun. */
export function sunEye(aim: V3, sun: V3, half: number): Float32Array {
  const back = unit(sun)
  const right = unit(cross([0, 1, 0], back))
  const up = cross(back, right)
  // In steps of one point of the shadow, or its edges crawl.
  const step = (half * 2) / 2048
  const [x, y] = [Math.round(dot(right, aim) / step) * step, Math.round(dot(up, aim) / step) * step]
  const deep = 260
  return new Float32Array([right[0] / half, up[0] / half, -back[0] / deep, 0, right[1] / half, up[1] / half, -back[1] / deep, 0,
    right[2] / half, up[2] / half, -back[2] / deep, 0, -x / half, -y / half, dot(back, aim) / deep, 1])
}
