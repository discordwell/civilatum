// The sculptor's hands: lumps of clay that melt into one skin, soft limbs, wire and thread. Numbers in, corners out, no graphics card:
// a figure is made once while the page loads (draw/troupe.ts), or in Node.
import { add, cross, dot, len, mul, sub, turned, unit, type V3 } from '../../../deadwatch/ending/mesh'

/** One lump. It melts into those before it. */
export interface Lump<B extends string = string> {
  at: V3
  /** Half its length, height and width; one number for a ball. */
  r: number | V3
  /** How it lies: yaw, pitch and roll, as `turned` takes them. */
  turn?: readonly [yaw: number, pitch?: number, roll?: number]
  /** A sausage from `at` to there, `r` thick at its beginning and `thin` at its end. */
  to?: V3
  thin?: number
  /** A box with those sides and its corners rounded by so much. */
  box?: number
  /** How far it runs into the others, in metres; the skin's own when left out. */
  soft?: number
  /** Taken away instead of put on. */
  cut?: boolean
  bone?: B
}

/** Numbers to a corner: place 3, normal 3, how open it lies 1, bones 3, weights 2 (the third is what is left), stuff 1, paints 1, wrap 3, marks 4. */
export const NUMBERS = 21
export const AT = { place: 0, normal: 3, open: 6, bones: 7, weights: 10, stuff: 12, paints: 13, wrap: 14, marks: 17 } as const
/** How open a corner of a limb is: nobody knows where it will be, so `fold` leaves it alone. */
const LIMP = 0.96
export interface Mesh { data: Float32Array; ix: Uint32Array }

/** Everything made so far, corner by corner. */
export class Heap {
  data = new Float32Array(NUMBERS * 1024)
  ix: number[] = []
  n = 0
  get next(): number { return this.n / NUMBERS }
  corner(p: V3, n: V3, bones: readonly number[], weights: readonly number[], coat: Coat, wrap: V3, marks: readonly number[], open = 1): void {
    if (this.n + NUMBERS > this.data.length) {
      const more = new Float32Array(this.data.length * 2)
      more.set(this.data)
      this.data = more
    }
    const d = this.data
    let i = this.n
    this.n += NUMBERS
    d[i++] = p[0]; d[i++] = p[1]; d[i++] = p[2]
    d[i++] = n[0]; d[i++] = n[1]; d[i++] = n[2]
    d[i++] = open
    d[i++] = bones[0]!; d[i++] = bones[1] ?? bones[0]!; d[i++] = bones[2] ?? bones[0]!
    d[i++] = weights[0]!; d[i++] = weights[1] ?? 0
    d[i++] = coat.stuff; d[i++] = coat.paints
    d[i++] = wrap[0]; d[i++] = wrap[1]; d[i++] = wrap[2]
    d[i++] = marks[0]!; d[i++] = marks[1]!; d[i++] = marks[2]!; d[i++] = marks[3]!
  }
  /** A net of points, `wide` + 1 to a row, as triangles. */
  net(first: number, wide: number, high: number, flip = false): void {
    for (let i = 0; i < high; i++) for (let j = 0; j < wide; j++) {
      const a = first + i * (wide + 1) + j, b = a + 1, c = a + wide + 1, d = c + 1
      if (flip) this.ix.push(a, c, b, b, c, d)
      else this.ix.push(a, b, c, b, d, c)
    }
  }
}

interface Made { kind: 0 | 1 | 2; o: V3; x: V3; y: V3; z: V3; r: V3; /** One over each of `r`. */ u: V3; thin: number; round: number; soft: number; cut: boolean; bone: number; ba: V3; bb: number; /** No point of it is farther from `o`. */ size: number }
const EGG = 0, BOX = 1, SAUSAGE = 2
const made = (l: Lump, soft: number, bone: number): Made => {
  const f = turned(l.at, ...((l.turn ?? [0]) as [number]))
  const r: V3 = typeof l.r === 'number' ? [l.r, l.r, l.r] : l.r, thin = l.thin ?? r[0]
  const ba = l.to ? sub(l.to, l.at) : [0, 0, 0] as const
  return { kind: l.to ? SAUSAGE : l.box === undefined ? EGG : BOX, o: l.at, x: f.x, y: f.y, z: f.z, r, u: [1 / r[0], 1 / r[1], 1 / r[2]], thin, round: Math.min(l.box ?? 0, ...r),
    soft: l.soft ?? soft, cut: !!l.cut, bone, ba, bb: dot(ba, ba) || 1, size: l.to ? len(ba) + Math.max(r[0], thin) : l.box === undefined ? Math.max(...r) : len(r) }
}
/** Metres to a lump, less than nothing inside. An egg's are a little wrong far away, and right where its skin is. */
function away(m: Made, px: number, py: number, pz: number): number {
  const o = m.o, dx = px - o[0], dy = py - o[1], dz = pz - o[2]
  if (m.kind === SAUSAGE) {
    const b = m.ba
    let t = (dx * b[0] + dy * b[1] + dz * b[2]) / m.bb
    t = t < 0 ? 0 : t > 1 ? 1 : t
    const x = dx - b[0] * t, y = dy - b[1] * t, z = dz - b[2] * t
    return Math.sqrt(x * x + y * y + z * z) - (m.r[0] + (m.thin - m.r[0]) * t)
  }
  const fx = m.x, fy = m.y, fz = m.z
  const x = dx * fx[0] + dy * fx[1] + dz * fx[2], y = dx * fy[0] + dy * fy[1] + dz * fy[2], z = dx * fz[0] + dy * fz[1] + dz * fz[2]
  if (m.kind === BOX) {
    const u = Math.abs(x) - m.r[0] + m.round, v = Math.abs(y) - m.r[1] + m.round, w = Math.abs(z) - m.r[2] + m.round
    const a = u > 0 ? u : 0, b = v > 0 ? v : 0, c = w > 0 ? w : 0
    return Math.sqrt(a * a + b * b + c * c) + Math.min(Math.max(u, v, w), 0) - m.round
  }
  const q = m.u, a = x * q[0], b = y * q[1], c = z * q[2], e = a * q[0], f = b * q[1], g = c * q[2]
  const k = Math.sqrt(a * a + b * b + c * c), l = Math.sqrt(e * e + f * f + g * g)
  return l < 1e-9 ? -Math.min(m.r[0], m.r[1], m.r[2]) : (k * (k - 1)) / l
}

