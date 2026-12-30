import { atIn, mix3, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'

// Shapes with round edges for whatever stands near the road, and what years of rain and sand leave on them.

interface Point { x: number; z: number; nx: number; nz: number }
/** A rectangle with round corners, once round. */
export function rounded(hx: number, hz: number, r: number, k = 4): Point[] {
  const out: Point[] = []
  for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]] as const) for (let i = 0; i <= k; i++) {
    const a = ((a0 + i / k) * Math.PI) / 2, [c, n] = [Math.cos(a), Math.sin(a)]
    out.push({ x: sx * (hx - r) + c * r, z: sz * (hz - r) + n * r, nx: c, nz: n })
  }
  return out
}
/** How high, how far in from the outline, and the colour from here to the next row. */
export type Edge = readonly [y: number, inside: number, c?: RGB]
/** An outline pulled up through rows. Where two long rows meet there is an edge; a short one between them is a round one. */
export function pulled(s: Sink, f: Frame, line: readonly Point[], rows: readonly Edge[], c: RGB, stuff = 0, ends: 'both' | 'top' | 'none' = 'both'): void {
  const n = line.length, bands = rows.slice(1).map(([y, d], i) => {
    const [y0, d0] = rows[i]!, [up, in_] = [y - y0, d - d0], l = Math.hypot(up, in_) || 1
    return { out: up / l, up: in_ / l, long: l }
  })
  const joined = (i: number, own: number): readonly [number, number] => {
    const [a, b] = [bands[i - 1], bands[i]], me = bands[own]!
    if (!a || !b) return [me.out, me.up]
    // A long side stays flat up to its edge; the short one beside it takes the turn.
    if (a.long > 3 * b.long) return [a.out, a.up]
    if (b.long > 3 * a.long) return [b.out, b.up]
    if (a.long > 0.3 && b.long > 0.3) return [me.out, me.up]
    const [o, u] = [a.out + b.out, a.up + b.up], l = Math.hypot(o, u) || 1
    return [o / l, u / l]
  }
  const at = (p: Point, i: number): V3 => atIn(f, [p.x - p.nx * rows[i]![1], rows[i]![0], p.z - p.nz * rows[i]![1]])
  const normal = (p: Point, [o, u]: readonly [number, number]): V3 => [f.x[0] * p.nx * o + f.y[0] * u + f.z[0] * p.nz * o, f.x[1] * p.nx * o + f.y[1] * u + f.z[1] * p.nz * o, f.x[2] * p.nx * o + f.y[2] * u + f.z[2] * p.nz * o]
  for (let i = 0; i < bands.length; i++) {
    const paint = rows[i]![2] ?? c, [low, high] = [joined(i, i), joined(i + 1, i)]
    s.room(n * 6)
    for (let k = 0; k < n; k++) {
      const [p, q] = [line[k]!, line[(k + 1) % n]!]
      for (const [e, j, m] of [[p, i, low], [q, i, low], [q, i + 1, high], [p, i, low], [q, i + 1, high], [p, i + 1, high]] as const) s.corner(...at(e, j), ...normal(e, m), paint, stuff)
    }
  }
  if (ends === 'none') return
  for (const i of ends === 'both' ? [0, rows.length - 1] : [rows.length - 1]) {
    const m = atIn(f, [0, rows[i]![0], 0]), up: V3 = i ? f.y : [-f.y[0], -f.y[1], -f.y[2]]
    s.room(n * 3)
    for (let k = 0; k < n; k++) for (const q of [m, at(line[k]!, i), at(line[(k + 1) % n]!, i)]) s.corner(...q, ...up, rows[i]![2] ?? c, stuff)
  }
}
/** A box whose corners are round, seen from above by `r`, and its upper and lower edges by `e`. */
export function soft(s: Sink, f: Frame, [hx, hy, hz]: V3, c: RGB, r = 0.2, e = 0.08, stuff = 0, k = 3): void {
  const d = Math.min(e, hy * 0.9)
  pulled(s, f, rounded(hx, hz, Math.min(r, hx, hz) * 0.999, k), [[-hy, d], [-hy + d * 0.3, d * 0.3], [-hy + d, 0], [hy - d, 0], [hy - d * 0.3, d * 0.3], [hy, d]], c, stuff)
}
/** A tube that runs round such a corner: neon, a gutter, a rail. `out`: so far outside of it. */
export function hoop(s: Sink, f: Frame, hx: number, hz: number, r: number, out: number, thick: number, c: RGB, stuff = 0, k = 3, n = 5): void {
  const line = rounded(hx, hz, r, k)
  s.room(line.length * n * 6)
  line.forEach((p, i) => {
    const q = line[(i + 1) % line.length]!
    const put = (e: Point, j: number) => {
      const a = (j / n) * Math.PI * 2, [o, u] = [Math.cos(a), Math.sin(a)]
      const normal: V3 = [f.x[0] * e.nx * o + f.y[0] * u + f.z[0] * e.nz * o, f.x[1] * e.nx * o + f.y[1] * u + f.z[1] * e.nz * o, f.x[2] * e.nx * o + f.y[2] * u + f.z[2] * e.nz * o]
      s.corner(...atIn(f, [e.x + e.nx * (out + o * thick), u * thick, e.z + e.nz * (out + o * thick)]), ...normal, c, stuff)
    }
    for (let j = 0; j < n; j++) for (const [e, v] of [[p, j], [q, j], [q, j + 1], [p, j], [q, j + 1], [p, j + 1]] as const) put(e, v)
  })
}
/** Something ran down a wall here. The frame lies in the wall, x to the right, y up, z out of it: from its middle so far to each side and down, dark above and gone below. */
export function streak(s: Sink, f: Frame, x: number, y: number, wide: number, long: number, wall: RGB, dirt: RGB, much = 0.6, stuff = 0): void {
  const dark = mix3(wall, dirt, much), half = mix3(wall, dirt, much * 0.55), z = 0.012
  const p = (u: number, v: number): V3 => atIn(f, [x + u * wide, y - v * long, z])
  const quad = (a: readonly [number, number, RGB], b: readonly [number, number, RGB], c: readonly [number, number, RGB], d: readonly [number, number, RGB]) => {
    s.room(6)
    for (const q of [a, b, c, a, c, d]) s.corner(...p(q[0], q[1]), ...f.z, q[2], stuff)
  }
  quad([-0.5, 0.4, half], [0.5, 0.45, half], [0.55, 0, dark], [-0.6, 0, dark])
  quad([-0.2, 1, wall], [0.12, 1, wall], [0.5, 0.45, half], [-0.5, 0.4, half])
}
/** A flat piece on the ground with a ragged round edge: oil, a patch of tar, a wet spot. `y` is how high each point of it lies. */
export function blot(s: Sink, x: number, z: number, r: number, c: RGB, high: (x: number, z: number) => number, { seed = 0, long = 1, yaw = 0, stuff = 0, n = 14, rough = 0.22 } = {}): void {
  const [cs, sn] = [Math.cos(yaw), -Math.sin(yaw)]
  const p = (k: number, u: number): V3 => {
    const a = (k / n) * Math.PI * 2, d = r * u * (1 + rough * Math.sin(k * 2.3 + seed) * Math.cos(k * 1.1 + seed * 2.7))
    const [q, w] = [Math.cos(a) * d * long, Math.sin(a) * d], [px, pz] = [x + q * cs - w * sn, z + q * sn + w * cs]
    return [px, high(px, pz), pz]
  }
  s.room(n * 3)
  for (let k = 0; k < n; k++) for (const q of [p(0, 0), p(k, 1), p((k + 1) % n, 1)]) s.corner(...q, 0, 1, 0, c, stuff)
}
export const facing = (f: Frame, o: V3, x: V3, y: V3): Frame => ({ o: atIn(f, o), x: unit(x), y: unit(y), z: unit([x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]) })
