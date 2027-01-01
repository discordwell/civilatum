import { add, box, cross, dice, dot, mix3, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, mix } from '../../../land/noise'
import { ALP } from '../../stuff'
import { lumps } from './rocks'

// What the mill, its channel and the bridges are built of: beams hewn with an axe, sawn boards, split shingles, trunks hollowed out, stones laid dry. Nothing of it is a box: a beam is thinner at one end, its edges are off, it has cracks along it, and where it was cut one sees its rings.

export const SILVER: RGB = [0.62, 0.6, 0.555], ASH: RGB = [0.49, 0.47, 0.43], HONEY: RGB = [0.6, 0.42, 0.23], BLACK: RGB = [0.17, 0.15, 0.12], CUT: RGB = [0.62, 0.48, 0.3]
export const GREEN: readonly RGB[] = [[0.2, 0.31, 0.08], [0.3, 0.4, 0.11], [0.14, 0.24, 0.07]]
/** One piece of old wood and the next: from ash to silver, and `warm` as much honey as it has had shelter. */
export const aged = (seed: number, warm = 0, k = 1): RGB => mul(mix3(mix3(ASH, SILVER, dice(seed)), HONEY, clamp(warm * (0.6 + 0.8 * dice(seed + 1)))), k * (0.86 + 0.28 * dice(seed + 2))) as RGB

/** The four sides of a face at one end: which way across, and how far along the two half axes. */
interface Beam { a: V3; b: V3; /** Half as wide and half as high as it is. */ w: number; h: number; c: RGB; seed: number; /** Which way is up on it. */ up?: V3; /** How much of its edges is off. */ off?: number; cracks?: number; ends?: RGB | null; stuff?: number }
export function beam(s: Sink, { a, b, w, h, c, seed, up = [0, 1, 0], off = 0.22, cracks = 2, ends = CUT, stuff = ALP.beam }: Beam): void {
  const r = (i: number): number => dice(seed * 3.7 + i), x = unit(sub(b, a)), z = unit(cross(x, Math.abs(dot(x, up)) > 0.95 ? [0.3, 0, 1] : up)), y = cross(z, x), long = Math.hypot(...sub(b, a))
  const e = Math.min(w, h) * off, thin = [1 + 0.07 * (r(1) - 0.5), 0.9 + 0.12 * r(2)] as const, twist = (r(3) - 0.5) * 0.05
  // Eight corners round each end, two at every edge.
  const ring = (o: V3, k: number, t: number): V3[] => ([[w - e * (0.6 + r(4)), h], [w, h - e * (0.6 + r(5))], [w, -h + e], [w - e, -h], [-w + e, -h], [-w, -h + e * (0.6 + r(6))], [-w, h - e], [-w + e * (0.6 + r(7)), h]] as const)
    .map(([p, q]) => { const u = p * Math.cos(t) - q * Math.sin(t), v = p * Math.sin(t) + q * Math.cos(t); return add(add(o, z, u * k), y, v * k) })
  const [p, q] = [ring(a, thin[0], -twist), ring(b, thin[1], twist)]
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8, n = unit(cross(sub(p[j]!, p[i]!), sub(q[i]!, p[i]!))), side = i % 2 ? 1 : 1.12
    s.quad(p[i]!, q[i]!, q[j]!, p[j]!, n, mul(c, side * (0.94 + 0.12 * r(i + 10))) as RGB, stuff)
  }
  if (ends) for (const [ring_, n] of [[p, mul(x, -1)], [q, x]] as const) { s.room(18); for (let i = 1; i < 7; i++) for (const k of n === x ? [0, i + 1, i] : [0, i, i + 1]) s.corner(...ring_[k]!, ...n, mul(mix3(ends, c, 0.35), 0.8 + 0.3 * r(20)) as RGB, ALP.cut) }
  // Cracks that sun and frost have drawn along it.
  for (let i = 0; i < cracks; i++) {
    const at = 0.12 + 0.6 * r(i + 30), l = (0.12 + 0.3 * r(i + 40)) * long, side = i % 2 ? 1 : -1, u = (r(i + 50) - 0.5) * h * 1.1, o = add(add(add(a, x, at * long), z, side * (w * mix(thin[0], thin[1], at) + 0.012)), y, u), n = mul(z, side), k = 0.035 + 0.03 * r(i + 60)
    s.quad(add(o, y, -k * 0.2), add(add(o, x, l * 0.5), y, -k), add(add(o, x, l), y, 0.4 * k), add(add(o, x, l * 0.5), y, k), n, mul(c, 0.3) as RGB, stuff)
  }
}
/** A sawn board: its middle, half as long, half as wide and half as thick as it is. It has warped a little, and no two are the same. */
export function board(s: Sink, f: Frame, [long, thick, wide]: V3, c: RGB, seed: number): void {
  const r = (i: number): number => dice(seed * 5.3 + i) - 0.5, tilt = r(1) * 0.02, turn = r(2) * 0.012
  const x = unit(add(add(f.x, f.y, turn), f.z, r(3) * 0.008)), z = unit(add(f.z, f.y, tilt)), was = s.bevel
  s.bevel = 0.05
  box(s, { o: add(f.o, f.y, r(4) * 0.05), x, y: unit(cross(z, x)), z }, [long * (1 + r(5) * 0.02), thick, wide * (1 + r(6) * 0.08)], c, ALP.board)
  s.bevel = was
}