/** Lumps as one shape: how far a point is from its skin. */
export class Shape {
  readonly lumps: readonly Made[]
  constructor(lumps: readonly Lump[], soft: number, boneOf: (name?: string) => number, private readonly rough?: (p: V3) => number, private readonly carve?: (p: V3) => number) {
    this.lumps = lumps.map((l) => made(l, soft, boneOf(l.bone)))
  }
  at(x: number, y: number, z: number): number {
    let d = Infinity
    for (const m of this.lumps) {
      const e = away(m, x, y, z)
      if (d === Infinity) { d = e; continue }
      const k = m.soft, h = k - Math.abs(m.cut ? d + e : d - e), by = h > 0 ? (h * h * 0.25) / k : 0
      d = m.cut ? Math.max(d, -e) + by : Math.min(d, e) - by
    }
    if (this.carve) d = Math.max(d, this.carve([x, y, z]))
    return this.rough ? d + this.rough([x, y, z]) : d
  }
  /** The same without what melts between them: how far it is to the nearest lump as it was. Next to a crease that grows less fast than one goes. */
  bare(x: number, y: number, z: number): number {
    let d = Infinity
    for (const m of this.lumps) { const e = away(m, x, y, z); d = m.cut ? Math.max(d, -e) : Math.min(d, e) }
    return d
  }
  /** Which way out of it is there, asked at four corners round that point. */
  slope(x: number, y: number, z: number, e = 0.004): V3 {
    const a = this.at(x + e, y - e, z - e), b = this.at(x - e, y - e, z + e), c = this.at(x - e, y + e, z - e), d = this.at(x + e, y + e, z + e), k = 1 / (4 * e)
    return [(a - b - c + d) * k, (-a - b + c + d) * k, (-a + b - c + d) * k]
  }
  /** Is anything of it that near? */
  near(x: number, y: number, z: number, by: number): boolean {
    for (const { o, size, cut } of this.lumps) if (!cut && (x - o[0]) ** 2 + (y - o[1]) ** 2 + (z - o[2]) ** 2 < (size + by) ** 2) return true
    return false
  }
  /** The box round all of it. */
  room(): [low: V3, high: V3] {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (const m of this.lumps) if (!m.cut) for (let a = 0; a < 3; a++) {
      const by = m.kind === SAUSAGE ? Math.max(m.r[0], m.thin) : Math.hypot(m.x[a]! * m.r[0], m.y[a]! * m.r[1], m.z[a]! * m.r[2]) * (m.kind === BOX ? 1.74 : 1)
      const ends = m.kind === SAUSAGE ? [m.o[a]!, m.o[a]! + m.ba[a]!] : [m.o[a]!]
      low[a] = Math.min(low[a]!, ...ends.map((v) => v - by))
      high[a] = Math.max(high[a]!, ...ends.map((v) => v + by))
    }
    return [low as unknown as V3, high as unknown as V3]
  }
  /** Which bones hold that point, the three that hold it most. */
  held(x: number, y: number, z: number): { bones: number[]; weights: number[] } {
    const near = this.lumps.filter((m) => !m.cut).map((m) => ({ bone: m.bone, d: away(m, x, y, z), soft: m.soft }))
    const least = Math.min(...near.map((n) => n.d)), by = new Map<number, number>()
    for (const n of near) by.set(n.bone, Math.max(by.get(n.bone) ?? 0, Math.exp(-(n.d - least) / Math.max(0.01, n.soft * 0.42))))
    const best = [...by].sort((a, b) => b[1] - a[1]).slice(0, 3).filter(([, w]) => w > 0.02)
    const sum = best.reduce((t, [, w]) => t + w, 0)
    return { bones: best.map(([b]) => b), weights: best.map(([, w]) => w / sum) }
  }
}

/** What a skin wants to know of each of its points. */
export interface Coat { stuff: number; paints: number; wrap(p: V3): V3; marks(p: V3): readonly number[] }

