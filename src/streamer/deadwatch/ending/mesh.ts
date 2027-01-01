// The solid shapes of the endings, built afresh each frame: swept tubes that bend with a body, balls, and ready-made
// parts set down where a body holds them. All of it goes into one list of triangles (Sink), so a picture is drawn,
// mirrored in the wet ground and thrown as a shadow from the same list.
export type V3 = readonly [number, number, number]
export type RGB = readonly [number, number, number]

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0]]
export const len = (a: V3): number => Math.sqrt(dot(a, a))
export const unit = (a: V3): V3 => mul(a, 1 / (len(a) || 1))
export const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u]
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)
export const smooth = (x: number): number => {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
/** The same number from 0 to 1 for the same n, always. */
export const dice = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}
export const hex = (h: number): RGB => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
export const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k]

/** A place and which way it faces: x right, y up, z towards whoever looks at it. */
export interface Frame {
  o: V3
  x: V3
  y: V3
  z: V3
}
export const WORLD: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }

/** Turned by yaw about y, then pitch about x (nodding forwards), then roll about z (its top to the left). */
export function turned(o: V3, yaw: number, pitch = 0, roll = 0): Frame {
  const [sy, cy, sp, cp, sr, cr] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch), Math.sin(roll),
    Math.cos(roll)]
  return {
    o,
    x: [cy * cr + sy * sp * sr, cp * sr, -sy * cr + cy * sp * sr],
    y: [-cy * sr + sy * sp * cr, cp * cr, sy * sr + cy * sp * cr],
    z: [sy * cp, -sp, cy * cp],
  }
}
/** Along a frame's axes, as a direction; and as a place. */
export const dirIn = (f: Frame, p: V3): V3 => [
  f.x[0] * p[0] + f.y[0] * p[1] + f.z[0] * p[2],
  f.x[1] * p[0] + f.y[1] * p[1] + f.z[1] * p[2],
  f.x[2] * p[0] + f.y[2] * p[1] + f.z[2] * p[2],
]
export const atIn = (f: Frame, p: V3): V3 => add(f.o, dirIn(f, p))
export const within = (f: Frame, g: Frame): Frame => ({ o: atIn(f, g.o), x: dirIn(f, g.x), y: dirIn(f, g.y),
  z: dirIn(f, g.z) })
/** Facing along z, its top as near `up` as can be. */
export function facing(o: V3, z: V3, up: V3 = [0, 1, 0]): Frame {
  const f = unit(z)
  const x = unit(cross(up, f))
  return { o, x, y: cross(f, x), z: f }
}

/** Numbers to a corner: place 3, normal 3, tint 3, stuff 1. */
export const FLOATS = 10

/** What a surface is made of: how the shader lights it. */
export const STUFF = { cloth: 0, skin: 1, leather: 2, brass: 3, glow: 4, gloss: 5, hair: 6, bulb: 7, ground: 8,
  brick: 9, glass: 10, letter: 11, tile: 12 } as const

export class Sink {
  /** It grows with what is drawn (`room`): it had begun with a megabyte, and a world keeps hundreds of small parts in sinks of their own (360 of the alp's 900 MB, 2027-01-01). */
  data = new Float32Array(1 << 12)
  n = 0
  /** Metres that box() takes off its edges, so that they catch the light; 0: none. */
  bevel = 0
  clear(): void {
    this.n = 0
  }
  room(corners: number): void {
    const need = this.n + corners * FLOATS
    if (need <= this.data.length) return
    const more = new Float32Array(Math.max(need, this.data.length * 2))
    more.set(this.data.subarray(0, this.n))
    this.data = more
  }
  corner(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: RGB, stuff: number): void {
    const d = this.data
    let i = this.n
    d[i++] = x
    d[i++] = y
    d[i++] = z
    d[i++] = nx
    d[i++] = ny
    d[i++] = nz
    d[i++] = c[0]
    d[i++] = c[1]
    d[i++] = c[2]
    d[i++] = stuff
    this.n = i
  }
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, tint: RGB, stuff: number): void {
    this.room(6)
    this.corner(a[0], a[1], a[2], n[0], n[1], n[2], tint, stuff)
    this.corner(b[0], b[1], b[2], n[0], n[1], n[2], tint, stuff)
    this.corner(c[0], c[1], c[2], n[0], n[1], n[2], tint, stuff)
    this.corner(a[0], a[1], a[2], n[0], n[1], n[2], tint, stuff)
    this.corner(c[0], c[1], c[2], n[0], n[1], n[2], tint, stuff)
    this.corner(d[0], d[1], d[2], n[0], n[1], n[2], tint, stuff)
  }
}

