import { add, box, cross, dice, mul, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../stuff'

export const TIMBER: RGB = [0.47, 0.41, 0.34]
/** A hewn beam from here to there: its edges taken off with the axe, the grain along it. `wide` across, `deep` up. */
export function beam(s: Sink, a: V3, b: V3, wide: number, deep: number, seed: number, c: RGB = TIMBER, up: V3 = [0, 1, 0]): void {
  const x = unit(sub(b, a)), z = unit(cross(x, Math.abs(x[1]) > 0.92 && Math.abs(up[1]) > 0.5 ? [0, 0, 1] : up)), y = cross(z, x), long = Math.hypot(...sub(b, a)) / 2, k = 0.9 + 0.2 * dice(seed), was = s.bevel
  // It was never quite straight, nor quite square.
  const turn = 0.035 * (dice(seed + 1) - 0.5), f: Frame = { o: add(a, sub(b, a), 0.5), x, y: unit(add(y, z, turn)), z: unit(add(z, y, -turn)) }
  if (was) s.bevel = Math.min(wide, deep) * 0.09
  box(s, f, [long, deep / 2, wide / 2], [c[0] * k, c[1] * k, c[2] * k], ALP.beam)
  // Where the axe went in too deep.
  if (was) for (let i = 0; i < Math.floor(long * 0.7); i++) {
    const at = (dice(seed + i * 7) * 2 - 1) * long * 0.92, side = dice(seed + i * 3) > 0.5 ? 1 : -1, up_ = dice(seed + i * 5) > 0.5 ? 1 : -1
    box(s, { ...f, o: add(add(add(f.o, f.x, at), f.y, up_ * deep * 0.475), f.z, side * wide * 0.475) }, [0.18 + 0.3 * dice(seed + i), deep * 0.045, wide * 0.045], mul([c[0], c[1], c[2]], 1.18 * k) as unknown as RGB, ALP.beam)
  }
  s.bevel = was
}
