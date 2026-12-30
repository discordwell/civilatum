// The frames of toys.ts and the materials of world/types.ts.
import { add, along, atIn, box, cross, dirIn, hex, mul, sub, tube, unit, type Frame, type RGB,
  Sink, type V3 } from '../../deadwatch/ending/mesh'
export { at } from '../toys'

// For the view of the whole basket, small fittings have square corners and fewer facets.
export class Distant extends Sink {}

/** Store just the cut part, without the builder's spare room, for all its later impressions. */
export function partOf(build: (s: Sink) => void, far = false): Sink {
  const s = far ? new Distant() : new Sink()
  build(s)
  s.data = s.data.slice(0, s.n)
  return s
}

export const tau = Math.PI * 2
export const sides = [-1, 1]
export const ink = hex(0x302035), tyreBlack = hex(0x25283e), metal = hex(0x9ab0c9), white = hex(0xfff5d7)
export const red = hex(0xef273a), orange = hex(0xff6018), gold = hex(0xffbd17), green = hex(0x1dc471)
export const blue = hex(0x2374de), teal = hex(0x0a9b9a), pink = hex(0xff6882), violet = hex(0x8247b5)
export const oak = hex(0x934031), honey = hex(0xe58437), wheat = hex(0xffbf67)

export function line(s: Sink, f: Frame, a: V3, b: V3, r: number, c: RGB, n = 6, stuff = 0) {
  const first = Math.abs(unit(sub(b, a))[0]) > 0.9 ? f.y : f.x
  tube(s, along([atIn(f, a), atIn(f, b)], () => r, first), { c, segs: n, stuff })
}

export function tri(s: Sink, a: V3, b: V3, d: V3, n: V3, c: RGB, stuff = 0) {
  s.room(3)
  s.corner(a[0], a[1], a[2], n[0], n[1], n[2], c, stuff)
  s.corner(b[0], b[1], b[2], n[0], n[1], n[2], c, stuff)
  s.corner(d[0], d[1], d[2], n[0], n[1], n[2], c, stuff)
}

// The shapes below are made anew for whoever moves, many hundred times a picture. So what is the same each time (where the corners of such a shape lie, and in which
// order they come) is looked up in a table, and the rest is written straight into the sink: no lists in between (2026-12-30; two thirds of the time of all who move).

/** Where the corners of a block are: which way from its middle along each axis, and the axis they face along. */
const BLOCK: readonly number[] = (() => {
  const out: number[] = []
  const put = (i: number, sign: number[]) => out.push(sign[0], sign[1], sign[2], i)
  for (let i = 0; i < 3; i++) for (const side of sides) {
    const j = (i + 1) % 3, k = (j + 1) % 3
    const corner = (x: number, y: number) => {
      const p = [side, side, side]
      p[j] = x
      p[k] = y
      return p
    }
    const a = corner(-1, -1), b = corner(1, -1), d = corner(1, 1), h = corner(-1, 1)
    for (const p of [a, b, d, a, d, h]) put(i, p)
    for (const [u, v] of [[a, h], [b, d]]) {
      put(i, u)
      put(i, v)
      put(j, v)
      put(i, u)
      put(j, v)
      put(j, u)
      if (!i) for (const p of [u, v]) for (const face of [0, 1, 2]) put(face, p)
    }
  }
  return out
})()
// Cut the twelve edges off a box. Interpolate around the bevel, keep the six big faces flat.
export function block(s: Sink, f: Frame, r: V3, c: RGB, bevel = 0.08, stuff = 0) {
  if (s instanceof Distant) return box(s, f, r, c, stuff)
  const e = Math.min(bevel, r[0], r[1], r[2]) * 0.95
  const { x, y, z, o } = f
  s.room(132)
  for (let i = 0; i < BLOCK.length; i += 4) {
    const u = BLOCK[i], v = BLOCK[i + 1], w = BLOCK[i + 2], a = BLOCK[i + 3]
    const p = u * (r[0] - (a === 0 ? 0 : e)), q = v * (r[1] - (a === 1 ? 0 : e)), t = w * (r[2] - (a === 2 ? 0 : e))
    const n = a === 0 ? x : a === 1 ? y : z, k = a === 0 ? u : a === 1 ? v : w
    s.corner(o[0] + (x[0] * p + y[0] * q + z[0] * t), o[1] + (x[1] * p + y[1] * q + z[1] * t), o[2] + (x[2] * p + y[2] * q + z[2] * t), n[0] * k, n[1] * k, n[2] * k, c, stuff)
  }
}

/** Sine and cosine all the way round, in n steps: cos, sin, cos, sin... */
const rounds = new Map<number, Float64Array>()
function round(n: number): Float64Array {
  let it = rounds.get(n)
  if (!it) {
    it = new Float64Array(2 * n)
    for (let i = 0; i < n; i++) {
      it[2 * i] = Math.cos(tau * i / n)
      it[2 * i + 1] = Math.sin(tau * i / n)
    }
    rounds.set(n, it)
  }
  return it
}
/** Places and normals on their way into the sink, six numbers each. */
let work = new Float64Array(6 * 1024)
const room = (points: number): Float64Array => (work.length >= 6 * points ? work : (work = new Float64Array(12 * points)))
/** Point `a` of the work with the normal of point `b`. */
function put(s: Sink, w: Float64Array, a: number, b: number, c: RGB, stuff: number) {
  a *= 6
  b *= 6
  s.corner(w[a], w[a + 1], w[a + 2], w[b + 3], w[b + 4], w[b + 5], c, stuff)
}

