import { along, atIn, mix3, unit, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'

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

/** Rock as rain and wind leave it: hard layers that stand out over soft ones. `rows`: how high each layer begins (0 to 1), how far out it reaches, and its colour. */
export type Layer = readonly [up: number, out: number, c: RGB]
export function crag(s: Sink, f: Frame, r: number, high: number, layers: readonly Layer[], { seed = 0, long = 1, n = 18, stuff = 0 } = {}): void {
  const wide = (k: number, j: number): number => {
    const a = (k / n) * Math.PI * 2
    return r * layers[j]![1] * (1 + 0.15 * Math.sin(a * 2 + seed * 1.7) + 0.09 * Math.sin(a * 5 + seed * 3.1) + 0.045 * Math.sin(a * 9 + seed + j * 1.3) + 0.02 * Math.sin(k * 12.9 + j * 7.1 + seed))
  }
  const at = (k: number, j: number): V3 => {
    const a = (k / n) * Math.PI * 2, w = wide(k % n, j)
    return atIn(f, [Math.cos(a) * w * long, (layers[j]![0] + 0.012 * Math.sin(k * 5.3 + j * 2.9 + seed)) * high, Math.sin(a) * w])
  }
  for (let j = 0; j < layers.length - 1; j++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [at(k, j), at(k + 1, j), at(k + 1, j + 1), at(k, j + 1)]
    const u: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]
    const m = unit([v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]])
    s.quad(a, b, c, d, m, mix3(layers[j]![2], [0.45, 0.2, 0.25], 0.1 * (0.5 + 0.5 * Math.sin(k * 3.7 + j * 1.9 + seed))), stuff)
  }
  const last = layers.length - 1, [y, , c] = layers[last]!, m = atIn(f, [0, (y + 0.015) * high, 0])
  s.room(n * 3)
  for (let k = 0; k < n; k++) for (const q of [m, at(k, last), at(k + 1, last)]) s.corner(...q, ...f.y, c, stuff)
}
/** The colours of this desert, from its foot up. */
export const STRATA: readonly Layer[] = [[-0.24, 1.3, [0.62, 0.27, 0.24]], [0.02, 1.13, [0.78, 0.36, 0.25]], [0.16, 1, [0.86, 0.43, 0.28]], [0.3, 0.97, [0.66, 0.29, 0.25]], [0.34, 1.05, [0.93, 0.52, 0.33]], [0.52, 1.02, [0.72, 0.32, 0.25]],
  [0.57, 0.93, [0.88, 0.46, 0.3]], [0.78, 0.9, [0.7, 0.32, 0.26]], [0.82, 0.99, [0.97, 0.62, 0.4]], [0.95, 0.96, [0.97, 0.62, 0.4]], [1, 0.82, [0.99, 0.7, 0.47]]]

/** A stem with ribs along points, thinner at its tip: light on their backs, dark between them. */
export function ribbed(s: Sink, points: readonly V3[], r: number, ribs: number, light: RGB, dark: RGB, stuff = 0): void {
  const rings = along(points, (u) => u, [1, 0, 0]), last = points.length - 1, n = ribs * 2
  const thick = (i: number): number => r * (i === last ? 0.1 : i === last - 1 ? 0.74 : 1)
  const at = (i: number, k: number): V3 => {
    const q = rings[i]!, a = ((k % n) / n) * Math.PI * 2, d = thick(i) * (k % 2 ? 0.8 : 1.08), [c, w] = [Math.cos(a) * d, Math.sin(a) * d]
    return [q.o[0] + q.x[0] * c + q.z[0] * w, q.o[1] + q.x[1] * c + q.z[1] * w, q.o[2] + q.x[2] * c + q.z[2] * w]
  }
  const out = (i: number, k: number): V3 => {
    const q = rings[i]!, a = (k / n) * Math.PI * 2, [c, w] = [Math.cos(a), Math.sin(a)], up = i >= last - 1 ? 0.8 : 0
    const t = [0, 1, 2].map((v) => points[Math.min(last, i + 1)]![v]! - points[Math.max(0, i - 1)]![v]!), l = Math.hypot(t[0]!, t[1]!, t[2]!) || 1
    return unit([q.x[0] * c + q.z[0] * w + (t[0]! / l) * up, q.x[1] * c + q.z[1] * w + (t[1]! / l) * up, q.x[2] * c + q.z[2] * w + (t[2]! / l) * up])
  }
  s.room(last * n * 6)
  for (let i = 0; i < last; i++) for (let k = 0; k < n; k++) {
    // Each side of a rib looks half way to the next groove.
    const m = k + (k % 2 ? 1.15 : -0.15)
    for (const [j, e] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]] as const) s.corner(...at(j, e), ...out(j, e % 2 ? m : e), e % 2 ? dark : light, stuff)
  }
}