/** A slope of split shingles, laid from the eave to the ridge, each over the two below it: `o` is the middle of the eave, x along it, z up the slope, y out of it. */
export function shingles(s: Sink, { o, x, y, z }: Frame, wide: number, up: number, seed: number, moss: number): void {
  const show = 2.7, rows = Math.ceil(up / show)
  for (let j = 0; j < rows; j++) for (let u = -wide + dice(j + seed) * -1.4, i = 0; u < wide; i++) {
    const n = seed + j * 57 + i * 3, w = 1.5 + 1.3 * dice(n), l = 4.4 + dice(n + 1) * 0.7, at = j * show - 0.25 * dice(n + 2), a = Math.max(u, -wide - 0.3), b = Math.min(u + w - 0.09, wide + 0.3)
    u += w
    if (b - a < 0.3) continue
    const lift = 0.36 + 0.12 * dice(n + 4), green = moss * (0.4 + 1.2 * dice(n + 5)) * (1 - (0.55 * j) / rows)
    const p = (e: number, k: number, h: number): V3 => add(add(add(o, x, e), z, k), y, h), top = Math.min(at + l, up + 0.2), slip = (dice(n + 3) - 0.5) * 0.1
    const c = mul(mix3(aged(n, 0.1, 0.92), GREEN[n % 3 < 1 ? 0 : 2]!, clamp(green - 0.35) * 0.8), 1) as RGB, front = mul(c, 0.55) as RGB, ny = unit(add(y, z, -0.1))
    s.quad(p(a + slip, at, lift + 0.22), p(b + slip, at, lift + 0.22), p(b, top, 0.24), p(a, top, 0.24), ny, c, ALP.shingle)
    s.quad(p(a + slip, at, lift - 0.02), p(b + slip, at, lift - 0.02), p(b + slip, at, lift + 0.22), p(a + slip, at, lift + 0.22), mul(z, -1), front, ALP.shingle)
    s.quad(p(b + slip, at, lift), p(b, top, 0.02), p(b, top, 0.24), p(b + slip, at, lift + 0.22), x, front, ALP.shingle)
    s.quad(p(a, top, 0.02), p(a + slip, at, lift), p(a + slip, at, lift + 0.22), p(a, top, 0.24), mul(x, -1), front, ALP.shingle)
  }
}
/** A cushion of moss on something: its middle, which way is up there, how large. Flat at its rim, humped, and never round. `swells`: so much higher than a mat. */
export function moss(s: Sink, o: V3, n: V3, r: number, seed: number, swells = 1): void {
  const x = unit(cross(n, Math.abs(n[1]) > 0.9 ? [dice(seed) - 0.5, 0, 1] : [0, 1, 0])), z = cross(x, n), rows = 3, segs = swells > 1 ? 15 : 9, c = GREEN[Math.floor(dice(seed) * 2.99)]!, long = r * (1.3 + 0.9 * dice(seed + 1)), wide = r * (0.55 + 0.4 * dice(seed + 2)), high = r * (0.1 + 0.12 * Math.max(0, n[1])) * swells
  const at = (i: number, j: number): { p: V3; n: V3; c: RGB } => {
    const a = (i / segs) * Math.PI * 2, k = j / rows, rim = 1 + (swells > 1 ? 0.4 : 1) * (0.24 * Math.sin(a * 2 + seed) + 0.16 * Math.sin(a * 3 + seed * 2.3) + 0.1 * Math.sin(a * 5 + seed)), h = high * Math.sqrt(Math.max(0, 1 - k * k)) * (0.85 + 0.3 * dice(seed + i * j)) - 0.03
    return { p: add(add(add(o, x, Math.cos(a) * long * k * rim), z, Math.sin(a) * wide * k * rim), n, h), n: unit(add(add(mul(n, 1.15 - 0.75 * k), x, Math.cos(a) * k), z, Math.sin(a) * k)), c: mul(c, mix(1.12, 0.7, k) * (0.9 + 0.2 * dice(seed + i + j * 7))) as RGB }
  }
  s.room(segs * rows * 6)
  for (let j = 0; j < rows; j++) for (let i = 0; i < segs; i++) for (const q of [at(i, j), at(i + 1, j + 1), at(i, j + 1), at(i, j), at(i + 1, j), at(i + 1, j + 1)]) s.corner(...q.p, ...q.n, q.c, ALP.moss)
}
/** A wall laid dry of whatever stones there were, larger ones below: `o` its lower left corner on the face, x along it, y up, z out. */
export function stones(s: Sink, { o, x, y, z }: Frame, long: number, high: number, seed: number): void {
  for (let v = 0, j = 0; v < high; j++) {
    const tall = mix(1.75, 1.05, v / high) * (0.8 + 0.4 * dice(seed + j)), was = s.bevel
    for (let u = -dice(seed + j * 7) * 1.5, i = 0; u < long; i++) {
      const n = seed + j * 31 + i * 1.7, w = tall * (1.1 + 1.5 * dice(n)), a = Math.max(0, u), b = Math.min(long, u + w)
      u += w
      if (b - a < 0.35) continue
      const h = Math.min(tall, high - v) * (0.9 + 0.1 * dice(n + 1)), out = (dice(n + 2) - 0.5) * 0.34, t = (dice(n + 3) - 0.5) * 0.07, m = add(add(add(o, x, (a + b) / 2), y, v + h / 2), z, out - 0.5), low = 1 - v / high
      const g = 0.4 + 0.2 * dice(n + 4), c: RGB = mix3([g, g * 0.98, g * 0.93], GREEN[2]!, clamp(low * 1.1 - 0.35 - 0.5 * dice(n + 5)) * 0.7)
      s.bevel = 0.16
      box(s, { o: m, x: unit(add(x, y, t)), y: unit(add(y, x, -t)), z }, [(b - a) / 2 - 0.045, h / 2 - 0.04, 0.62], c, ALP.wall)
    }
    s.bevel = was
    v += tall
  }
}
/** Half a trunk, hollowed out, from `a` to `b` (the lowest points of its hollow): bark below, the adze's marks inside, and black where the water runs. */
export const HOLLOW = { in: 1.45, out: 1.98 } as const
export function trough(s: Sink, a: V3, b: V3, seed: number, more = 0.7): void {
  const x = unit(sub(b, a)), z = unit(cross(x, [0, 1, 0])), y = cross(z, x), long = Math.hypot(...sub(b, a)) + more, n = Math.max(2, Math.round(long / 1.7)), many = 13
  const c = aged(seed, 0.05, 0.95), rings: { p: V3; n: V3; c: RGB }[][] = []
  for (let i = 0; i <= n; i++) {
    const u = (i / n) * long - more * 0.5, k = 1 + 0.05 * (1 - i / n), o = add(add(a, x, u), y, HOLLOW.in), row: { p: V3; n: V3; c: RGB }[] = []
    for (let j = 0; j <= many; j++) {
      const t = Math.PI * (-0.06 + (1.12 * j) / many), knot = 1 + 0.035 * lumps(u * 0.35, t * 1.7, seed, 5) + 0.02 * lumps(u * 1.1, t * 4, seed, 6), r = HOLLOW.out * k * knot, d = add(mul(z, Math.cos(t)), y, -Math.sin(t))
      row.push({ p: add(o, d, r), n: d, c: mul(c, 0.72 + 0.34 * dice(i * 5 + j + seed)) as RGB })
    }
    for (let j = many; j >= 0; j--) {
      const t = Math.PI * (-0.02 + (1.04 * j) / many), chip = 1 + 0.02 * (dice(i * 7 + j * 3 + seed) - 0.5), d = add(mul(z, Math.cos(t)), y, -Math.sin(t)), low = Math.sin(t)
      row.push({ p: add(o, d, HOLLOW.in * chip), n: mul(d, -1), c: mix3(mul(c, 0.9), BLACK, clamp(low * 1.7 - 0.5)) })
    }
    rings.push(row)
  }
  const m = rings[0]!.length
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const k = (j + 1) % m, [p, q, r, t] = [rings[i]![j]!, rings[i + 1]![j]!, rings[i + 1]![k]!, rings[i]![k]!]
    if (j === many || j === m - 1) {
      const e = unit(cross(sub(q.p, p.p), sub(t.p, p.p)))
      s.quad(p.p, q.p, r.p, t.p, dot(e, y) < 0 ? mul(e, -1) : e, mul(c, 1.12) as RGB, ALP.beam)
      continue
    }
    s.room(6)
    const stuff = j < many ? ALP.beam : ALP.board
    for (const v of [p, q, r, p, r, t]) s.corner(...v.p, ...v.n, v.c, stuff)
  }
  // Where the saw went through one sees its rings.
  for (const [row, d] of [[rings[0]!, mul(x, -1)], [rings[n]!, x]] as const) for (let j = 0; j < many; j++) s.quad(row[j]!.p, row[j + 1]!.p, row[m - 2 - j]!.p, row[m - 1 - j]!.p, d, mul(CUT, 0.62 + 0.2 * dice(seed + j)) as RGB, ALP.cut)
}
