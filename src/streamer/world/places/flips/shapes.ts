import { add, atIn, box, cross, hex, mul, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'

// Everything in the park that carries one is made of the same: a blue way with red and white edges. What throws one has an
// orange lip.

export const C = {
  blue: hex(0x2f7be8), deep: hex(0x1d4fb4), pale: hex(0x5aa0f5), red: hex(0xef273a), white: hex(0xfff5d7), orange: hex(0xff6a18), hot: hex(0xff8c2e),
  plum: hex(0x6d4a86), dark: hex(0x37234f), ink: hex(0x241733), yellow: hex(0xffc91f), steel: hex(0x9ab0c9),
} as const

/** A point in the middle of a way: which way is up there, and to the right. */
export interface Stop { o: V3; up: V3; right: V3 }
const at = ({ o, up, right }: Stop, side: number, high = 0): V3 => add(add(o, right, side), up, high)

/** Stops along a line of points, each with its way up. */
export function stops(points: readonly V3[], ups: readonly V3[]): Stop[] {
  return points.map((o, i) => {
    const go = unit(sub(points[Math.min(points.length - 1, i + 1)], points[Math.max(0, i - 1)]))
    const right = unit(cross(go, ups[i]))
    return { o, right, up: cross(right, go) }
  })
}

/** Four corners, each with a way out of its own, so that a bow is lit as one. */
export function patch(s: Sink, p: readonly [V3, V3, V3, V3], n: readonly [V3, V3, V3, V3], c: RGB, stuff = 0): void {
  s.room(6)
  for (const i of [0, 1, 2, 0, 2, 3]) s.corner(...p[i], ...n[i], c, stuff)
}

export interface Way {
  /** Half of its width, and how wide its edges are. */
  half: number
  edge?: number
  /** Down to this height its sides go; or it is a ribbon so thick. */
  down?: number
  thick?: number
  c?: RGB
  under?: RGB
  /** The last stop is an orange lip. */
  lip?: boolean
  /** So many stops to a stripe of its edges. */
  step?: number
}
/** A way with its edges, from stop to stop. */
export function way(s: Sink, st: readonly Stop[], { half, edge = 0.34, down, thick = 0.22, c = C.blue, under = C.dark, lip, step = 1 }: Way): void {
  const low = (p: V3): V3 => (down === undefined ? p : [p[0], down, p[2]])
  for (let i = 0; i < st.length - 1; i++) {
    const [a, b] = [st[i], st[i + 1]]
    const last = lip && i === st.length - 2
    const band = (from: number, to: number, tint: RGB) =>
      patch(s, [at(a, from), at(b, from), at(b, to), at(a, to)], [a.up, b.up, b.up, a.up], tint)
    band(-half + edge, half - edge, last ? C.orange : i % (8 * step) < 4 * step ? c : mul(c, 1.09) as RGB)
    for (const k of [-1, 1]) band(k * half, k * (half - edge), last ? C.orange : Math.floor(i / step) % 2 ? C.red : C.white)
    for (const k of [-1, 1]) {
      const [p, q] = [at(a, k * half), at(b, k * half)]
      const n = mul(a.right, k)
      if (down === undefined) s.quad(p, q, at(b, k * half, -thick), at(a, k * half, -thick), n, C.deep, 0)
      else s.quad(p, q, low(q), low(p), n, C.deep, 0)
    }
    if (down === undefined) patch(s, [at(a, -half, -thick), at(b, -half, -thick), at(b, half, -thick), at(a, half, -thick)],
      [mul(a.up, -1), mul(b.up, -1), mul(b.up, -1), mul(a.up, -1)], under, 0)
  }
  for (const [e, k] of [[st[0], -1], [st[st.length - 1], 1]] as const) {
    const n = mul(cross(e.up, e.right), k)
    const [p, q] = [at(e, -half), at(e, half)]
    s.quad(p, q, down === undefined ? at(e, half, -thick) : low(q), down === undefined ? at(e, -half, -thick) : low(p), n, k > 0 && lip ? C.orange : C.deep, 0)
  }
}

/** White arrows on a way: at these stops. */
export function arrows(s: Sink, st: readonly Stop[], where: readonly number[], wide = 1.5, long = 1): void {
  const on = (u: number, side: number): V3 => {
    const i = Math.max(0, Math.min(st.length - 2, Math.floor(u)))
    const [p, q] = [at(st[i], side, 0.045), at(st[i + 1], side, 0.045)]
    return add(p, sub(q, p), u - i)
  }
  for (const u of where) for (const k of [-1, 1])
    s.quad(on(u - 1.2 * long, wide * k), on(u, 0), on(u + long, 0), on(u - 0.2 * long, wide * k), st[Math.max(0, Math.min(st.length - 1, Math.round(u)))].up, C.white, 3)
}

/** A wall of struts from one point to another: posts, bars, and a red cross in each field. `out` is the way it looks. */
export function lattice(s: Sink, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], y0: number, y1: number, across: number, up: number, thick = 0.14): void {
  const long = Math.hypot(bx - ax, bz - az)
  const yaw = Math.atan2(-(bz - az), bx - ax)
  const f = turned([ax, y0, az], yaw)
  const [w, h] = [long / across, (y1 - y0) / up]
  const bar = (x: number, y: number, r: V3, c: RGB, roll = 0) => box(s, within(f, x, y, roll), r, c)
  for (let i = 0; i <= across; i++) bar(i * w, (y1 - y0) / 2, [thick, (y1 - y0) / 2, thick], C.blue)
  for (let j = 0; j <= up; j++) bar(long / 2, j * h, [long / 2, thick * 0.8, thick * 0.9], C.blue)
  const slope = Math.atan2(h, w)
  for (let i = 0; i < across; i++) for (let j = 0; j < up; j++)
    bar((i + 0.5) * w, (j + 0.5) * h, [Math.hypot(w, h) / 2, thick * 0.62, thick * 0.5], C.red, (i + j) % 2 ? slope : -slope)
}
const within = (f: Frame, x: number, y: number, roll: number): Frame => {
  const [c, n] = [Math.cos(roll), Math.sin(roll)]
  return { o: atIn(f, [x, y, 0]), x: add(mul(f.x, c), f.y, n), y: add(mul(f.y, c), f.x, -n), z: f.z }
}

/** A block with its foot at y0. */
export function slab(s: Sink, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: RGB, stuff = 0): void {
  box(s, turned([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], 0), [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, stuff)
}
