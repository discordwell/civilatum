import { add, clamp, cross, dice, dot, len, mix3, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills } from '../../../land/noise'

// Real shapes: whatever is hewn, split, trodden or beaten is a skin over a formula, never a box. Numbers in, corners out.

export type Skin = (u: number, v: number) => V3
export interface Cover { c: RGB | ((u: number, v: number, p: V3, n: V3) => RGB); stuff: number; /** Its other side is the one that is seen. */ flip?: boolean; /** Corners stay corners from one row to the next. */ hard?: boolean }

/** A skin of `nu` by `nv` pieces over a formula, u and v from 0 to 1, smooth in its light. Its outer side is where u and v turn to the left. */
export function skin(s: Sink, nu: number, nv: number, at: Skin, { c, stuff, flip, hard }: Cover): void {
  const p: V3[] = [], n: V3[] = [], w = nu + 1, k = flip ? -1 : 1
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.push(at(i / nu, j / nv))
  const get = (i: number, j: number): V3 => p[j * w + i]!
  // Where it closes on itself its light does too.
  const shutU = len(sub(get(0, 0), get(nu, 0))) + len(sub(get(0, nv), get(nu, nv))) < 1e-4, shutV = len(sub(get(0, 0), get(0, nv))) + len(sub(get(nu, 0), get(nu, nv))) < 1e-4
  if (!hard) for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = shutU && !i ? nu - 1 : Math.max(0, i - 1), b = shutU && i === nu ? 1 : Math.min(nu, i + 1), e = shutV && !j ? nv - 1 : Math.max(0, j - 1), f = shutV && j === nv ? 1 : Math.min(nv, j + 1)
    n.push(mul(unit(cross(sub(get(b, j), get(a, j)), sub(get(i, f), get(i, e)))), k))
  }
  const paint = typeof c === 'function' ? c : null, order = flip ? [0, 3, 2, 0, 2, 1] : [0, 1, 2, 0, 2, 3]
  // Where each corner looks one way only it has one colour too: worked out once, and not for each of its six triangles.
  const tints = paint && !hard ? p.map((o, m) => paint((m % w) / nu, Math.floor(m / w) / nv, o, n[m]!)) : null
  s.room(nu * nv * 6)
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const flat = hard ? mul(unit(cross(sub(get(i + 1, j + 1), get(i, j)), sub(get(i, j + 1), get(i + 1, j)))), k) : null
    for (const m of order) {
      const a = m === 1 || m === 2 ? i + 1 : i, b = m > 1 ? j + 1 : j, at = b * w + a, o = p[at]!, d = flat ?? n[at]!
      s.corner(o[0], o[1], o[2], d[0], d[1], d[2], tints ? tints[at]! : paint ? paint(a / nu, b / nv, o, d) : (c as RGB), stuff)
    }
  }
}

/** A flat fan that shuts an end: points round it, `n` its way out. */
export function lid(s: Sink, round: readonly V3[], n: V3, c: RGB, stuff: number): void {
  const mid = mul(round.reduce((a, b) => add(a, b)), 1 / round.length)
  s.room(round.length * 3)
  for (let i = 0; i < round.length; i++) {
    let [a, b] = [round[i]!, round[(i + 1) % round.length]!]
    if (dot(cross(sub(a, mid), sub(b, mid)), n) < 0) [a, b] = [b, a]
    for (const p of [mid, a, b]) s.corner(p[0], p[1], p[2], n[0], n[1], n[2], c, stuff)
  }
}

export interface Axes { o: V3; x: V3; y: V3; z: V3 }
/** From a to b: x along it, y as near `up` as can be. */
export function between(a: V3, b: V3, up: V3 = [0, 1, 0]): Axes & { long: number } {
  const x = unit(sub(b, a)), z = unit(cross(x, Math.abs(dot(x, up)) > 0.98 ? [1, 0, 0] : up))
  return { o: a, x, y: cross(z, x), z, long: len(sub(b, a)) }
}
const on = (f: Axes, x: number, y: number, z: number): V3 => [f.o[0] + f.x[0] * x + f.y[0] * y + f.z[0] * z, f.o[1] + f.x[1] * x + f.y[1] * y + f.z[1] * z, f.o[2] + f.x[2] * x + f.y[2] * y + f.z[2] * z]