export interface Ring {
  o: V3
  /** The ring's two half axes: directions, and how far along each. */
  x: V3
  z: V3
  rx: number
  rz: number
  /** The paint from this ring to the next, when it changes. */
  c?: RGB
  stuff?: number
}

const ringA = new Float64Array(6 * 65)
const ringB = new Float64Array(6 * 65)

/** One ring's corners and normals into `out`: `square` 2 is an ellipse, more is boxier; `wave` moves the edge in and out. */
function ringInto(out: Float64Array, r: Ring, slope: number, t: V3, segs: number, square: number,
  wave: ((a: number) => number) | null): void {
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * 2 * Math.PI
    let c = Math.cos(a)
    let s = Math.sin(a)
    if (square !== 2) {
      c = Math.sign(c) * Math.abs(c) ** (2 / square)
      s = Math.sign(s) * Math.abs(s) ** (2 / square)
    }
    const k = wave ? 1 + wave(a) : 1
    const px = c * r.rx * k
    const pz = s * r.rz * k
    const e = square - 1
    let nc = (Math.sign(c) * Math.abs(c) ** e) / (r.rx || 1e-6)
    let ns = (Math.sign(s) * Math.abs(s) ** e) / (r.rz || 1e-6)
    const l = Math.sqrt(nc * nc + ns * ns) || 1
    nc /= l
    ns /= l
    const m = 1 / Math.sqrt(1 + slope * slope)
    const j = i * 6
    out[j] = r.o[0] + r.x[0] * px + r.z[0] * pz
    out[j + 1] = r.o[1] + r.x[1] * px + r.z[1] * pz
    out[j + 2] = r.o[2] + r.x[2] * px + r.z[2] * pz
    out[j + 3] = (r.x[0] * nc + r.z[0] * ns - t[0] * slope) * m
    out[j + 4] = (r.x[1] * nc + r.z[1] * ns - t[1] * slope) * m
    out[j + 5] = (r.x[2] * nc + r.z[2] * ns - t[2] * slope) * m
  }
}

export interface TubeLook {
  c: RGB
  stuff?: number
  segs?: number
  square?: number
  wave?: (a: number, ring: number) => number
  /** Closed at its first and last ring. */
  caps?: boolean
}

/** A skin over rings, one after another. */
export function tube(s: Sink, rings: readonly Ring[], look: TubeLook): void {
  const segs = look.segs ?? 14
  const square = look.square ?? 2
  let [a, b] = [ringA, ringB]
  const along = (i: number): V3 => unit(sub(rings[Math.min(i + 1, rings.length - 1)]!.o, rings[Math.max(i - 1, 0)]!.o))
  const slopeAt = (i: number): number => {
    const p = rings[Math.max(i - 1, 0)]!
    const q = rings[Math.min(i + 1, rings.length - 1)]!
    const d = len(sub(q.o, p.o))
    return d < 1e-6 ? 0 : clamp((q.rx + q.rz - p.rx - p.rz) / 2 / d, -4, 4)
  }
  const put = (out: Float64Array, i: number): void => ringInto(out, rings[i]!, slopeAt(i), along(i), segs, square,
    look.wave ? (x) => look.wave!(x, i) : null)
  put(a, 0)
  let c = look.c
  let stuff = look.stuff ?? 0
  for (let i = 0; i < rings.length - 1; i++) {
    put(b, i + 1)
    c = rings[i]!.c ?? c
    stuff = rings[i]!.stuff ?? stuff
    s.room(segs * 6)
    for (let k = 0; k < segs; k++) {
      const p = k * 6
      const q = p + 6
      s.corner(a[p]!, a[p + 1]!, a[p + 2]!, a[p + 3]!, a[p + 4]!, a[p + 5]!, c, stuff)
      s.corner(a[q]!, a[q + 1]!, a[q + 2]!, a[q + 3]!, a[q + 4]!, a[q + 5]!, c, stuff)
      s.corner(b[q]!, b[q + 1]!, b[q + 2]!, b[q + 3]!, b[q + 4]!, b[q + 5]!, c, stuff)
      s.corner(a[p]!, a[p + 1]!, a[p + 2]!, a[p + 3]!, a[p + 4]!, a[p + 5]!, c, stuff)
      s.corner(b[q]!, b[q + 1]!, b[q + 2]!, b[q + 3]!, b[q + 4]!, b[q + 5]!, c, stuff)
      s.corner(b[p]!, b[p + 1]!, b[p + 2]!, b[p + 3]!, b[p + 4]!, b[p + 5]!, c, stuff)
    }
    ;[a, b] = [b, a]
  }
  if (look.caps === false) return
  for (const end of [0, rings.length - 1]) {
    const r = rings[end]!
    const n = mul(along(end), end ? 1 : -1)
    ringInto(a, r, 0, n, segs, square, look.wave ? (x) => look.wave!(x, end) : null)
    s.room(segs * 3)
    const tint = end ? c : (rings[0]!.c ?? look.c)
    const what = end ? stuff : (rings[0]!.stuff ?? look.stuff ?? 0)
    for (let k = 0; k < segs; k++) {
      s.corner(r.o[0], r.o[1], r.o[2], n[0], n[1], n[2], tint, what)
      for (const j of [k * 6, k * 6 + 6]) s.corner(a[j]!, a[j + 1]!, a[j + 2]!, n[0], n[1], n[2], tint, what)
    }
  }
}

