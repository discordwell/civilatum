import { clamp, wrap } from '../../../roll/math'
import type { V3 } from '../../types'

// The track as a line, and where somebody is on it: `s` metres from the gate the way the race goes, `off` metres to the
// right of its middle. The line of a World's Way comes in, whatever its spacing; from there on it has a point a metre.

export interface Course {
  /** Metres round, and how many points: a point every `long / n` metres. */
  long: number
  n: number
  at: readonly V3[]
  yaw: Float64Array
  /** 1 over the radius, to the left above 0. */
  bend: Float64Array
  /** Half as wide as the road is there. */
  half: Float64Array
}

const lap = (c: Course, s: number) => ((s % c.long) + c.long) % c.long

export function courseOf(points: readonly V3[], half: (s: number) => number): Course {
  const p = points.slice()
  if (Math.hypot(p[0][0] - p.at(-1)![0], p[0][2] - p.at(-1)![2]) < 0.5) p.pop()
  const far = [0]
  for (let i = 1; i <= p.length; i++) far.push(far[i - 1] + Math.hypot(p[i % p.length][0] - p[i - 1][0], p[i % p.length][2] - p[i - 1][2]))
  const long = far[p.length], n = Math.round(long)
  const at: V3[] = []
  for (let k = 0, i = 0; k < n; k++) {
    const s = (k * long) / n
    while (far[i + 1] <= s) i++
    const u = (s - far[i]) / (far[i + 1] - far[i]), a = p[i], b = p[(i + 1) % p.length]
    at.push([0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * u) as unknown as V3)
  }
  const get = (k: number) => at[((k % n) + n) % n]
  const yaw = Float64Array.from(at, (_, k) => Math.atan2(get(k - 1)[2] - get(k + 1)[2], get(k + 1)[0] - get(k - 1)[0]))
  const bend = Float64Array.from(at, (_, k) => wrap(yaw[(k + 3) % n] - yaw[(k - 3 + n) % n]) / ((6 * long) / n))
  return { long, n, at, yaw, bend, half: Float64Array.from(at, (_, k) => half((k * long) / n)) }
}

/** Any of its lists between two of its points. */
export function along(c: Course, list: Float64Array, s: number): number {
  const f = (lap(c, s) * c.n) / c.long, i = Math.floor(f) % c.n
  return list[i] + (list[(i + 1) % c.n] - list[i]) * (f - Math.floor(f))
}
export const yawAt = (c: Course, s: number): number => {
  const f = (lap(c, s) * c.n) / c.long, i = Math.floor(f) % c.n
  return wrap(c.yaw[i] + wrap(c.yaw[(i + 1) % c.n] - c.yaw[i]) * (f - Math.floor(f)))
}
/** The point `off` metres to the right of the middle. */
export function pointAt(c: Course, s: number, off = 0): V3 {
  const f = (lap(c, s) * c.n) / c.long, i = Math.floor(f) % c.n, u = f - Math.floor(f)
  const a = c.at[i], b = c.at[(i + 1) % c.n], yaw = off ? yawAt(c, s) : 0
  return [a[0] + (b[0] - a[0]) * u + Math.sin(yaw) * off, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + Math.cos(yaw) * off]
}

/** How far it is from one `s` to another, the short way round: below 0 when `to` lies behind. */
export const gap = (c: Course, from: number, to: number) => {
  const d = lap(c, to - from)
  return d > c.long / 2 ? d - c.long : d
}

/**
 * Where on it a point is. The line crosses itself, so whoever knows where he was looks round there only (`near`, and so many
 * metres each way); else everywhere, and of two that lie above each other the one at his height.
 */
