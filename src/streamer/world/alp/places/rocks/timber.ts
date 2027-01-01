import { add, cross, dice, sub, tube, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../stuff'

export const TIMBER: RGB = [0.47, 0.41, 0.34]
/** A hewn beam from here to there: its four sides never quite even, its edges worn. */
export function beam(s: Sink, a: V3, b: V3, wide: number, deep: number, seed: number, c: RGB = TIMBER, up: V3 = [0, 1, 0]): void {
  const x = unit(sub(b, a)), z = unit(cross(x, Math.abs(x[1]) > 0.92 ? [0, 0, 1] : up)), y = cross(z, x), n = Math.max(2, Math.round(Math.hypot(...sub(b, a)) / 1.8)), k = 0.9 + 0.2 * dice(seed)
  tube(s, Array.from({ length: n + 1 }, (_, i) => ({ o: add(add(add(a, sub(b, a), i / n), y, 0.05 * Math.sin(i * 1.7 + seed)), z, 0.05 * Math.sin(i * 1.3 + seed * 2)), x: y, z, rx: (deep / 2) * (1 + 0.05 * Math.sin(i * 2.1 + seed)), rz: (wide / 2) * (1 + 0.05 * Math.cos(i * 1.9 + seed)) })), { c: [c[0] * k, c[1] * k, c[2] * k], stuff: ALP.beam, segs: 12, square: 7 })
}