/** Puts a net over a shape, `cell` metres wide, and pulls it tight. `lies`: its pattern is no place but a way: how the hair runs there (plant.ts). */
export function* melt(into: Heap, shape: Shape, cell: number, coat: Coat, lies?: (p: V3, out: V3) => V3): Generator<void> {
  const [low, high] = shape.room(), h = cell, o = low.map((v) => v - 1.6 * h) as unknown as V3
  const [nx, ny, nz] = [0, 1, 2].map((a) => Math.ceil((high[a]! - low[a]! + 3.2 * h) / h) + 1) as unknown as V3
  const f = new Float32Array(nx * ny * nz), huge = nx * ny * shape.lumps.length > 3e4 // an ox of forty lumps and thirty metres: then even a slab is too much for one go
  let work = 0
  for (let k = 0, at = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx;) {
      const d = shape.at(o[0] + i * h, o[1] + j * h, o[2] + k * h)
      f[at++] = d
      i++
      if (huge && ++work % 900 === 0) yield
      // Far from the skin the next ones are far from it too.
      for (let far = Math.floor((Math.abs(d) * 0.55) / h) - 1; far > 0 && i < nx; far--, i++) f[at++] = d
    }
    if (k % 6 === 5) yield
  }
  const first = into.next, of = new Int32Array(nx * ny * nz).fill(-1), row = nx, slab = nx * ny
  const corners = [0, 1, row, row + 1, slab, slab + 1, slab + row, slab + row + 1]
  const edges = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]] as const
  let n = 0
  for (let k = 0; k < nz - 1; k++) {
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const at = k * slab + j * row + i
      let inside = 0
      for (let c = 0; c < 8; c++) if (f[at + corners[c]!]! < 0) inside++
      if (!inside || inside === 8) continue
      let [x, y, z, m] = [0, 0, 0, 0]
      for (const [a, b] of edges) {
        const u = f[at + corners[a]!]!, v = f[at + corners[b]!]!
        if (u < 0 === v < 0) continue
        const t = u / (u - v), p = (c: number, bit: number) => (c >> bit) & 1
        x += p(a, 0) + (p(b, 0) - p(a, 0)) * t
        y += p(a, 1) + (p(b, 1) - p(a, 1)) * t
        z += p(a, 2) + (p(b, 2) - p(a, 2)) * t
        m++
      }
      let q: V3 = [o[0] + (i + x / m) * h, o[1] + (j + y / m) * h, o[2] + (k + z / m) * h]
      // Onto the skin itself: a coarse net is as round as a fine one, only with fewer corners.
      let g: V3 = [f[at + 1]! - f[at]! + f[at + slab + row + 1]! - f[at + slab + row]!, f[at + row]! - f[at]! + f[at + slab + row + 1]! - f[at + slab + 1]!, f[at + slab]! - f[at]! + f[at + slab + row + 1]! - f[at + row + 1]!]
      for (let step = 0; step < 2; step++) q = add(q, g, -Math.max(-h, Math.min(h, shape.at(...q))) / (len(g) || 1))
      g = shape.slope(...q)
      // On a ridge, where the way out points nowhere, g is next to nothing: divided by that, one corner of a car lay 197 m away from it (2026-12-30).
      q = add(q, g, -Math.max(-h, Math.min(h, shape.at(...q))) / Math.max(0.5, dot(g, g)))
      const { bones, weights } = shape.held(...q)
      of[at] = first + n++
      if (huge && n % 60 === 0) yield
      const out = unit(g)
      into.corner(q, out, bones, weights, coat, lies ? unit(lies(q, out)) : coat.wrap(q), coat.marks(q))
    }
    if (k % 3 === 2) yield
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean): void => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return
    if (flip) into.ix.push(a, c, b, a, d, c)
    else into.ix.push(a, b, c, a, c, d)
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const at = k * slab + j * row + i, in_ = f[at]! < 0
    if (in_ !== f[at + 1]! < 0) quad(of[at - row - slab]!, of[at - slab]!, of[at]!, of[at - row]!, !in_)
    if (in_ !== f[at + row]! < 0) quad(of[at - 1 - slab]!, of[at - 1]!, of[at]!, of[at - slab]!, !in_)
    if (in_ !== f[at + slab]! < 0) quad(of[at - 1 - row]!, of[at - row]!, of[at]!, of[at - 1]!, !in_)
  }
}

/** Through points, as an arm of a clock would draw it: for horns and necks. */
export const through = (points: readonly V3[]) => (t: number): V3 => {
  const u = Math.min(points.length - 1.0001, t * (points.length - 1)), i = Math.floor(u), f = u - i
  const p = (k: number) => points[Math.max(0, Math.min(points.length - 1, i + k))]!, [a, b, c, d] = [p(-1), p(0), p(1), p(2)]
  return [0, 1, 2].map((k) => b[k]! + 0.5 * f * (c[k]! - a[k]! + f * (2 * a[k]! - 5 * b[k]! + 4 * c[k]! - d[k]! + f * (3 * (b[k]! - c[k]!) + d[k]! - a[k]!)))) as unknown as V3
}

