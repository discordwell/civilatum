// Turn the whole cheese together. The only seam is the knife cut.
// Its air bubbles are spheres in the wheel's own space (curd.ts).
import { add, type V3 } from '../../deadwatch/ending/mesh'
import { T } from '../../roll/tuning'
import { cloth as c, Sculpt, tau } from './sculpt'

export const half = 0.485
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
  m.patch(0, c.Cheese, slices, 1, (u, v) => spin(u, 0.996, (v * 2 - 1) * 0.34),
    stamp, false, u => spin(u, 1, 0))
  if (!whole) for (const end of [0, 1]) {
    const normal: V3 = [(end * 2 - 1) * Math.cos(gap), -Math.sin(gap), 0]
    m.patch(0, c.Crumb, 1, 1, (u, v) => spin(end, 0.996 * u, (v * 2 - 1) * half),
      stamp, false, () => normal)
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