export interface Timber {
  /** Half as high and half as wide as it is; at its other end `thin` times that. */
  high: number
  wide: number
  thin?: number
  c: RGB
  /** Of its ends, where one sees its rings. */
  end?: RGB
  stuff: number
  cut: number
  /** The dice of this one. */
  n: number
  /** How crooked it is, in metres; how far it twists, in radians; how uneven the axe has left it, 0 to 1. */
  bow?: number
  twist?: number
  rough?: number
  /** 2: round as it grew; 9: sawn square. */
  square?: number
  /** Pieces along it and round it. */
  along?: number
  round?: number
  up?: V3
}
/** A beam, a board, a post, a pole: as somebody has made it by hand, worn at its edges, with ends one sees the rings of. */
export function timber(s: Sink, a: V3, b: V3, t: Timber): void {
  const f = between(a, b, t.up), { long } = f, { n, high, wide, thin = 1, bow = 0, twist = 0, rough = 0.35, square = 6 } = t
  const nv = t.along ?? Math.max(2, Math.min(14, Math.round(long / 2.2))), nu = t.round ?? (square > 3 ? 12 : 10)
  const [b1, b2, t1] = [dice(n) * 2 - 1, dice(n + 3) * 2 - 1, dice(n + 5) * 2 - 1]
  const at: Skin = (u, v) => {
    // Square ones have their corners where the pieces are.
    const w = (u + (square > 3 ? 0.5 / nu : 0)) * 2 * Math.PI, turn = twist * t1 * (v - 0.5), k = 1 + (thin - 1) * v
    let [y, z] = [Math.sin(w), Math.cos(w)]
    y = Math.sign(y) * Math.abs(y) ** (2 / square)
    z = Math.sign(z) * Math.abs(z) ** (2 / square)
    const axe = 1 + rough * 0.16 * (hills(v * long * 0.34 + n * 7.1, (u < 1 ? u : 0) * 8, n) + hills(v * long * 0.9 + n, (u < 1 ? u : 0) * 13, n + 1) * 0.5)
    // Its ends are a little rounded by the years.
    const end = 1 - 0.12 * (1 - clamp(Math.min(v, 1 - v) * long / 0.25)) * (nv > 3 ? 1 : 0)
    y *= high * k * axe * end
    z *= wide * k * axe * end
    const [cs, sn] = [Math.cos(turn), Math.sin(turn)], lies = Math.sin(v * Math.PI) * bow
    return on(f, v * long, y * cs - z * sn + lies * b1, z * cs + y * sn + lies * b2)
  }
  // One is greyer, one browner, and each is darker below than above.
  const own = 0.88 + 0.24 * dice(n + 11)
  skin(s, nu, nv, at, { c: (_u, v, _p, d) => mul(t.c, own * (0.86 + 0.14 * d[1]) * (1 + 0.06 * hills(v * long * 0.5, n, 3))), stuff: t.stuff, flip: true })
  const rim = (v: number): V3[] => Array.from({ length: nu }, (_, i) => at(i / nu, v))
  lid(s, rim(0), mul(f.x, -1), t.end ?? t.c, t.cut)
  lid(s, rim(1), f.x, t.end ?? t.c, t.cut)
}
/** What one walks on and bumps into of such a one: its four sides. */
export function plain(s: Sink, a: V3, b: V3, high: number, wide: number, up?: V3): void {
  const f = between(a, b, up), p = (x: number, y: number, z: number): V3 => on(f, x * f.long, y * high, z * wide), g: RGB = [0.5, 0.5, 0.5]
  s.quad(p(0, 1, -1), p(0, 1, 1), p(1, 1, 1), p(1, 1, -1), f.y, g, 0)
  s.quad(p(0, -1, 1), p(0, -1, -1), p(1, -1, -1), p(1, -1, 1), mul(f.y, -1), g, 0)
  s.quad(p(0, 1, 1), p(0, -1, 1), p(1, -1, 1), p(1, 1, 1), f.z, g, 0)
  s.quad(p(0, -1, -1), p(0, 1, -1), p(1, 1, -1), p(1, -1, -1), mul(f.z, -1), g, 0)
  s.quad(p(0, -1, -1), p(0, -1, 1), p(0, 1, 1), p(0, 1, -1), mul(f.x, -1), g, 0)
  s.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), f.x, g, 0)
}

/** Turned on a wheel or beaten over one: rows of [how far along, how wide], round the axis from `o` along `axis`. `dents`: where somebody has let it fall. */
export function lathe(s: Sink, o: V3, axis: V3, rows: readonly (readonly [along: number, wide: number])[], c: RGB | Cover['c'], stuff: number, how: { segs?: number; inside?: boolean; dents?: number; n?: number; from?: number; to?: number } = {}): void {
  const { segs = 24, inside, dents = 0, n = 1, from = 0, to = 1 } = how, f = between(o, add(o, axis), Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : undefined)
  const at: Skin = (u, v) => {
    const [h, r] = rows[Math.round(v * (rows.length - 1))]!, a = (from + (to - from) * u) * 2 * Math.PI, w = u === 1 && to - from === 1 ? 0 : u
    const k = 1 - dents * Math.max(0, hills(w * 5 + n * 3.7, h * 0.55 + n, n) - 0.15) ** 1.5
    return on(f, h, Math.sin(a) * r * k, Math.cos(a) * r * k)
  }
  skin(s, segs, rows.length - 1, at, { c, stuff, flip: !inside })
}

