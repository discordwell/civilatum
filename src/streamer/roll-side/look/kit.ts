// Toy shapes on top of the endings' mesh: blocks with soft edges, drums, studs, sheets. A block without a soft edge
// looks like a computer; one with it looks like something you could pick up.
import {
  add,
  along,
  atIn,
  cross,
  dirIn,
  mul,
  shade,
  tube,
  turned,
  unit,
  type Frame,
  type RGB,
  type Ring,
  type Sink,
  type V3,
} from '../../deadwatch/ending/mesh'
import { STUFF } from './shaders'

export const put = (x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): Frame =>
  turned([x, y, z], yaw, pitch, roll)

const tri = (s: Sink, a: V3, b: V3, c: V3, na: V3, nb: V3, nc: V3, tint: RGB, stuff: number): void => {
  s.room(3)
  s.corner(...a, ...na, tint, stuff)
  s.corner(...b, ...nb, tint, stuff)
  s.corner(...c, ...nc, tint, stuff)
}
export const face = (s: Sink, a: V3, b: V3, c: V3, d: V3, tint: RGB, stuff: number, flip = false): void => {
  const n = unit(cross(add(b, a, -1), add(d, a, -1)))
  s.quad(a, b, c, d, flip ? mul(n, -1) : n, tint, stuff)
}

/** A block with its middle at the frame's; `r` is half of each side, `soft` how much of the edge is taken off. */
export function block(s: Sink, f: Frame, r: V3, c: RGB, stuff: number = STUFF.plastic, soft = 0.05): void {
  const e = Math.min(soft, r[0] * 0.5, r[1] * 0.5, r[2] * 0.5)
  const axes = [f.x, f.y, f.z] as const
  const at = (p: V3): V3 => atIn(f, p)
  const pick = (i: number, a: number, j: number, b: number, k: number, d: number): V3 => {
    const v = [0, 0, 0]
    v[i] = a
    v[j] = b
    v[k] = d
    return v as unknown as V3
  }
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3
    const k = (i + 2) % 3
    for (const q of [1, -1]) {
      const n = mul(axes[i]!, q)
      const [u, v] = [r[j]! - e, r[k]! - e]
      const P = (a: number, b: number): V3 => at(pick(i, r[i]! * q, j, a * u, k, b * v))
      s.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), n, c, stuff)
      // The edge towards j, once for each pair of sides.
      for (const w of [1, -1]) {
        const m = mul(axes[j]!, w)
        const A = (b: number): V3 => at(pick(i, r[i]! * q, j, w * u, k, b * v))
        const B = (b: number): V3 => at(pick(i, q * (r[i]! - e), j, w * r[j]!, k, b * v))
        tri(s, A(-1), A(1), B(1), n, n, m, c, stuff)
        tri(s, A(-1), B(1), B(-1), n, m, m, c, stuff)
      }
    }
  }
  for (const x of [1, -1])
    for (const y of [1, -1])
      for (const z of [1, -1]) {
        const [nx, ny, nz] = [mul(f.x, x), mul(f.y, y), mul(f.z, z)]
        tri(
          s,
          at([x * r[0], y * (r[1] - e), z * (r[2] - e)]),
          at([x * (r[0] - e), y * r[1], z * (r[2] - e)]),
          at([x * (r[0] - e), y * (r[1] - e), z * r[2]]),
          nx,
          ny,
          nz,
          c,
          stuff,
        )
      }
}

