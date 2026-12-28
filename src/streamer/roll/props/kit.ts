// Same frames and paint as toys.ts. Matte 0, enamel 1, cheese 2, unlit 3, water 4.
import { add, along, atIn, box, cross, dirIn, hex, mul, sub, tube, unit, type Frame, type RGB,
  Sink, type V3 } from '../../deadwatch/ending/mesh'
export { at } from '../toys'

// For the view of the whole basket, small fittings have square corners and fewer facets.
export class Distant extends Sink {}

export const tau = Math.PI * 2
export const sides = [-1, 1]
export const ink = hex(0x302035), tyreBlack = hex(0x25283e), metal = hex(0x9ab0c9), white = hex(0xfff5d7)
export const red = hex(0xef273a), orange = hex(0xff6018), gold = hex(0xffbd17), green = hex(0x1dc471)
export const blue = hex(0x2374de), teal = hex(0x0a9b9a), pink = hex(0xff6882), violet = hex(0x8247b5)
export const oak = hex(0x934031), honey = hex(0xe58437), wheat = hex(0xffbf67)

export function line(s: Sink, f: Frame, a: V3, b: V3, r: number, c: RGB, n = 6) {
  const first = Math.abs(unit(sub(b, a))[0]) > 0.9 ? f.y : f.x
  tube(s, along([atIn(f, a), atIn(f, b)], () => r, first), { c, segs: n })
}

export function tri(s: Sink, a: V3, b: V3, d: V3, n: V3, c: RGB, stuff = 0) {
  s.room(3)
  for (const p of [a, b, d]) s.corner(...p, ...n, c, stuff)
}

// Cut the twelve edges off a box. Interpolate around the bevel, keep the six big faces flat.
export function block(s: Sink, f: Frame, r: V3, c: RGB, bevel = 0.08, stuff = 0) {
  if (s instanceof Distant) return box(s, f, r, c, stuff)
  const e = Math.min(bevel, ...r) * 0.95
  const axis = [f.x, f.y, f.z]
  s.room(132)
  const put = (i: number, sign: number[]) => {
    const d = (k: number) => sign[k] * (r[k] - (i === k ? 0 : e))
    s.corner(...atIn(f, [d(0), d(1), d(2)]), ...mul(axis[i], sign[i]), c, stuff)
  }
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
}

// Turn [height, radius, colour to next row] about local y. Horizontal steps make sharp paintable rims.
// 'loop' closes the section back on itself, leaving a real hole.
type Row = [number, number, RGB?]
export function lathe(s: Sink, f: Frame, rows: Row[], c: RGB, n = 16, stuff = 0,
  ends: 'both' | 'loop' | 'top' | 'none' = 'both') {
  if (s instanceof Distant) n = Math.max(5, Math.ceil(n * 0.52))
  const dirs = Array.from({ length: n }, (_, i) =>
    dirIn(f, [Math.cos(tau * i / n), 0, Math.sin(tau * i / n)]))
  const rings = rows.map(([y, r]) => dirs.map(d => add(add(f.o, f.y, y), d, r)))
  const last = rows.length - 1
  for (let i = 0; i < last + Number(ends === 'loop'); i++) {
    const j = (i + 1) % rows.length
    const [y, r, paint = c] = rows[i]
    const normals = dirs.map(d => unit(add(mul(d, rows[j][0] - y), f.y, r - rows[j][1])))
    s.room(n * 6)
    const put = (a: number, k: number) => s.corner(...rings[a][k], ...normals[k], paint, stuff)
    for (let k = 0; k < n; k++) {
      const q = (k + 1) % n
      put(i, k)
      put(i, q)
      put(j, q)
      put(i, k)
      put(j, q)
      put(j, k)
    }
  }
  if (ends === 'loop' || ends === 'none') return
  for (const i of ends === 'both' ? [0, last] : [last]) {
    const ring = rings[i]
    for (let k = 2; k < n; k++)
      tri(s, ring[0], ring[k - 1], ring[k], i ? f.y : mul(f.y, -1), rows[i][2] ?? c, stuff)
  }
}

// A small smooth ellipsoid. A single triangle at each pole per slice, no collapsed faces.
export function puff(s: Sink, f: Frame, [x, y, z]: V3, c: RGB, n = 8, stuff = 0, rows = Math.ceil(n / 2)) {
  if (s instanceof Distant) {
    n = Math.max(5, Math.ceil(n * 0.61))
    rows = Math.max(3, Math.ceil(n / 2))
  }
  const grid = Array.from({ length: rows + 1 }, (_, j) => {
    const t = Math.PI * j / rows
    return Array.from({ length: n }, (_, i) => {
      const u = Math.sin(t) * Math.cos(tau * i / n), v = Math.cos(t), w = Math.sin(t) * Math.sin(tau * i / n)
      return { p: atIn(f, [x * u, y * v, z * w]), normal: unit(dirIn(f, [u / x, v / y, w / z])) }
    })
  })
  s.room(6 * n * (rows - 1))
  const put = (j: number, i: number) => {
    const { p, normal } = grid[j][i]
    s.corner(...p, ...normal, c, stuff)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
    const k = (i + 1) % n
    if (j) {
      put(j, i)
      put(j, k)
      put(j + 1, k)
    }
    if (j + 1 < rows) {
      put(j, i)
      put(j + 1, k)
      put(j + 1, i)
    }
  }
}

export function face(s: Sink, a: V3, b: V3, c: V3, d: V3, tint: RGB, stuff = 0) {
  s.quad(a, b, c, d, unit(cross(sub(b, a), sub(d, a))), tint, stuff)
}
