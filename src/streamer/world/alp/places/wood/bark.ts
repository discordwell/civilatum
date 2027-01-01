import { add, cross, dice, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { clamp, hills, mix, rise } from '../../../land/noise'
import { ALP } from '../../stuff'
import type { Trunk } from './plan'
import { skin, steps } from './net'

// The bark of a spruce, on whatever has it: a trunk, a root, a log. Where on it a corner lies stands in its paint, for the painter lays the scales along the trunk (draw/alp/grove/stuffs.ts): red is metres round it (ROUND of them), green metres
// along it (LONG of them), blue is how much moss grows there.

export const ROUND = 32, LONG = 63.75
/** A step of the paint is a 255th: along the trunk that is a quarter of a metre, and a corner lies on one. */
export const barked = (round: number, along: number, moss: number): RGB => [clamp(round / ROUND), clamp(Math.round(clamp(along, 0, LONG) * 4) / 4 / LONG), clamp(moss)]
/** How green it is at a point: near the ground and in the shade of the north, in patches; and on top of whatever lies. */
export function mossy(p: V3, n: V3, high: number, much = 1): number {
  const spots = hills(p[0] / 3.1 + p[1] / 5, p[2] / 3.1 - p[1] / 4, 31) * 0.5 + hills(p[0] / 1.1, p[2] / 1.1 + p[1] / 1.7, 32) * 0.25
  return clamp((1.12 * Math.exp(-Math.max(high, 0) / 4.6) + 0.34 * Math.max(0, -n[2]) * (1 - rise(20, 60, high)) + 0.75 * rise(0.35, 0.85, n[1]) + spots - 0.24) * much)
}

interface Root { a: number; long: number; thick: number }
const rooted = new WeakMap<Trunk, readonly Root[]>()
/** Which ways its roots go. */
function rootsOf(t: Trunk): readonly Root[] {
  let all = rooted.get(t)
  if (!all) rooted.set(t, (all = Array.from({ length: t.roots }, (_, i) => {
    const d = (k: number): number => dice(t.x * 3.1 + t.z * 1.7 + i * 7.3 + k)
    return { a: ((i + 0.32 * (d(1) - 0.5)) / t.roots) * 2 * Math.PI + t.x, long: t.r * mix(1.7, 3.4, d(2)), thick: mix(0.75, 1.25, d(3)) }
  })))
  return all
}
const HEIGHTS = [-2.5, -0.8, 0.4, 1.3, 2.3, 3.4, 4.7, 6.2, 8, 10.2, 13, 16.5, 21, 27, 34, 43, 54, 68, 84, 104, 128, 156]
/** How thick it is there: a trunk, and at its foot walls that run out into the roots. */
export function girth(t: Trunk, a: number, h: number): number {
  const seed = t.x * 0.7 + t.z, body = t.r * Math.max(0.05, (1 - h / t.high)) ** 0.85 * (1 + 0.035 * Math.sin(a * 3 + seed + h * 0.03) + 0.02 * Math.sin(a * 7 - seed + h * 0.11))
  let walls = 0.22 * t.r * Math.exp(-Math.max(h, 0) / (0.55 * t.r))
  const low = Math.exp(-Math.max(h, -1) / (0.5 * t.r))
  for (const r of rootsOf(t)) {
    const d = Math.atan2(Math.sin(a - r.a), Math.cos(a - r.a))
    walls += t.r * 0.4 * r.thick * Math.exp(-((d / 0.3) ** 2)) * low
  }
  return body + walls
}
export const leanAt = (t: Trunk, h: number): V3 => [t.lean[0] * (h / 100), 0, t.lean[1] * (h / 100)]

/** Which side of its bark each shows, and every other one its back of it: of five trunks side by side three had carried the same patch at the same height (an art director, 2027-01-01). `up`: so many metres the scales begin higher, in quarters. */
export const barkOf = (t: Trunk): { turn: number; back: boolean; up: number } => { const d = (k: number): number => dice(t.x * 1.9 + t.z * 2.3 + k); return { turn: d(1) * 2 * Math.PI, back: d(2) > 0.5, up: Math.round(d(3) * 20) / 4 } }
/** The trunk itself. `y`: the ground there. */
export function trunk(s: Sink, t: Trunk, y: number): void {
  const cols = 60, { turn, back, up } = barkOf(t)
  skin(s, {
    cols, rows: HEIGHTS.filter((h) => h < t.high * 0.8), round: true, stuff: ALP.spruce, flip: true,
    at: (u, h) => { const a = -u * 2 * Math.PI - turn, r = girth(t, a, h), [lx, , lz] = leanAt(t, h); return [t.x + lx + Math.cos(a) * r, y + h, t.z + lz + Math.sin(a) * r] },
    paint: (u, h, p, n) => barked((back ? 1 - u : u) * ROUND, h + 3 + up, mossy(p, n, h)),
  })
}
/** So high the ground is where it stands: the lowest of four points round it, for nobody is to see under it. */
export const footOf = (t: Trunk, land: (x: number, z: number) => number): number => Math.min(...[0, 1, 2, 3].map((i) => land(t.x + Math.cos(i * 1.57) * t.r, t.z + Math.sin(i * 1.57) * t.r)))
/** How thick it is there for whoever rides into it, for a trunk of radius 1, from its foot up: wide enough that he stays outside of its roots as they are drawn. */
const STOPS = [[-3, 1.43], [0, 1.43], [2, 1.42], [4, 1.3], [7, 1.12], [14, 1.03], [30, 1], [60, 1], [120, 1]] as const
/**
 * What one bumps into of it: round, with no walls and no corners between them. (Solid as it is drawn it had taken whoever came into the corner between two roots right into itself, one in four hundred.) Inside of it stands a second one, for whoever is very fast.
 * Everywhere it is steeper than 53 degrees: less is ground to roll on (ride/walls.ts), and up its foot one had rolled right into the roots.
 */
export function core(s: Sink, t: Trunk, y: number): void {
  for (const k of [1, 0.72]) skin(s, {
    cols: 18, rows: STOPS.filter(([h]) => h < t.high * 0.8).map((_, i) => i), round: true, stuff: ALP.bark, paint: [0.4, 0.3, 0.2],
    at: (u, i) => { const [h, wide] = STOPS[i]!, a = -u * 2 * Math.PI, r = k * t.r * wide * Math.max(0.05, 1 - h / t.high) ** 0.85, [lx, , lz] = leanAt(t, h); return [t.x + lx + Math.cos(a) * r, y + h, t.z + lz + Math.sin(a) * r] },
  })
}
/** A line that lies on the ground, thick at its beginning: a root, a branch that has come down. */
export function creeps(s: Sink, points: readonly V3[], thick: (u: number) => number, seed: number, moss = 1, segs = 12, tall = 1.25): void {
  const n = points.length - 1
  const frame = (i: number): { x: V3; y: V3 } => {
    const t = unit(sub(points[Math.min(n, i + 1)]!, points[Math.max(0, i - 1)]!)), x = unit(cross(t, [0, 1, 0]))
    return { x, y: unit(cross(x, t)) }
  }
  let run = 0
  const along = points.map((p, i) => (run += i ? Math.hypot(...sub(p, points[i - 1]!)) : 0))
  skin(s, {
    cols: segs, rows: steps(n).map((_, i) => i), round: true, stuff: ALP.spruce,
    at: (u, i) => {
      const a = u * 2 * Math.PI + Math.PI / 2, f = frame(i), r = thick(i / n) * (1 + 0.12 * Math.sin(a * 2 + i * 0.9 + seed) + 0.07 * Math.sin(a * 5 + i * 2.1))
      return add(add(points[i]!, f.x, Math.cos(a) * r), f.y, Math.sin(a) * r * tall)
    },
    paint: (u, i, p, m) => barked(u * Math.min(ROUND, 2 * Math.PI * thick(0) * 1.1), along[i]! % LONG, mossy(p, m, 0.6 + 2 * (1 - m[1]), moss)),
  })
}
/** (They begin inside of what one bumps into.) Its roots, each on a way of its own along the ground until it goes under. */
export function roots(s: Sink, t: Trunk, land: (x: number, z: number) => number, road: (x: number, z: number) => number): void {
  for (const [i, r] of rootsOf(t).entries()) {
    const seed = t.x + i * 11, from = t.r * 1.35, n = 12, thick = t.r * 0.3 * r.thick
    let [x, z, a] = [t.x + Math.cos(r.a) * from, t.z + Math.sin(r.a) * from, r.a]
    const points: V3[] = [], step = r.long / n
    for (let k = 0; k <= n; k++) {
      const u = k / n
      // Under a path it goes through below: feet have trodden the earth over it.
      // (Lifted where it leaves the trunk: the moss had grown over all of them, and a trunk stood in the ground like a post.)
      points.push([x, land(x, z) + thick * (0.42 + 0.3 * (1 - u) ** 2 - 1.5 * u ** 3) + 0.28 * thick * Math.sin(u * 9 + seed) * (1 - u) - 1.6 * thick * (1 - rise(0.2, 2.6, road(x, z))), z])
      a += 0.32 * (dice(seed + k) - 0.5) + 0.05 * Math.sin(seed)
      x += Math.cos(a) * step
      z += Math.sin(a) * step
    }
    creeps(s, points, (u) => thick * (1 - 0.82 * u) * (1 + 0.1 * Math.sin(u * 14 + seed)), seed)
  }
}