/** Rings along a line of points, turned with it and not twisting: `first` is the way the first ring's x goes. */
export function along(points: readonly V3[], r: (u: number) => number, first: V3 = [1, 0, 0], flat = 1): Ring[] {
  let x = first
  return points.map((o, i) => {
    const t = unit(sub(points[Math.min(i + 1, points.length - 1)]!, points[Math.max(i - 1, 0)]!))
    x = unit(add(x, t, -dot(x, t)))
    const k = r(points.length > 1 ? i / (points.length - 1) : 0)
    return { o, x, z: cross(x, t), rx: k, rz: k * flat }
  })
}

/** Points from a through a bend at b to c, `soft` 0 a corner and 1 a bow. */
export function bend(a: V3, b: V3, c: V3, n: number, soft = 0.5): V3[] {
  const pull = add(mul(b, 2), mix3(a, c, 0.5), -1)
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    const sharp = u < 0.5 ? mix3(a, b, u * 2) : mix3(b, c, u * 2 - 1)
    const bow = mix3(mix3(a, pull, u), mix3(pull, c, u), u)
    return mix3(sharp, bow, soft)
  })
}

/** A ball of radius 1 as corners in order, by how many go round it and how much of it there is. */
const balls = new Map<string, Float64Array>()
function ballOf(segs: number, from: number, to: number): Float64Array {
  const name = `${segs} ${from} ${to}`
  let b = balls.get(name)
  if (b) return b
  const rows = Math.max(3, Math.round((segs * (to - from)) / 1.6))
  const out: number[] = []
  const p = (row: number, k: number): void => {
    const t = Math.PI * (from + ((to - from) * row) / rows)
    const a = (k / segs) * 2 * Math.PI
    out.push(Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a))
  }
  for (let row = 0; row < rows; row++)
    for (let k = 0; k < segs; k++) for (const [r, q] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1],
      [1, 0]] as const) p(row + r, k + q)
  b = new Float64Array(out)
  balls.set(name, b)
  return b
}

/** A ball, stretched along its frame's axes. `from` and `to`: how much of it, from its top (0) to its bottom (1). */
export function ball(s: Sink, f: Frame, r: V3, c: RGB, stuff = 0, segs = 14, from = 0, to = 1): void {
  const b = ballOf(segs, from, to)
  s.room(b.length / 3)
  const { o, x, y, z } = f
  const [rx, ry, rz] = r
  for (let i = 0; i < b.length; i += 3) {
    const u = b[i]! * rx
    const v = b[i + 1]! * ry
    const w = b[i + 2]! * rz
    let nu = b[i]! / rx
    let nv = b[i + 1]! / ry
    let nw = b[i + 2]! / rz
    const l = 1 / Math.sqrt(nu * nu + nv * nv + nw * nw)
    nu *= l
    nv *= l
    nw *= l
    const px = o[0] + x[0] * u + y[0] * v + z[0] * w
    const py = o[1] + x[1] * u + y[1] * v + z[1] * w
    const pz = o[2] + x[2] * u + y[2] * v + z[2] * w
    s.corner(px, py, pz, x[0] * nu + y[0] * nv + z[0] * nw, x[1] * nu + y[1] * nv + z[1] * nw,
      x[2] * nu + y[2] * nv + z[2] * nw, c, stuff)
  }
}