/** What is flat of a line: `wide`, so many times as wide (across z, for a line that lies in the plane of x and y) as it is high; or `flat`, the way its width goes, half of it as long as that. */
export interface Flat { wide?: (t: number) => number; flat?: (t: number) => V3 }
/** Swept along a line: wire, thread, a brim, a strip. `closed` when its end is its beginning. */
export function sweep(into: Heap, path: (t: number) => V3, r: (t: number) => number, steps: number, sides: number, bone: number, coat: Coat, closed = false, { wide, flat }: Flat = {}): void {
  const first = into.next
  const ways = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, e = 0.0015
    const way = sub(path(closed ? (t + e) % 1 : Math.min(1, t + e)), path(closed ? (t - e + 1) % 1 : Math.max(0, t - e)))
    // A path that jumps from corner to corner goes nowhere at any of them: then its way is from the one before to the next.
    return unit(len(way) > 1e-6 ? way : sub(path(Math.min(1, (i + 1) / steps)), path(Math.max(0, (i - 1) / steps))))
  })
  let x = unit(cross(Math.abs(ways[0]![1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], ways[0]!))
  let long = 0
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, p = path(t), d = ways[i]!, thick = r(t), across = flat?.(t), half = across ? len(across) : thick * (wide?.(t) ?? 1), k = half / (thick || 1) || 1
    if (across) x = across
    x = unit(add(x, d, -dot(x, d)))
    const y = cross(d, x)
    // Where it gets thinner its skin looks ahead.
    const [a, b] = [Math.max(0, t - 0.02), Math.min(1, t + 0.02)], thins = closed ? 0 : Math.max(-3, Math.min(3, (r(a) - r(b)) / (len(sub(path(b), path(a))) || 1)))
    if (i) long += len(sub(p, path((i - 1) / steps)))
    for (let j = 0; j <= sides; j++) {
      // Its pattern is in metres, however thick it is there.
      const a = (j / sides) * Math.PI * 2, [u, v] = [Math.cos(a), Math.sin(a)], q = add(add(p, x, u * half), y, v * thick), n = unit(add(mul(x, u / k), y, v))
      into.corner(q, thins ? unit(add(n, d, thins)) : n, [bone], [1], coat, [u * (across ? half : thick), long, v * thick], coat.marks(q))
    }
  }
  into.net(first, sides, steps)
}

/** Gives every corner from there on to two bones. */
export function hold(heap: Heap, from: number, by: (p: V3) => readonly [number, number, number]): void {
  const d = heap.data
  for (let i = from; i < heap.n; i += NUMBERS) {
    const [a, b, w] = by([d[i]!, d[i + 1]!, d[i + 2]!])
    d.set([a, b, b, 1 - w, w], i + AT.bones)
  }
}

/** Turned on a lathe: `rows` of a height along the axis and a radius, from one end to the other. */
export function turn(into: Heap, at: V3, axis: V3, rows: readonly (readonly [high: number, r: number])[], sides: number, bone: number, coat: Coat, [start, end]: readonly [number, number] = [0, Math.PI * 2]): void {
  const first = into.next, y = unit(axis), x = unit(cross(Math.abs(y[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], y)), z = cross(x, y)
  rows.forEach(([h, r], i) => {
    const [a, b] = [rows[Math.max(0, i - 1)]!, rows[Math.min(rows.length - 1, i + 1)]!]
    const [dh, dr] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dh, dr) || 1
    for (let j = 0; j <= sides; j++) {
      const t = start + (j / sides) * (end - start), out = add(mul(x, Math.cos(t)), z, Math.sin(t))
      const q = add(add(at, y, h), out, r)
      into.corner(q, unit(add(mul(out, dh / l), y, -dr / l)), [bone], [1], coat, [Math.cos(t) * r, h, Math.sin(t) * r], coat.marks(q))
    }
  })
  into.net(first, sides, rows.length - 1, true)
}

/** Something cut out of a sheet: a lens, a petal, a strap. `outline` goes round its middle, x to the right as one looks at its front and y along `up`; no point of it may hide behind another. */
export interface Sheet { at: V3; out: V3; up?: V3; outline: readonly (readonly [x: number, y: number])[]; thick: number; /** How far its middle stands out. */ bulge?: number }
export function slab(into: Heap, { at, out, up = [0, 1, 0], outline, thick, bulge = 0 }: Sheet, bone: number, coat: Coat, flat: 0 | 1 | 2 = 0): void {
  const z = unit(out), x = unit(cross(up, z)), y = cross(z, x), first = into.next, n = outline.length
  const large = Math.max(...outline.map(([u, v]) => Math.hypot(u, v))), edge = Math.min(thick * 0.5, large * 0.2)
  // `flat`: it has neither a belly nor a bend, 1 near by and 2 from further away: then its middle needs no corners, and its rim fewer.
  // From the middle of its front over the rim to the middle of its back: how much of the outline, how high, and how far the normal looks to the side.
  const rows = flat > 1 ? [[0, 1, 0], [1, 1, 0.3], [1, -1, 0.3], [0, -1, 0]] as const
    : ([[0, 1, 0], [0.5, 1, 0], [1 - edge / large, 1, 0.35], [1, 0.4, 1], [1, -0.4, 1], [1 - edge / large, -1, 0.35], [0.5, -1, 0], [0, -1, 0]] as const).filter(([k]) => !flat || k !== 0.5)
  for (const [k, side, tilt] of rows) for (let j = 0; j <= n; j++) {
    const [u, v] = outline[j % n]!, l = Math.hypot(u, v) || 1, face = Math.sign(side), hump = bulge * (1 - (k * l / large) ** 2)
    const p = add(add(add(at, x, u * k), y, v * k), z, side * thick * 0.5 + hump), to = add(mul(x, u / l), y, v / l)
    // Its grain lies in the axes of the figure, as its normal does.
    into.corner(p, unit(add(mul(z, face), to, tilt * 1.4 + (face * 2 * bulge * k * l) / (large * large))), [bone], [1], coat, sub(p, at), coat.marks(p))
  }
  into.net(first, n, rows.length - 1, true)
}

