import { clamp, rise } from '../land/noise'
import { rounded } from '../land/roads'
import type { V3 } from '../types'
import { land } from './height'

// A path as feet and hooves have laid it: round its corners, along the slope, never steeper than it has to be. What a wheel makes of it is said on top of that: where it leans into a bend, where it lifts him, where it lets him down.
// `ways.ts` says which paths there are; whoever sets something down beside one asks here where that is (`besides`).

/** Where it would turn if it had corners, and how wide it goes round. */
export type Corner = readonly [x: number, z: number, r: number]
/** At the point of the path nearest to `at` it lies so much higher (or lower) than it would: it begins `before` metres before that, and is over `after` metres behind it. A `lip` is a crest that ends in an edge: it lifts whoever comes over it fast. */
export interface Swell { at: readonly [x: number, z: number]; high: number; before: number; after: number; lip?: true }
/** Here it is level for so many metres to each side, so much lower than it would be: water stays. */
export interface Pond { at: readonly [x: number, z: number]; deep: number; flat: number; over: number }
/** Here it is so many metres wide. */
export interface Neck { at: readonly [x: number, z: number]; wide: number; long: number }
export interface Lines { corners: readonly Corner[]; swells?: readonly Swell[]; necks?: readonly Neck[]; ponds?: readonly Pond[]; /** It has two ends, and does not come back to where it began. */ open?: true; wide: number; /** The steepest it is without its swells, in degrees. */ steep: number; /** How much of a bank its bends have: 1 as much as one needs at `fast` metres a second. */ fast: number }
/** As it lies: a point every two metres, how far along each is, how much it leans (degrees, its left side up), how wide it is. */
export interface Track { points: readonly V3[]; s: readonly number[]; banks: readonly number[]; wides: readonly number[]; long: number }

const STEP = 2
/** The most it leans. */
const LEANS = 15