/** A box with its frame's middle for its middle; `r` is half of each side. */
export function box(s: Sink, f: Frame, r: V3, c: RGB, stuff = 0): void {
  const e = Math.min(s.bevel, Math.min(...r) * 0.3)
  if (e > 0.008) return rounded(s, f, r, c, stuff, e)
  const P = (x: number, y: number, z: number): V3 => atIn(f, [x * r[0], y * r[1], z * r[2]])
  s.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), f.x, c, stuff)
  s.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), mul(f.x, -1), c, stuff)
  s.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), f.y, c, stuff)
  s.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), mul(f.y, -1), c, stuff)
  s.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), f.z, c, stuff)
  s.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), mul(f.z, -1), c, stuff)
}

/** The same with its twelve edges taken off, `e` wide: the light runs round them, and its six sides stay flat. */
function rounded(s: Sink, f: Frame, r: V3, c: RGB, stuff: number, e: number): void {
  const axis = [f.x, f.y, f.z]
  s.room(132)
  // The corner at these signs, as the side `i` ends there.
  const put = (i: number, sign: V3): void => {
    const d = (k: number): number => sign[k]! * (r[k]! - (i === k ? 0 : e))
    const p = atIn(f, [d(0), d(1), d(2)]), n = mul(axis[i]!, sign[i]!)
    s.corner(p[0], p[1], p[2], n[0], n[1], n[2], c, stuff)
  }
  for (let i = 0; i < 3; i++) {
    const j = (i + 1) % 3, k = (i + 2) % 3
    const at = (a: number, b: number, d: number): V3 => {
      const p = [0, 0, 0]
      p[i] = a
      p[j] = b
      p[k] = d
      return p as unknown as V3
    }
    for (const a of [-1, 1]) {
      const [p, q, u, v] = [at(a, -1, -1), at(a, 1, -1), at(a, 1, 1), at(a, -1, 1)]
      for (const m of [p, q, u, p, u, v]) put(i, m)
      // Between this side and the one along j.
      for (const b of [-1, 1]) {
        const [m, o] = [at(a, b, -1), at(a, b, 1)]
        for (const [w, x] of [[i, m], [i, o], [j, o], [i, m], [j, o], [j, m]] as const) put(w, x)
      }
    }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) for (const i of [0, 1, 2]) put(i, [x, y, z])
}

/** A rod from a to b. */
export const rod = (s: Sink, a: V3, b: V3, r: number, c: RGB, stuff = 0, segs = 8): void => tube(s,
  along([a, b], () => r, Math.abs(unit(sub(b, a))[0]) > 0.9 ? [0, 1, 0] : [1, 0, 0]), { c, stuff, segs })

/** A part made once, set down in a frame, `k` times its size (or so much along each axis). */
export function stamp(s: Sink, part: Sink, f: Frame, k: number | V3 = 1): void {
  const [kx, ky, kz] = typeof k === 'number' ? [k, k, k] : k
  s.room(part.n / FLOATS)
  const { x, y, z, o } = f
  const p = part.data
  const d = s.data
  let j = s.n
  for (let i = 0; i < part.n; i += FLOATS) {
    const px = p[i]! * kx
    const py = p[i + 1]! * ky
    const pz = p[i + 2]! * kz
    const nx = p[i + 3]!
    const ny = p[i + 4]!
    const nz = p[i + 5]!
    d[j++] = o[0] + x[0] * px + y[0] * py + z[0] * pz
    d[j++] = o[1] + x[1] * px + y[1] * py + z[1] * pz
    d[j++] = o[2] + x[2] * px + y[2] * py + z[2] * pz
    d[j++] = x[0] * nx + y[0] * ny + z[0] * nz
    d[j++] = x[1] * nx + y[1] * ny + z[1] * nz
    d[j++] = x[2] * nx + y[2] * ny + z[2] * nz
    d[j++] = p[i + 6]!
    d[j++] = p[i + 7]!
    d[j++] = p[i + 8]!
    d[j++] = p[i + 9]!
  }
  s.n = j
}