/**
 * An arm or a leg, as soft as a stocking: it runs through three frames as a bow, begins at the first and ends at the last (figure.ts `bow`). Its corners know only how far out
 * they lie; how far along comes from the weights. `flush`: it goes on where another one ends, or one looks into it: it has no end of its own there.
 */
export function limb(into: Heap, bones: readonly [number, number, number], long: number, r: (t: number) => number, steps: number, sides: number, coat: Coat, flush = false): void {
  const first = into.next
  // Its beginning is a round end: wherever it comes out of him there is no edge.
  const round = [0, 0.015, 0.05], along = flush ? Array.from({ length: steps + 1 }, (_, i) => i / steps) : [...round, ...Array.from({ length: steps }, (_, i) => 0.1 + (0.9 * i) / (steps - 1))]
  for (const t of along) {
    const cap = flush ? 1 : Math.sqrt(Math.min(1, t / 0.1) * (2 - Math.min(1, t / 0.1))), k = r(t) * cap, first_ = t < 0.08 && !flush
    const slope = first_ ? 2.5 * (1 - cap) + 0.4 : (r(Math.min(1, t + 0.02)) - r(Math.max(0, t - 0.02))) / (0.04 * long)
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)]
      into.corner([c * k, 0, s * k], unit([c, first_ ? -slope * 1.5 : -slope, s]), bones, [(1 - t) ** 2, 2 * t * (1 - t)], coat, [c * k, t * long, s * k], coat.marks([c * k, t * long, s * k]), LIMP)
    }
  }
  into.net(first, sides, along.length - 1)
}

/** Folded paper: little faces with sharp edges, from the middle of each to its three sides, so that its seam says how far the nearest fold is. `open`: how much light gets there. */
export interface Folds { faces: readonly (readonly [V3, V3, V3])[]; open?(p: V3): number }
export function creased(into: Heap, { faces, open }: Folds, bone: number, coat: Coat): void {
  // Paper bends towards its folds and has no panes: at a corner each face looks the way all those look together that meet there, and only in its middle the way it looks itself.
  const meet = new Map<string, V3>(), key = (p: V3): string => p.map((v) => v.toFixed(4)).join()
  for (const [a, b, c] of faces) { const n = cross(sub(b, a), sub(c, a)); for (const p of [a, b, c]) meet.set(key(p), add(meet.get(key(p)) ?? [0, 0, 0], n)) }
  faces.forEach(([a, b, c], i) => {
    const n = unit(cross(sub(b, a), sub(c, a))), sides = [len(sub(c, b)), len(sub(a, c)), len(sub(b, a))], round = sides[0]! + sides[1]! + sides[2]!
    const mid = mul(add(add(mul(a, sides[0]!), b, sides[1]!), c, sides[2]!), 1 / round), in_ = len(cross(sub(b, a), sub(c, a))) / round, first = into.next
    for (const [p, far] of [[a, 0], [b, 0], [c, 0], [mid, in_]] as const) {
      const [patch, , band] = coat.marks(p)
      into.corner(p, far ? n : unit(add(mul(n, 0.12), unit(meet.get(key(p))!), 0.88)), [bone], [1], coat, coat.wrap(p), [patch!, far, band!, (i * 0.618) % 1], Math.min(0.99, open?.(p) ?? 0.99))
    }
    into.ix.push(first, first + 1, first + 3, first + 1, first + 2, first + 3, first + 2, first, first + 3)
  })
}

/** A ball that is an eye: its wrap says where on it one is, seen from before: right, up and out, -1 to 1. */
export function bead(into: Heap, at: V3, r: V3, out: V3, sides: number, bone: number, coat: Coat): void {
  const first = into.next, z = unit(out), x = unit(cross([0, 1, 0], z)), y = cross(z, x), rows = Math.max(3, sides >> 1)
  for (let i = 0; i <= rows; i++) for (let j = 0; j <= sides; j++) {
    const v = (i / rows) * Math.PI, a = (j / sides) * Math.PI * 2
    const w: V3 = [Math.cos(a) * Math.sin(v), Math.sin(a) * Math.sin(v), Math.cos(v)]
    const put = (k: V3): V3 => add(add(mul(x, w[0] * k[0]), y, w[1] * k[1]), z, w[2] * k[2])
    into.corner(add(at, put(r)), unit(put([1 / r[0], 1 / r[1], 1 / r[2]])), [bone], [1], coat, w, coat.marks(at))
  }
  into.net(first, sides, rows, false)
}

