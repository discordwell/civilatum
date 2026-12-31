import type { Contact, V3 } from '../types'

const dot = (ax: number, ay: number, az: number, bx: number, by: number, bz: number): number => ax * bx + ay * by + az * bz

/**
 * Where the ball at `p` with radius `r` touches the triangle whose nine numbers begin at `t[k]`: the nearest point, the way
 * out from it to the ball's middle, and how deep it is. A triangle has two sides: the ball is pushed back to the one its
 * middle is on. `turned`: its painted side is the one from which its corners go round to the right.
 */
export function closest(t: Float32Array | Float64Array, k: number, p: V3, r: number, turned = 0): Omit<Contact, 'floor'> | null {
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
  const wall = Math.abs(ny) < 0.6 ? { ...plan(t, k, p, off < 0 ? [-nx, -nz] : [nx, nz]), back: off < 0 !== turned > 0 } : undefined
  if (far > 1e-5) return { at, n: [ex / far, ey / far, ez / far], deep: r - far, wall }
  return { at, n: ny < 0 ? [-nx, -ny, -nz] : [nx, ny, nz], deep: r, wall }
}

/**
 * A wall as one sees it from above: a line. The edge on top of it may go up or down and does not matter: whoever rolls along
 * a ramp touches the side of it, and not the higher end in front of him.
 */
function plan(t: Float32Array | Float64Array, k: number, p: V3, face: readonly [number, number]): Omit<NonNullable<Contact['wall']>, 'back'> {
  const l = Math.hypot(face[0], face[1])
  const [nx, nz] = [face[0] / l, face[1] / l]
  // Along the wall, for each corner and for him.
  const along = (x: number, z: number): number => nx * z - nz * x
  const s = [along(t[k]!, t[k + 2]!), along(t[k + 3]!, t[k + 5]!), along(t[k + 6]!, t[k + 8]!)]
  const y = [t[k + 1]!, t[k + 4]!, t[k + 7]!]
  const mine = along(p[0], p[2])
  const q = Math.min(Math.max(...s), Math.max(Math.min(...s), mine))
  // The lowest and the highest point of the line that goes up it beside him.
  let [low, high] = [Infinity, -Infinity]
  let [foot, top] = [[0, 0], [0, 0]]
  const meets = (h: number, x: number, z: number): void => {
    if (h < low) [low, foot] = [h, [x, z]]
    if (h > high) [high, top] = [h, [x, z]]
  }
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3
    const [a, b] = [s[i]!, s[j]!]
    if ((a < q && b < q) || (a > q && b > q)) continue
    for (const u of a === b ? [0, 1] : [(q - a) / (b - a)])
      meets(y[i]! + (y[j]! - y[i]!) * u, t[k + i * 3]! + (t[k + j * 3]! - t[k + i * 3]!) * u, t[k + i * 3 + 2]! + (t[k + j * 3 + 2]! - t[k + i * 3 + 2]!) * u)
  }
  // How far it is at his own height: a wall that leans is further away at its foot than at its top.
  const u = high - low < 1e-6 ? 0 : (Math.min(high, Math.max(low, p[1])) - low) / (high - low)
  const near = (p[0] - foot[0]! - (top[0]! - foot[0]!) * u) * nx + (p[2] - foot[1]! - (top[1]! - foot[1]!) * u) * nz
  const beside = mine - q
  const far = Math.hypot(near, beside)
  if (far < 1e-5) return { n: [nx, nz], far: 0, low, high }
  return { n: [(nx * near - nz * beside) / far, (nz * near + nx * beside) / far], far, low, high }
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