export function track({ corners, swells = [], necks = [], ponds = [], open, wide, steep, fast }: Lines): Track {
  const round = rounded(corners, STEP), last = corners.at(-1)!
  const flat = open ? round.slice(0, round.findIndex((p) => Math.hypot(p.x - last[0], p.z - last[1]) < 0.6) + 1) : round, n = flat.length
  const long = flat[n - 1]!.s + (open ? 0 : Math.hypot(flat[0]!.x - flat[n - 1]!.x, flat[0]!.z - flat[n - 1]!.z))
  const on = (i: number): number => (open ? clamp(i, 0, n - 1) : ((i % n) + n) % n)
  const gap = Array.from(flat, (p, i) => Math.hypot(flat[on(i + 1)]!.x - p.x, flat[on(i + 1)]!.z - p.z) || STEP)
  // It follows the land as a cart does that takes a run at things: its dents are gone, its hills are there.
  const want = flat.map((p) => land(p.x, p.z)), y = Float64Array.from(want)
  for (let turn = 0; turn < 260; turn++) for (let i = 0; i < n; i++) y[i] = (y[on(i - 1)]! + y[on(i + 1)]!) * 0.495 + want[i]! * 0.01
  const most = Math.tan((steep * Math.PI) / 180)
  for (let turn = 0, calm = false; turn < 900 && !calm; turn++) {
    calm = true
    for (let i = 0; i < n; i++) {
      const j = on(i + 1), more = y[j]! - y[i]!, much = Math.abs(more) - most * gap[i]!
      if (much < 1e-3) continue
      calm = false
      y[j]! -= Math.sign(more) * much * 0.5
      y[i]! += Math.sign(more) * much * 0.5
    }
  }
  const nearest = (x: number, z: number): number => flat.reduce((best, p) => (Math.hypot(p.x - x, p.z - z) < Math.hypot(best.x - x, best.z - z) ? p : best)).s
  const apart = (s: number, from: number): number => { const d = s - from; return open ? d : d > long / 2 ? d - long : d < -long / 2 ? d + long : d }
  const lifts = swells.map((w) => ({ ...w, s: nearest(...w.at) })), slim = necks.map((w) => ({ ...w, s: nearest(...w.at) }))
  const levels = ponds.map((w) => { const s = nearest(...w.at); return { ...w, s, y: y[flat.findIndex((p) => p.s === s)]! - w.deep } })
  /** How much of a pond it is there. */
  const still = (s: number, w: { s: number; flat: number; over: number }): number => 1 - rise(w.flat, w.flat + w.over, Math.abs(apart(s, w.s)))
  const points = flat.map((p, i): V3 => {
    let more = 0
    for (const { s, high, before, after, lip } of lifts) {
      const d = apart(p.s, s), u = clamp(d < 0 ? 1 + d / before : 1 - d / after)
      more += high * (lip ? u * u : rise(0, 1, u))
    }
    return [p.x, levels.reduce((at, w) => at + (w.y - at) * still(p.s, w), y[i]! + more), p.z]
  })
  // How sharply it turns, to the right more than nothing: smoothed, for nobody can lean over from one step to the next.
  const bends = flat.map((p, i) => {
    const [a, b] = [flat[on(i - 3)]!, flat[on(i + 3)]!], from = Math.atan2(p.z - a.z, p.x - a.x), to = Math.atan2(b.z - p.z, b.x - p.x)
    return Math.atan2(Math.sin(to - from), Math.cos(to - from)) / (3 * STEP)
  })
  const soft = bends.map((_, i) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].reduce((sum, k) => sum + bends[on(i + k)]! * (5 - Math.abs(k)), 0) / 25)
  const banks = soft.map((k, i) => clamp((Math.atan((k * fast * fast) / 14.5) * 180) / Math.PI * 0.62, -LEANS, LEANS) * levels.reduce((n, w) => n * (1 - still(flat[i]!.s, w)), 1))
  const wides = flat.map((p) => slim.reduce((w, q) => { const u = rise(0, 1, 1.6 * (1 - Math.abs(apart(p.s, q.s)) / q.long)); return w + (q.wide - wide) * u }, wide))
  return { points, s: flat.map((p) => p.s), banks, wides, long }
}

/** A spot beside a path: where it is, which way the path runs there (as a yaw), and how wide it is. */
export interface Beside { x: number; z: number; y: number; yaw: number; s: number; wide: number }
/** How far along it is at the point next to this one. (Only of one that goes round.) */
export function near(t: Track, x: number, z: number): number {
  let [best, s] = [Infinity, 0]
  for (let i = 0; i < t.points.length; i++) {
    const [a, b] = [t.points[i]!, t.points[(i + 1) % t.points.length]!], [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = dx * dx + dz * dz || 1
    const u = clamp(((x - a[0]) * dx + (z - a[2]) * dz) / l), d = Math.hypot(a[0] + dx * u - x, a[2] + dz * u - z)
    if (d < best) [best, s] = [d, t.s[i]! + u * Math.sqrt(l)]
  }
  return s
}
/** So far along it, and so many metres to the right of its middle (clockwise; to the left less than nothing). */
export function besides(t: Track, s: number, right = 0): Beside {
  const at = ((s % t.long) + t.long) % t.long
  let [lo, hi] = [0, t.s.length - 1]
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (t.s[m]! <= at) lo = m; else hi = m - 1 }
  const i = lo, j = (i + 1) % t.points.length, [a, b] = [t.points[i]!, t.points[j]!], end = j ? t.s[j]! : t.long, u = clamp((at - t.s[i]!) / (end - t.s[i]! || 1))
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(dx, dz) || 1
  return { x: a[0] + dx * u - (dz / l) * right, z: a[2] + dz * u + (dx / l) * right, y: a[1] + (b[1] - a[1]) * u, yaw: Math.atan2(-dz, dx), s: at, wide: t.wides[i]! }
}