/** Bends what has been made: each corner goes where `to` says, and looks the way the skin looks there. Its pattern stays on it. */
export function warp(d: Float32Array, from: number, till: number, to: (p: V3) => V3): void {
  const e = 0.004
  for (let i = from; i < till; i += NUMBERS) {
    const p: V3 = [d[i]!, d[i + 1]!, d[i + 2]!], n: V3 = [d[i + 3]!, d[i + 4]!, d[i + 5]!]
    const x = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), y = cross(n, x), q = to(p)
    const m = cross(sub(to(add(p, x, e)), to(add(p, x, -e))), sub(to(add(p, y, e)), to(add(p, y, -e))))
    d.set(len(m) > 1e-12 ? [...q, ...unit(m)] : q, i)
  }
}
/** What lies on the first bone alone is held by the second one more and more from one height to another. */
export function bend(d: Float32Array, from: number, till: number, low: number, high: number): void {
  for (let i = from; i < till; i += NUMBERS) {
    if (d[i + AT.bones] !== 0 || d[i + AT.weights] !== 1) continue
    const u = Math.max(0, Math.min(1, (d[i + 1]! - low) / (high - low))), w = u * u * (3 - 2 * u)
    d[i + AT.bones + 1] = 1
    d[i + AT.weights] = 1 - w
    d[i + AT.weights + 1] = w
  }
}

/** The card does not ask a bone that holds a corner by less than this (draw/toys.ts). */
export const HOLDS = 0.001
/**
 * So whoever holds a corner by next to nothing lets go of it, and the first one takes over what that was. Given to nobody it was missing from where the corner is in the world: at the edge of the alp a quarter of a metre, and the ribbon of a hat came through its brim as
 * a red thorn (an art director, 2027-01-02).
 */
export function settled(d: Float32Array): Float32Array {
  for (let i = AT.weights; i < d.length; i += NUMBERS) {
    const [a, b] = [d[i]!, d[i + 1]!], second = b < 2 * HOLDS ? 0 : b, third = 1 - a - b < 2 * HOLDS ? 0 : 1 - a - b
    d[i] = 1 - second - third
    d[i + 1] = second
  }
  return d
}

/** A corner of a lock (plant.ts) whose shade is still to be asked for: the first of each says less than this, the others take what that one got, and each is so much lighter as it lies higher. */
export const FIRST = -10
/** How open each corner between `from` and `to` lies: in a fold it is dark. `all` is every shape that lay on the same table when it was made; `deep`: folds so many times as deep as a toy's, of somebody whose lumps
 * run into one another over metres: there one asks how much nearer they all are than they were on the skin. `wide`: only so many times the usual is what counts as near. */
export function* fold(d: Float32Array, from: number, to: number, all: readonly Shape[], deep = 0, wide = 1): Generator<void> {
  const some = deep ? 60 : Math.min(700, Math.ceil(4000 / Math.max(1, all.length)))
  let n = 0, lock = 1
  for (let i = from; i < to; i += NUMBERS) {
    const is = d[i + AT.open]!, own = is < 0 ? (is < FIRST ? FIRST - is : -is) : 1
    if (is !== 1 && is >= 0) continue
    if (is < 0 && is >= FIRST) { d[i + AT.open] = lock * own; continue }
    if (n++ % some === some - 1) yield
    let open = 1
    let on = 0
    if (deep) { on = Infinity; for (const s of all) if (s.near(d[i]!, d[i + 1]!, d[i + 2]!, 0.5 * deep)) on = Math.min(on, s.bare(d[i]!, d[i + 1]!, d[i + 2]!)) }
    for (const one of [0.05, 0.13, 0.28]) {
      const h = one * (deep || wide), p: V3 = [d[i]! + d[i + 3]! * h, d[i + 1]! + d[i + 4]! * h, d[i + 2]! + d[i + 5]! * h]
      let least = Infinity
      for (const s of all) if (s.near(...p, h)) least = Math.min(least, deep ? s.bare(...p) - on : s.at(...p))
      open *= 0.45 + 0.55 * Math.max(0, Math.min(1, least / h + 0.12))
    }
    if (is < 0) lock = open
    d[i + AT.open] = open * own
  }
}

/**
 * What grows out of a skin: hair, quills, feathers. Each stands in the skin at a place of its own, on the bones that hold the skin there, and is of its stuff and its colours. Where it is on
 * one of them its wrap says: 0 at the root to 1 at the tip, a number of its own, and -1 to 1 across it; and its fourth mark is 2 and more, so a stuff knows it from the skin below.
 */
export interface Hair {
  /** So many on the whole skin in the finest net (a third of them in the middle one, none in the coarsest); how long, and how wide at their widest, in metres. */
  many: number
  long: number | ((p: V3) => number)
  wide: number
  /** Which way it lies there; and how it stands: 0 flat on the skin, 1 straight out of it. */
  way(p: V3, n: V3): V3
  stands?: number | ((p: V3) => number)
  /** How much of its own mind each of them has, 0 to 1 (default 0.25). */
  wild?: number
  /** How far its tip bends back to the skin, 0 to 1 (default 0.4). */
  bends?: number
  /** Where it stands so many times as thick as elsewhere: short hair has to, or one sees each of them. */
  dense?: (p: V3) => number
  /** Only in the finest net, and it throws no shadow: on somebody smaller than a hand it would lie on himself. */
  sheer?: boolean
  /** How many of them are left in the second net, 0 to 1 (a third), each so much broader that they cover as much. One whose feathers are as large as a hand needs more: of a third of them every one was a chip. */
  left?: number
  /** `hair` a blade that ends in a point, `quill` round and stiff, `feather` broad with a round end.
   * A short `strand` carries the marks of its root like a planted lock, all on one triangle. */
  form?: 'hair' | 'quill' | 'feather' | 'strand'
}