export function whereOn(c: Course, p: V3, near?: number, reach = 24): { s: number; off: number; far: number } {
  const step = c.long / c.n
  const from = near === undefined ? 0 : Math.floor((near - reach) / step), to = near === undefined ? c.n - 1 : Math.ceil((near + reach) / step)
  let best = Infinity, k = 0
  for (let i = from; i <= to; i++) {
    const q = c.at[((i % c.n) + c.n) % c.n]
    const d = (q[0] - p[0]) ** 2 + (q[2] - p[2]) ** 2 + (near === undefined ? ((q[1] - p[1]) * 1.5) ** 2 : 0)
    if (d < best) [best, k] = [d, i]
  }
  const yaw = yawAt(c, k * step), q = pointAt(c, k * step), x = p[0] - q[0], z = p[2] - q[2]
  const on = clamp(x * Math.cos(yaw) - z * Math.sin(yaw), -step, step)
  return { s: lap(c, k * step + on), off: x * Math.sin(yaw) + z * Math.cos(yaw), far: Math.sqrt(best) }
}

/**
 * The line a good driver takes: as straight as the road allows, `room` metres from its edges. How far right of the middle at
 * each point. `pinned` holds it in the middle where everybody has to go through one hole.
 */
export function raceLine(c: Course, room: number, pinned: (s: number) => number): Float64Array {
  // Every fourth point is enough, and quick.
  const step = 4, n = Math.floor(c.n / step)
  const s = Array.from({ length: n }, (_, i) => (i * c.long) / n)
  const mid = s.map((v) => pointAt(c, v)), yaw = s.map((v) => yawAt(c, v))
  const most = s.map((v) => Math.max(0.2, (along(c, c.half, v) - room) * pinned(v)))
  const off = new Float64Array(n)
  const x = new Float64Array(n), z = new Float64Array(n)
  const put = (i: number) => {
    x[i] = mid[i][0] + Math.sin(yaw[i]) * off[i]
    z[i] = mid[i][2] + Math.cos(yaw[i]) * off[i]
  }
  for (let i = 0; i < n; i++) put(i)
  const w = (i: number) => (i + n) % n
  for (let turn = 0; turn < 900; turn++) for (let i = 0; i < n; i++) {
    // Where it would lie if the bend before and after it were the same: that is what is felt as a smooth line.
    const [a, b, d, e] = [w(i - 2), w(i - 1), w(i + 1), w(i + 2)]
    const [tx, tz] = [(4 * (x[b] + x[d]) - x[a] - x[e]) / 6, (4 * (z[b] + z[d]) - z[a] - z[e]) / 6]
    const [sx, sz] = [(x[b] + x[d]) / 2, (z[b] + z[d]) / 2]
    const [gx, gz] = [tx * 0.94 + sx * 0.06, tz * 0.94 + sz * 0.06]
    off[i] = clamp(off[i] + ((gx - x[i]) * Math.sin(yaw[i]) + (gz - z[i]) * Math.cos(yaw[i])) * 0.9, -most[i], most[i])
    put(i)
  }
  return Float64Array.from({ length: c.n }, (_, k) => {
    const f = (k * n) / c.n, i = Math.floor(f)
    return off[i % n] + (off[(i + 1) % n] - off[i % n]) * (f - i)
  })
}

/** How tight a line is at each point that lies `off` from the middle: 1 over its radius, to the left above 0. */
export function bends(c: Course, off: Float64Array): Float64Array {
  const step = c.long / c.n
  const p = c.at.map((_, k) => pointAt(c, k * step, off[k]))
  const way = (k: number, d: number) => {
    const a = p[(k - d + c.n) % c.n], b = p[(k + d) % c.n]
    return Math.atan2(a[2] - b[2], b[0] - a[0])
  }
  return Float64Array.from(p, (_, k) => {
    const a = p[(k - 5 + c.n) % c.n], b = p[(k + 5) % c.n], m = p[k]
    const long = Math.hypot(m[0] - a[0], m[2] - a[2]) + Math.hypot(b[0] - m[0], b[2] - m[2])
    return wrap(way((k + 5) % c.n, 2) - way((k - 5 + c.n) % c.n, 2)) / (long || 1)
  })
}