/** A drum along a line, its edges soft. */
export function drum(
  s: Sink,
  a: V3,
  b: V3,
  r: number,
  c: RGB,
  stuff: number = STUFF.plastic,
  segs = 14,
  soft = 0.12,
  r2 = r,
): void {
  const t = unit(add(b, a, -1))
  const e = Math.min(soft, r * 0.45)
  const first: V3 = Math.abs(t[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0]
  const at = [a, add(a, t, e * 0.35), add(a, t, e), add(b, t, -e), add(b, t, -e * 0.35), b]
  const size = [r - e, r - e * 0.3, r, r2, r2 - e * 0.3, r2 - e]
  tube(
    s,
    along(at, (u) => size[Math.round(u * 5)]!, first),
    { c, stuff, segs },
  )
}

/** Knobs in rows on a top face. */
export function studs(
  s: Sink,
  f: Frame,
  w: number,
  d: number,
  pitch: number,
  c: RGB,
  stuff: number = STUFF.plastic,
  r = pitch * 0.3,
  h = pitch * 0.2,
): void {
  const [nx, nz] = [Math.max(1, Math.round((2 * w) / pitch)), Math.max(1, Math.round((2 * d) / pitch))]
  for (let i = 0; i < nx; i++)
    for (let k = 0; k < nz; k++) {
      const o: V3 = [(i + 0.5 - nx / 2) * ((2 * w) / nx), 0, (k + 0.5 - nz / 2) * ((2 * d) / nz)]
      knob(s, f, o, r, h, c, stuff)
    }
}
function knob(s: Sink, f: Frame, o: V3, r: number, h: number, c: RGB, stuff: number): void {
  const n = 9
  s.room(n * 9)
  const top = atIn(f, [o[0], o[1] + h, o[2]])
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 6.2832, ((i + 1) / n) * 6.2832]
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]
    const [na, nb] = [dirIn(f, [ca, 0, sa]), dirIn(f, [cb, 0, sb])]
    const A = atIn(f, [o[0] + ca * r, o[1], o[2] + sa * r])
    const B = atIn(f, [o[0] + cb * r, o[1], o[2] + sb * r])
    const [A1, B1] = [add(A, f.y, h), add(B, f.y, h)]
    tri(s, A, B, B1, na, nb, nb, c, stuff)
    tri(s, A, B1, A1, na, nb, na, c, stuff)
    tri(s, top, A1, B1, f.y, f.y, f.y, c, stuff)
  }
}

/** Things stacked out of rings along y: a cone, a bottle, a hat. [height, radius] from the bottom. */
export function turnedOnLathe(
  s: Sink,
  f: Frame,
  line: readonly (readonly [number, number, RGB?])[],
  c: RGB,
  stuff: number = STUFF.plastic,
  segs = 18,
  caps = true,
): void {
  const rings: Ring[] = line.map(([y, r, tint]) => ({ o: atIn(f, [0, y, 0]), x: f.x, z: f.z, rx: r, rz: r, c: tint }))
  tube(s, rings, { c, stuff, segs, caps })
}

/** A slab whose top follows a line of [x, height], from z0 (front) back to z1, down to `under` below its top. */
export function slab(
  s: Sink,
  line: readonly (readonly [number, number])[],
  z0: number,
  z1: number,
  under: number | ((x: number) => number),
  top: RGB,
  side: RGB,
  stuff: number,
  sideStuff = stuff,
  soft = 0.06,
): void {
  const low = (x: number, y: number): number => (typeof under === 'number' ? y - under : under(x))
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1]!, line[i]!]
    const n = unit([-(b[1] - a[1]), b[0] - a[0], 0])
    const N: V3 = n[1] < 0 ? mul(n, -1) : n
    const front: V3 = [0, 0, 1]
    s.quad([a[0], a[1], z0 - soft], [b[0], b[1], z0 - soft], [b[0], b[1], z1], [a[0], a[1], z1], N, top, stuff)
    const [p, q]: [V3, V3] = [
      [a[0], a[1] - soft, z0],
      [b[0], b[1] - soft, z0],
    ]
    const [p1, q1]: [V3, V3] = [
      [a[0], a[1], z0 - soft],
      [b[0], b[1], z0 - soft],
    ]
    tri(s, p, q, q1, front, front, N, top, stuff)
    tri(s, p, q1, p1, front, N, N, top, stuff)
    s.quad([a[0], low(a[0], a[1]), z0], [b[0], low(b[0], b[1]), z0], q, p, front, side, sideStuff)
  }
  for (const [e, n] of [
    [line[0]!, -1],
    [line[line.length - 1]!, 1],
  ] as const) {
    const way = (line[line.length - 1]![0] > line[0]![0] ? 1 : -1) * n
    s.quad(
      [e[0], low(e[0], e[1]), z0],
      [e[0], e[1] - soft, z0],
      [e[0], e[1], z1],
      [e[0], low(e[0], e[1]), z1],
      [way, 0, 0],
      shade(side, 0.92),
      sideStuff,
    )
  }
}