function strandRoot(d: Float32Array, corners: V3, w: V3, half: number) {
  // At a moving joint even the nearest vertex can be a whole hair away. Follow the triangle at the root.
  const joints: number[] = [], shares: number[] = [], dye = [0, half, 0, 0]
  let light = 0
  for (const [j, index] of corners.entries()) {
    const i = index * NUMBERS, share = w[j]!
    light += share * d[i + AT.open]!
    for (const mark of [0, 2, 3]) dye[mark]! += share * d[i + AT.marks + mark]!
    const a = d[i + AT.weights]!, b = d[i + AT.weights + 1]!
    for (const l of [0, 1, 2]) {
      const joint = d[i + AT.bones + l]!, part = share * (l === 0 ? a : l === 1 ? b : 1 - a - b)
      if (part < 0.001) continue
      const slot = joints.indexOf(joint)
      if (slot < 0) {
        joints.push(joint)
        shares.push(part)
      } else shares[slot]! += part
    }
  }
  if (joints.length > 3) {
    const order = joints.map((_, i) => i).sort((a, b) => shares[b]! - shares[a]!).slice(0, 3)
    joints.splice(0, joints.length, ...order.map((i) => joints[i]!))
    shares.splice(0, shares.length, ...order.map((i) => shares[i]!))
  }
  const sum = shares.reduce((a, b) => a + b, 0)
  const held = shares.map((v) => v / sum)
  return { joints, held, dye, light }
}

const ROOT = 0.34
/** Lets hair grow on the triangles `from` to `till` of a net that is finished and shaded. */
export function* sprout(into: Heap, from: number, till: number, { many, long, wide, way, stands = 0.35, wild = 0.25, bends = 0.4, dense, left, form = 'hair' }: Hair, level: number): Generator<void> {
  const d = into.data, { ix } = into, n = (till - from) / 3, areas = new Float32Array(n), at = (i: number, k: number): V3 => [d[i * NUMBERS + k]!, d[i * NUMBERS + k + 1]!, d[i * NUMBERS + k + 2]!]
  let sum = 0
  for (let i = 0; i < n; i++) {
    const a = at(ix[from + i * 3]!, 0)
    areas[i] = sum += len(cross(sub(at(ix[from + i * 3 + 1]!, 0), a), sub(at(ix[from + i * 3 + 2]!, 0), a))) * (dense?.(a) ?? 1)
  }
  if (!sum) return
  let seed = 7331 + from
  const dice = (): number => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const all = level > 1 ? many : Math.round(many * (left ?? 1 / 3)), broad = wide * (level > 1 ? 1 : left ? 1 / Math.sqrt(left) : 1.75), plain = level < 2 && form !== 'feather'
  for (let k = 0; k < all; k++) {
    if (k % 300 === 299) yield
    // Spread evenly along the skin, and only then left to chance: a coat has no bald places.
    const r = ((k + dice()) / all) * sum
    let [l, h] = [0, n - 1]
    while (h > l) { const mid = (l + h) >> 1; if (areas[mid]! < r) l = mid + 1; else h = mid }
    const [ia, ib, ic] = [ix[from + l * 3]!, ix[from + l * 3 + 1]!, ix[from + l * 3 + 2]!], u = Math.sqrt(dice()), v = dice() * u, w = [1 - u, u - v, v] as const
    const mix = (o: number): V3 => add(add(mul(at(ia, o), w[0]), at(ib, o), w[1]), at(ic, o), w[2])
    const p = mix(AT.place), out = unit(mix(AT.normal)), own = dice(), tall = (typeof long === 'number' ? long : long(p)) * (0.72 + 0.56 * dice())
    if (tall < 0.004) continue
    const near = w[0] > w[1] && w[0] > w[2] ? ia : w[1] > w[2] ? ib : ic, bones = at(near, AT.bones), weights = [d[near * NUMBERS + AT.weights]!, d[near * NUMBERS + AT.weights + 1]!]
    const open = d[near * NUMBERS + AT.open]!, marks = [...at(near, AT.marks), 2 + own * 0.99], stand = typeof stands === 'number' ? stands : stands(p)
    let lies = way(p, out)
    lies = add(lies, out, -dot(lies, out))
    const across0 = cross(out, len(lies) > 1e-4 ? lies : [0.3, 0.2, 1]), side0 = len(across0) > 1e-5 ? unit(across0) : unit(cross(out, [1, 0.01, 0]))
    const along = unit(cross(side0, out)), turn = (dice() - 0.5) * 2 * wild, go = unit(add(add(along, side0, turn), out, 0))
    const up = Math.max(0.02, Math.min(1, stand + (dice() - 0.5) * wild)), flat = Math.sqrt(1 - up * up)
    const first = unit(add(mul(go, flat), out, up)), then = unit(add(add(first, out, -bends * up), go, bends * 0.5)), side = unit(cross(out, first)[0] || cross(out, first)[1] || cross(out, first)[2] ? cross(out, first) : side0)
    const start = into.next, coat = { stuff: d[near * NUMBERS + AT.stuff]!, paints: d[near * NUMBERS + AT.paints]!, wrap: (q: V3) => q, marks: () => marks }
    const put = (t: number, x: number, half: number, lift = 0): void => {
      const s = Math.min(t, 0.5) * tall, e = Math.max(0, t - 0.5) * tall, face = unit(add(out, first, 0.35 * t))
      const q = add(add(add(add(p, out, -0.01), first, s), then, e), side, x * half)
      into.corner(lift ? add(q, unit(cross(first, side)), lift) : q, form === 'quill' ? unit(add(add(mul(side, x), out, lift ? 1 : -0.25), first, 0.2 * t)) : form === 'feather' ? unit(add(face, side, x * 0.35)) : face,
        bones, weights, coat, [t, own, x], marks, Math.min(0.995, open * (ROOT + (1 - ROOT) * Math.min(1, t * 1.6))))
    }
    const half = (form === 'hair' ? Math.min(broad, tall * 0.34) : broad) * 0.5 * (0.75 + 0.5 * dice())
    if (form === 'strand') {
      const { joints, held, dye, light } = strandRoot(d, [ia, ib, ic], w, half)
      const base = add(p, out, -0.006), tip = add(base, first, tall)
      const width = Math.min(half, tall * 0.1)
      for (const x of [-1, 1]) {
        into.corner(add(base, side, x * width), out, joints, held, coat, [x, 0, own], dye, light * 0.98)
      }
      into.corner(tip, unit(add(out, go, 0.14)), joints, held, coat, [0, 1, own], dye, light)
      ix.push(start, start + 1, start + 2)
    } else if (form === 'feather') {
      for (const [t, b] of level > 1 ? [[0, 0.3], [0.45, 0.95], [0.8, 0.92], [0.95, 0.5]] as const : left ? [[0, 0.32], [0.55, 1], [0.88, 0.78]] as const : [[0, 0.4], [0.7, 1]] as const) { put(t, -1, half * b); put(t, 1, half * b) }
      put(1.02, 0, half)
      const rows = (into.next - start - 1) / 2
      for (let i = 0; i < rows - 1; i++) { const a = start + i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) }
      ix.push(start + rows * 2 - 2, start + rows * 2 - 1, start + rows * 2)
    } else if (form === 'quill') {
      // Three sides, and it is thickest a little above the skin.
      for (const [t, b] of plain ? [[0, 0.9]] as const : [[0, 0.7], [0.4, 1]] as const) { put(t, -1, half * b); put(t, 1, half * b); put(t, 0, 0, half * b * 1.5) }
      put(1, 0, 0)
      const rows = (into.next - start - 1) / 3, tip = start + rows * 3
      for (let i = 0; i < rows - 1; i++) for (let j = 0; j < 3; j++) { const a = start + i * 3 + j, b = start + i * 3 + ((j + 1) % 3); ix.push(a, b, a + 3, b, b + 3, a + 3) }
      for (let j = 0; j < 3; j++) ix.push(start + (rows - 1) * 3 + j, start + (rows - 1) * 3 + ((j + 1) % 3), tip)
    } else if (plain) { put(0, -1, half); put(0, 1, half); put(1, 0, 0); ix.push(start, start + 1, start + 2) }
    else { put(0, -1, half); put(0, 1, half); put(0.5, -1, half * 0.8); put(0.5, 1, half * 0.8); put(1, 0, 0); ix.push(start, start + 1, start + 2, start + 1, start + 3, start + 2, start + 2, start + 3, start + 4) }
  }
}