/** Round about flat, trodden and washed: a flagstone, its outline in points round (0, 0); it lies at `at`, so high above that at its edge, and is worn hollow in its middle. */
export function slab(s: Sink, round: readonly (readonly [x: number, z: number])[], at: V3, high: number, tilt: readonly [x: number, z: number], c: RGB, stuff: number, n: number, fine = true): void {
  const m = round.length, y = (x: number, z: number, k: number): number => at[1] + high + x * tilt[0] + z * tilt[1] - 0.05 * (1 - k * k) + 0.035 * hills(x * 0.7 + n * 3, z * 0.7, n)
  /** From its middle, 0, over its worn edge, 1, down into the joint, 2. */
  const rows = fine ? [0, 0.45, 0.8, 0.94, 1, 2] : [0, 0.9, 1, 2]
  const p = (i: number, r: number): V3 => {
    const [x, z] = round[i % m]!, k = Math.min(rows[r]!, 1), over = rows[r] === 2 ? 1.02 : k
    return [at[0] + x * over, rows[r] === 2 ? at[1] - 0.25 : y(x * k, z * k, k) - (rows[r] === 1 ? 0.1 : rows[r] === 0.94 ? 0.025 : 0), at[2] + z * over]
  }
  for (let r = 0; r < rows.length - 1; r++) {
    const lie = (i: number, q: number): V3 => {
      const [a, b] = [p((i + m - 1) % m, Math.max(q, 1)), p(i + 1, Math.max(q, 1))], e = p(i, Math.min(q + 1, rows.length - 1)), d = p(i, Math.max(q - 1, 0)), v = unit(cross(sub(b, a), sub(e, d)))
      return v[1] < 0 ? mul(v, -1) : v
    }
    s.room(m * 6)
    for (let i = 0; i < m; i++) {
      const q = [p(i, r), p(i + 1, r), p(i + 1, r + 1), p(i, r + 1)], d = [r ? lie(i, r) : [tilt[0] * -1, 1, tilt[1] * -1] as V3, r ? lie((i + 1) % m, r) : [tilt[0] * -1, 1, tilt[1] * -1] as V3, lie((i + 1) % m, r + 1), lie(i, r + 1)]
      for (const k of r ? [0, 2, 1, 0, 3, 2] : [0, 3, 2]) {
        const tone = mul(c, 1 + 0.1 * hills(q[k]![0] * 0.9, q[k]![2] * 0.9, n + 4) - (rows[r + (k > 1 ? 1 : 0)] === 2 ? 0.45 : 0))
        s.corner(...q[k]!, ...d[k]!, tone, stuff)
      }
    }
  }
}

/** A stone as it was picked up: a ball that has been knocked about. `r` is half of each side. */
export function stone(s: Sink, o: V3, r: V3, c: RGB, stuff: number, n: number, segs = 10): void {
  const at: Skin = (u, v) => {
    const a = (u === 1 ? 0 : u) * 2 * Math.PI, b = v * Math.PI, d: V3 = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]
    // Flat sides: a few planes have cut into it.
    let k = 1 + 0.12 * hills(d[0] * 2 + n * 5, d[2] * 2 + d[1] * 1.7, n)
    for (let i = 0; i < 7; i++) {
      const g = unit([dice(n * 3 + i) - 0.5, dice(n * 5 + i * 2) - 0.5, dice(n * 7 + i * 3) - 0.5]), h = dot(d, g)
      if (h > 0.1) k = Math.min(k, (0.72 + 0.16 * dice(n + i)) / h)
    }
    return [o[0] + d[0] * r[0] * k, o[1] + d[1] * r[1] * k, o[2] + d[2] * r[2] * k]
  }
  skin(s, segs, Math.max(4, Math.round(segs * 0.6)), at, { c: (_u, _v, p, d) => mul(c, (0.82 + 0.18 * d[1]) * (1 + 0.1 * hills(p[0], p[2] + p[1], n))), stuff })
}

/** A line of points with a skin round it: a rope, a pipe, a branch, a handle. `r` by how far along it is. */
export function cord(s: Sink, line: readonly V3[], r: number | ((u: number) => number), c: Cover['c'], stuff: number, segs = 7): void {
  const m = line.length - 1
  let x: V3 = [0.31, 0.02, 0.95]
  const frames = line.map((o, i) => {
    const t = unit(sub(line[Math.min(i + 1, m)]!, line[Math.max(i - 1, 0)]!))
    x = unit(sub(x, mul(t, dot(x, t))))
    return { o, x, y: cross(t, x) }
  })
  skin(s, segs, m, (u, v) => {
    const f = frames[Math.round(v * m)]!, a = u * 2 * Math.PI, k = typeof r === 'number' ? r : r(v)
    return add(add(f.o, f.x, Math.cos(a) * k), f.y, Math.sin(a) * k)
  }, { c, stuff, flip: false })
}
/** Points of a line that hangs between two others. */
export const sags = (a: V3, b: V3, by: number, n: number): V3[] => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, p = mix3(a, b, u); return [p[0], p[1] - by * 4 * u * (1 - u), p[2]] })
/** A line through a few points, rounded, so many pieces between two. */
export function flowing(p: readonly V3[], n: number): V3[] {
  const out: V3[] = [], g = (i: number): V3 => p[clamp(i, 0, p.length - 1)]!
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) {
    const u = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]
    out.push([0, 1, 2].map((j) => b[j]! + 0.5 * u * (c[j]! - a[j]! + u * (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]! + u * (3 * (b[j]! - c[j]!) + d[j]! - a[j]!)))) as unknown as V3)
  }
  out.push(p.at(-1)!)
  return out
}
