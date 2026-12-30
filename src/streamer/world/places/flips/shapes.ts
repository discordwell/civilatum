import { add, atIn, box, cross, dice, FLOATS, hex, mix3, mul, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Site } from '../../types'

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
  let distance = 0
  for (let i = 0; i < st.length - 1; i++) {
    const [a, b] = [st[i], st[i + 1]]
    const last = lip && i === st.length - 2
    const band = (from: number, to: number, tint: RGB) =>
      patch(s, [at(a, from), at(b, from), at(b, to), at(a, to)], [a.up, b.up, b.up, a.up], tint, STUFF.wood)
    const length = Math.hypot(...sub(b.o, a.o))
    const sheet = Math.floor((distance + length / 2) / 2.4)
    band(-half + edge, half - edge, last ? C.orange : mul(c, 0.95 + 0.13 * dice(sheet * 19)))
    distance += length
    for (const k of [-1, 1]) band(k * half, k * (half - edge), last ? C.orange : Math.floor(i / step) % 2 ? C.red : C.white)
    for (const k of [-1, 1]) {
      const [p, q] = [at(a, k * half), at(b, k * half)]
      const n = mul(a.right, k)
      if (down === undefined) s.quad(p, q, at(b, k * half, -thick), at(a, k * half, -thick), n, C.deep, STUFF.wood)
      else s.quad(p, q, low(q), low(p), n, C.deep, STUFF.wood)
    }
    if (down === undefined) patch(s, [at(a, -half, -thick), at(b, -half, -thick), at(b, half, -thick), at(a, half, -thick)],
      [mul(a.up, -1), mul(b.up, -1), mul(b.up, -1), mul(a.up, -1)], under, STUFF.wood)
  }
  for (const [e, k] of [[st[0], -1], [st[st.length - 1], 1]] as const) {
    const n = mul(cross(e.up, e.right), k)
    const [p, q] = [at(e, -half), at(e, half)]
    s.quad(p, q, down === undefined ? at(e, half, -thick) : low(q),
      down === undefined ? at(e, -half, -thick) : low(p), n, k > 0 && lip ? C.orange : C.deep, STUFF.wood)
  }
}

// Just the skin, kept out of the collision mesh. The dark layers run along the cut of the plywood.
export function fittings(s: Sink, st: readonly Stop[], half: number) {
  const pale = hex(0xd6aa7f), ply = hex(0x955e46)
  let distance = 0
  for (let i = 1; i < st.length; i++) {
    const a = st[i - 1], b = st[i]
    const length = Math.hypot(...sub(b.o, a.o))
    // Measure over the bend. The two halves of the deck are laid half a sheet apart.
    for (const side of [-1, 1]) {
      const start = side < 0 ? 0 : 1.2
      const seam = Math.ceil((distance - start) / 2.4) * 2.4 + start
      const p = (d: number, x: number) => mix3(at(a, x, 0.009), at(b, x, 0.009), (d - distance) / length)
      const from = side * (half - 0.34)
      if (seam < distance + length) {
        s.quad(p(seam, from), p(seam, 0), p(seam + 0.026, 0), p(seam + 0.026, from), a.up, C.dark, STUFF.wood)
      }
    }
    const split = (q: Stop, x: number) => at(q, x, 0.007)
    s.quad(split(a, -0.01), split(a, 0.01), split(b, 0.01), split(b, -0.01), a.up, C.deep, STUFF.wood)
    distance += length
    if (i === st.length - 1) {
      for (let j = 0; j < 56; j++) {
        const x = (j / 56 - 0.5) * 1.91 * half
        const w = 0.025 + 0.16 * dice(j * 7)
        const worn = 0.02 + 0.32 * dice(j) * Math.max(0, 1 - Math.abs(x / half))
        const tip = (u: number, d: number) => mix3(at(b, u, 0.012), at(a, u, 0.012), d / length)
        s.quad(tip(x, 0), tip(x + w, 0), tip(x + 0.85 * w, worn), tip(x + 0.2 * w, worn * dice(j + 5)),
          b.up, j % 3 ? pale : ply, STUFF.wood)
      }
    }
    for (const k of [-1, 1]) {
      const edge = k * (half + 0.012)
      for (let j = 0; j < 4; j++) {
        const h = -0.035 - j * 0.038
        s.quad(at(a, edge, h), at(b, edge, h), at(b, edge, h - 0.038), at(a, edge, h - 0.038),
          mul(a.right, k), j % 2 ? ply : pale, STUFF.wood)
      }
      // A steel screw head, catching light on the underside of its slot.
      if (i % 2) {
        const centre = at(a, k * (half - 0.495), 0.013), along = cross(a.up, a.right)
        const point = (x: number, z: number) => add(add(centre, along, x), a.right, z)
        const rim = (j: number) => point(0.071 * Math.cos(j * Math.PI / 4), 0.071 * Math.sin(j * Math.PI / 4))
        s.room(24)
        for (let j = 0; j < 8; j++) for (const q of [centre, rim(j), rim(j + 1)])
          s.corner(...q, ...a.up, j < 4 ? C.steel : C.deep, STUFF.metal)
      }
      // Two broken trails, fading as the tyres leave the curve.
      const rub = (j: number) => 0.51 * Math.sin(j * 0.29) + k * 1.32
      if (i % 11 === 3 || i < 2 || i >= st.length - 1) continue
      for (const d of [0, 0.16]) {
        const u = rub(i - 1) + d, v = rub(i) + d
        const w = (d ? 0.045 : 0.135) * (0.8 + 0.2 * Math.sin(i * 14))
        patch(s, [at(a, u, 0.012), at(b, v, 0.012), at(b, v + w, 0.012), at(a, u + w, 0.012)],
          [a.up, b.up, b.up, a.up], mix3(C.ink, C.blue, 0.35 + 0.17 * Math.sin(i)), STUFF.rubber)
      }
    }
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
  const bar = (x: number, y: number, r: V3, c: RGB, roll = 0) => box(s, within(f, x, y, roll), r, c, STUFF.metal)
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

/** Something small that is seen only from `seen` metres on: a still shape is seen from 120 at the least (land/blocks.ts), a copy from wherever it says. `draw` in the axes of the map, round a point. */
export function closeBy(site: Site, id: string, [x, y, z]: V3, seen: number, draw: (s: Sink) => void): void {
  site.put({ id, seen, draw(s) {
    const from = s.n
    draw(s)
    for (let i = from; i < s.n; i += FLOATS) (s.data[i] -= x), (s.data[i + 1] -= y), (s.data[i + 2] -= z)
  } }, x, z, { abs: true, y })
}

/** A pole one never comes near: three sides are enough. */
export function strut(s: Sink, a: V3, b: V3, r: number, c: RGB, stuff: number = STUFF.metal): void {
  const go = unit(sub(b, a)), x = unit(cross(go, Math.abs(go[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), y = cross(x, go)
  const way = (i: number): V3 => add(mul(x, Math.cos(i * 2.0944)), y, Math.sin(i * 2.0944))
  for (let i = 0; i < 3; i++) {
    const [n, m] = [way(i), way(i + 1)]
    patch(s, [add(a, n, r), add(b, n, r), add(b, m, r), add(a, m, r)], [n, n, m, m], c, stuff)
  }
}

/** A block with its foot at y0. */
export function slab(s: Sink, x0: number, x1: number, y0: number, y1: number,
  z0: number, z1: number, c: RGB, stuff: number = STUFF.wood): void {
  box(s, turned([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], 0), [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], c, stuff)
}