/** A flight feather, or whatever else is long, flat and has a shaft: from `at` to `to`, its face looks along `up`, half as wide as `wide` at its widest. */
export interface Vane { at: V3; to: V3; up: V3; wide: number; /** How far its end hangs down, as a part of its length. */ droops?: number; /** From half way on it is so much narrower, as a part of its width: the outer ones of a hand, between which one sees the sky. */ slim?: number; /** Where its round end begins, 0 to 1 along it (0.72): the nearer to 1 the blunter. */ ends?: number }
/** Its wrap is that of what grows (`sprout`): how far along it one is, a number of its own, -1 to 1 across it; and its fourth mark is 2 and more. */
export function vanes(into: Heap, all: readonly Vane[], bone: number, coat: Coat, level: number): void {
  const rows = level > 1 ? [0, 0.14, 0.4, 0.68, 0.86, 0.96, 1] : [0, 0.5, 0.88, 1]
  for (const [n, { at, to, up, wide, droops = 0, slim = 0, ends = 0.72 }] of all.entries()) {
    const go = sub(to, at), long = len(go), x = unit(go), side = unit(cross(up, x)), face = cross(x, side), first = into.next, own = (n * 0.618) % 1
    for (const t of rows) {
      const cut = Math.min(1, Math.max(0, (t - 0.3) / 0.3)), half = wide * 0.5 * (1 - slim * cut * cut * (3 - 2 * cut)) * Math.min(1, 0.32 + t * 2.4) * Math.sqrt(Math.max(0.02, 1 - Math.max(0, (t - ends) / (1 - ends)) ** 2)), o = add(add(at, go, t), face, -droops * long * t * t)
      // The shaft is its ridge: from there both halves of it go down a little.
      for (const k of [-1, 0, 1]) { const p = add(add(o, side, k * half), face, k ? -half * 0.22 : 0); into.corner(p, unit(add(face, side, k * 0.4)), [bone], [1], coat, [t, own, k], [...coat.marks(p).slice(0, 3), 2 + own * 0.99], Math.min(0.99, 0.55 + 0.6 * t)) }
    }
    for (let i = 0; i < rows.length - 1; i++) for (const k of [0, 1]) { const a = first + i * 3 + k; into.ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
  }
}