// Turn [height, radius, colour and material to next row] about local y. Horizontal steps make sharp paintable rims.
// 'loop' closes the section back on itself, leaving a real hole.
type Row = [number, number, RGB?, number?]
export function lathe(s: Sink, f: Frame, rows: Row[], c: RGB, n = 16, stuff = 0,
  ends: 'both' | 'loop' | 'top' | 'none' = 'both') {
  if (s instanceof Distant) n = Math.max(5, Math.ceil(n * 0.52))
  const { x, y: up, z, o } = f
  const cs = round(n), last = rows.length - 1
  // First every ring's places, then for each row the normals of the band from it to the next one.
  const w = room(n * rows.length)
  for (let i = 0, a = 0; i <= last; i++) {
    const [y, r] = rows[i]
    const [ox, oy, oz] = [o[0] + up[0] * y, o[1] + up[1] * y, o[2] + up[2] * y]
    for (let k = 0; k < n; k++, a += 6) {
      const p = cs[2 * k], q = cs[2 * k + 1]
      w[a] = ox + (x[0] * p + z[0] * q) * r
      w[a + 1] = oy + (x[1] * p + z[1] * q) * r
      w[a + 2] = oz + (x[2] * p + z[2] * q) * r
    }
  }
  for (let i = 0; i < last + Number(ends === 'loop'); i++) {
    const j = (i + 1) % rows.length
    const [y, r, paint = c, material = stuff] = rows[i]
    const rise = rows[j][0] - y, in_ = r - rows[j][1]
    for (let k = 0, a = i * n * 6; k < n; k++, a += 6) {
      const p = cs[2 * k], q = cs[2 * k + 1]
      const nx = (x[0] * p + z[0] * q) * rise + up[0] * in_, ny = (x[1] * p + z[1] * q) * rise + up[1] * in_, nz = (x[2] * p + z[2] * q) * rise + up[2] * in_
      const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
      w[a + 3] = nx * l
      w[a + 4] = ny * l
      w[a + 5] = nz * l
    }
    s.room(n * 6)
    const [a, b] = [i * n, j * n]
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n
      put(s, w, a + k, a + k, paint, material)
      put(s, w, a + q, a + q, paint, material)
      put(s, w, b + q, a + q, paint, material)
      put(s, w, a + k, a + k, paint, material)
      put(s, w, b + q, a + q, paint, material)
      put(s, w, b + k, a + k, paint, material)
    }
  }
  if (ends === 'loop' || ends === 'none') return
  for (const i of ends === 'both' ? [0, last] : [last]) {
    const k = i ? 1 : -1, paint = rows[i][2] ?? c, a = i * n * 6
    s.room(3 * (n - 2))
    for (let q = 2; q < n; q++) for (const b of [a, a + 6 * (q - 1), a + 6 * q]) s.corner(w[b], w[b + 1], w[b + 2], up[0] * k, up[1] * k, up[2] * k, paint, stuff)
  }
}

/** A ball of one, n slices and so many rows: its points, and in which order they are drawn. */
const balls = new Map<number, { at: Float64Array; order: Uint16Array }>()
function ball(n: number, rows: number) {
  let it = balls.get(n * 1000 + rows)
  if (it) return it
  const at = new Float64Array(3 * n * (rows + 1)), order: number[] = []
  for (let j = 0, a = 0; j <= rows; j++) for (let i = 0; i < n; i++) {
    const t = Math.PI * j / rows
    at[a++] = Math.sin(t) * Math.cos(tau * i / n)
    at[a++] = Math.cos(t)
    at[a++] = Math.sin(t) * Math.sin(tau * i / n)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n, [a, b] = [j * n, (j + 1) * n]
    if (j) order.push(a + i, a + k, b + k)
    if (j + 1 < rows) order.push(a + i, b + k, b + i)
  }
  balls.set(n * 1000 + rows, it = { at, order: Uint16Array.from(order) })
  return it
}
// A small smooth ellipsoid. A single triangle at each pole per slice, no collapsed faces.
export function puff(s: Sink, f: Frame, [a, b, d]: V3, c: RGB, n = 8, stuff = 0, rows = Math.ceil(n / 2)) {
  if (s instanceof Distant) {
    n = Math.max(5, Math.ceil(n * 0.61))
    rows = Math.max(3, Math.ceil(n / 2))
  }
  const { at, order } = ball(n, rows), { x, y, z, o } = f
  const w = room(at.length / 3)
  for (let i = 0, k = 0; i < at.length; i += 3, k += 6) {
    const u = at[i], v = at[i + 1], t = at[i + 2]
    const px = a * u, py = b * v, pz = d * t, qx = u / a, qy = v / b, qz = t / d
    w[k] = o[0] + (x[0] * px + y[0] * py + z[0] * pz)
    w[k + 1] = o[1] + (x[1] * px + y[1] * py + z[1] * pz)
    w[k + 2] = o[2] + (x[2] * px + y[2] * py + z[2] * pz)
    const nx = x[0] * qx + y[0] * qy + z[0] * qz, ny = x[1] * qx + y[1] * qy + z[1] * qz, nz = x[2] * qx + y[2] * qy + z[2] * qz
    const l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
    w[k + 3] = nx * l
    w[k + 4] = ny * l
    w[k + 5] = nz * l
  }
  s.room(order.length)
  for (let i = 0; i < order.length; i++) put(s, w, order[i], order[i], c, stuff)
}

export function face(s: Sink, a: V3, b: V3, c: V3, d: V3, tint: RGB, stuff = 0) {
  s.quad(a, b, c, d, unit(cross(sub(b, a), sub(d, a))), tint, stuff)
}
