import type { V3 } from '../types'

const dot = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): number => ax * bx + ay * by + az * bz

/**
 * Where the ball at `p` with radius `r` touches the triangle whose nine numbers begin at `t[k]`: the nearest point, the way
 * out from it to the ball's middle, and how deep it is. A triangle has two sides: the ball is pushed back to the one its
 * middle is on.
 */
export function closest(t: Float32Array | Float64Array, k: number, p: V3, r: number): { at: V3; n: V3; deep: number } | null {
  const [ax, ay, az] = [t[k]!, t[k + 1]!, t[k + 2]!]
  const [ux, uy, uz] = [t[k + 3]! - ax, t[k + 4]! - ay, t[k + 5]! - az]
  const [vx, vy, vz] = [t[k + 6]! - ax, t[k + 7]! - ay, t[k + 8]! - az]
  const [wx, wy, wz] = [p[0] - ax, p[1] - ay, p[2] - az]
  let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
  const l = Math.sqrt(dot(nx, ny, nz, nx, ny, nz))
  if (l < 1e-9) return null
  nx /= l; ny /= l; nz /= l
  const off = dot(wx, wy, wz, nx, ny, nz)
  if (off > r || off < -r) return null
  // The regions of a triangle (Ericson): which corner, side or face is nearest.
  const [d1, d2] = [dot(ux, uy, uz, wx, wy, wz), dot(vx, vy, vz, wx, wy, wz)]
  const [uu, uv, vv] = [dot(ux, uy, uz, ux, uy, uz), dot(ux, uy, uz, vx, vy, vz), dot(vx, vy, vz, vx, vy, vz)]
  const [d3, d4, d5, d6] = [d1 - uu, d2 - uv, d1 - uv, d2 - vv]
  const [va, vb, vc] = [d3 * d6 - d5 * d4, d5 * d2 - d1 * d6, d1 * d4 - d3 * d2]
  let [s, q] = [0, 0]
  if (d1 <= 0 && d2 <= 0) [s, q] = [0, 0]
  else if (d3 >= 0 && d4 <= d3) [s, q] = [1, 0]
  else if (vc <= 0 && d1 >= 0 && d3 <= 0) [s, q] = [d1 / (d1 - d3), 0]
  else if (d6 >= 0 && d5 <= d6) [s, q] = [0, 1]
  else if (vb <= 0 && d2 >= 0 && d6 <= 0) [s, q] = [0, d2 / (d2 - d6)]
  else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
    const e = (d4 - d3) / (d4 - d3 + (d5 - d6))
    ;[s, q] = [1 - e, e]
  } else [s, q] = [vb / (va + vb + vc), vc / (va + vb + vc)]
  const at: V3 = [ax + ux * s + vx * q, ay + uy * s + vy * q, az + uz * s + vz * q]
  const [ex, ey, ez] = [p[0] - at[0], p[1] - at[1], p[2] - at[2]]
  const far = Math.sqrt(dot(ex, ey, ez, ex, ey, ez))
  if (far >= r) return null
  if (far > 1e-5) return { at, n: [ex / far, ey / far, ez / far], deep: r - far }
  return { at, n: ny < 0 ? [-nx, -ny, -nz] : [nx, ny, nz], deep: r }
}

/** Where the upright plane through `p` along [fx, 0, fz] cuts a triangle: from `d0` to `d1` along it, within `reach`. */
export function slice(t: Float32Array | Float64Array, k: number, p: V3, fx: number, fz: number, reach: number):
  { d0: number; y0: number; d1: number; y1: number } | null {
  // Each corner: how far along the plane, and how far beside it.
  const [ax, az, bx, bz, cx, cz] = [t[k]! - p[0], t[k + 2]! - p[2], t[k + 3]! - p[0], t[k + 5]! - p[2], t[k + 6]! - p[0], t[k + 8]! - p[2]]
  const [sa, sb, sc] = [ax * fz - az * fx, bx * fz - bz * fx, cx * fz - cz * fx]
  if ((sa > 0 && sb > 0 && sc > 0) || (sa < 0 && sb < 0 && sc < 0)) return null
  const [da, db, dc] = [ax * fx + az * fz, bx * fx + bz * fz, cx * fx + cz * fz]
  const [ya, yb, yc] = [t[k + 1]!, t[k + 4]!, t[k + 7]!]
  let [d0, y0, d1, y1] = [Infinity, 0, -Infinity, 0]
  const side = (s: number, d: number, y: number, s2: number, d2: number, y2: number): void => {
    if ((s > 0 && s2 > 0) || (s < 0 && s2 < 0) || s === s2) return
    const u = s / (s - s2)
    const [at, h] = [d + (d2 - d) * u, y + (y2 - y) * u]
    if (at < d0) [d0, y0] = [at, h]
    if (at > d1) [d1, y1] = [at, h]
  }
  side(sa, da, ya, sb, db, yb)
  side(sb, db, yb, sc, dc, yc)
  side(sc, dc, yc, sa, da, ya)
  if (d1 - d0 < 1e-6 || d0 > reach || d1 < -reach) return null
  const m = (y1 - y0) / (d1 - d0)
  if (d0 < -reach) [d0, y0] = [-reach, y0 + m * (-reach - d0)]
  if (d1 > reach) [d1, y1] = [reach, y1 + m * (reach - d1)]
  return { d0, y0, d1, y1 }
}
