// Turn the whole cheese together. The only seam is the knife cut.
// Its air bubbles are spheres in the wheel's own space (curd.ts).
import { add, cross, sub, type V3 } from '../../deadwatch/ending/mesh'
import { T } from '../../roll/tuning'
import { cloth as c, Sculpt, tau } from './sculpt'

export const half = 0.485
/** Half as wide as the strip between its rinds. */
const TREAD = 0.34
/** Somebody has been at the two edges of the cut with his teeth: where across the strip each bite is, how wide, and how deep in radians. So the gap is no seat and no doorway, and where it stands on the ground it has no ruler's edge. */
const BITES = [[[-0.215, 0.113, 0.1], [0.004, 0.107, 0.155], [0.217, 0.111, 0.12]], [[-0.166, 0.163, 0.16], [0.16, 0.166, 0.13]]] as const
const bitten = (end: number, z: number): number =>
  BITES[end]!.reduce((most, [at, wide, deep]) => Math.max(most, deep * Math.sqrt(Math.max(0, 1 - ((z - at) / wide) ** 2))), 0)
/** As far as that goes in along the strip, it goes three quarters as far down the face of the cut. */
const brink = (end: number, z: number): number => 0.996 - 0.75 * bitten(end, z)
const wax = [
  [0.872, 0.47], [0.884, 0.492], [0.904, 0.507], [0.938, 0.513], [0.968, 0.505],
  [0.99, 0.482], [1.004, 0.448], [1.011, 0.408], [1.01, 0.366], [1.003, 0.342], [0.986, 0.326],
] as const

function lip(u: number) {
  const t = Math.min(0.999999, Math.max(0, u)) * (wax.length - 1), i = Math.floor(t), f = t - i
  const p = (k: number) => wax[Math.min(wax.length - 1, Math.max(0, i + k))]!
  const at = (c: 0 | 1) => {
    const a = p(-1)[c], b = p(0)[c], d = p(1)[c], e = p(2)[c]
    return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)))
  }
  return [at(0), at(1)] as const
}

export function* dairy(m: Sculpt, whole: boolean) {
  const start = m.count, gap = whole ? 0 : T.wedge
  const slices = [60, 112, 208][m.level]!, steps = [7, 12, 20][m.level]!
  const spin = (u: number, r: number, z: number): V3 => {
    const a = gap + u * (tau - 2 * gap)
    return [Math.sin(a) * r, -Math.cos(a) * r, z]
  }
  const shape = Array.from({ length: steps + 1 }, (_, i) => lip(i / steps))
  const stamp = () => [Number(whole)]
  for (const side of [-1, 1]) {
    m.patch(0, c.Cheese, slices, 1, (u, v) => spin(u, 0.886 * v, side * half),
      stamp, false, () => [0, 0, side])
    // Analytic normals also at the two open ends, where the next sample is across the gap.
    const slope = shape.map((_, i) => {
      const [r, z] = lip(i / steps - 0.001), [s, w] = lip(i / steps + 0.001)
      const h = Math.hypot(s - r, z - w) || 1
      return [(z - w) / h, side * (s - r) / h] as const
    })
    m.patch(0, c.Wax, slices, steps, (u, v) => {
      const [r, z] = shape[Math.round(v * steps)]!
      return spin(u, r, side * z)
    }, undefined, false, (u, v) => spin(u, ...slope[Math.round(v * steps)]!))
    yield
  }
  const across = [8, 16, 36][m.level]!, strip = (v: number) => (v * 2 - 1) * TREAD
  const at = (a: number, r: number, z: number): V3 => [Math.sin(a) * r, -Math.cos(a) * r, z]
  // Up to where the bites reach it is one plain strip.
  const rest = whole ? 0 : 0.2, along = (u: number) => gap + rest + u * (tau - 2 * (gap + rest))
  m.patch(0, c.Cheese, slices, 1, (u, v) => at(along(u), 0.996, strip(v)), stamp, false, (u) => at(along(u), 1, 0))
  if (!whole) for (const end of [0, 1]) {
    const way = end * 2 - 1, normal: V3 = [way * Math.cos(gap), -Math.sin(gap), 0]
    // The face of the cut, between the rinds up to where the bites begin.
    for (const [low, high, n] of [[-half, -TREAD, 1], [-TREAD, TREAD, across], [TREAD, half, 1]] as const) {
      m.patch(0, c.Crumb, 1, n, (u, v) => spin(end, brink(end, low + v * (high - low)) * u, low + v * (high - low)), stamp, false, () => normal)
    }
    const last = (u: number, z: number) => (end ? -1 : 1) * (gap + rest - u * (rest - bitten(end, z)))
    m.patch(0, c.Cheese, 2, across, (u, v) => at(last(u, strip(v)), 0.996, strip(v)), stamp, false, (u, v) => at(last(u, strip(v)), 1, 0))
    // And the bites: hollow, from there round to the tread.
    const scoop = (u: number, v: number): V3 => {
      const z = strip(v), deep = bitten(end, z), low = brink(end, z), a = gap + deep
      const p = at(gap, low, z), q = at(a, low, z), r = at(a, 0.996, z)
      const [x, y] = [0, 1].map((k) => (1 - u) ** 2 * p[k]! + 2 * u * (1 - u) * (0.35 * (p[k]! + r[k]!) / 2 + 0.65 * q[k]!) + u * u * r[k]!) as [number, number]
      return [-way * x, y, z]
    }
    m.patch(0, c.Crumb, [2, 3, 6][m.level]!, across, scoop, (u) => [0, u, 1], false, (u, v) => {
      const e = 0.004, x = sub(scoop(Math.min(1, u + e), v), scoop(Math.max(0, u - e), v)), z = sub(scoop(u, Math.min(1, v + e)), scoop(u, Math.max(0, v - e)))
      const n = cross(x, z), l = Math.hypot(...n)
      // Where two bites meet there is only an edge.
      if (l < 1e-9) return normal
      const k = Math.sign(n[0] * normal[0] + n[1] * normal[1]) / l
      return [n[0] * k, n[1] * k, n[2] * k]
    })
    for (const side of [-1, 1]) {
      m.patch(0, c.Wax, steps, 1, (u, v) => {
        const [r, z] = shape[Math.round(u * steps)]!
        // A hair before the cut, or the two would fight for the same place.
        return add(spin(end, r * v + 0.939 * (1 - v), side * (z * v + 0.42 * (1 - v))), normal, 0.003)
      }, () => [0.5, 0.5], false, () => normal)
    }
  }
  m.part(whole ? 'whole' : 'wheel', start)
  yield
}
