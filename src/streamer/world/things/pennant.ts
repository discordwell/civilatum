import { add, cross, dice, mul, sub, unit, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { STUFF } from '../types'

/** Of its length, how far its tip hangs to the side; radians it hangs out of the plane of the others, at least and at most; and how deep its fold is, of its width. */
const TURNED = 0.1, OWN = [0.14, 0.26] as const, FOLD = 0.13
/**
 * A little flag on a string, from `a` to `b` on it and `long` metres down to its tip: with a fold down its middle, each at an angle of its own, and it moves. Two triangles: a cloth has a back by itself (draw/surface.ts).
 * As cut card, all in one plane, they were somebody else's work (an art director, 2026-12-31). `out`: level, square to the string, the way the wind goes; `blown`: radians it holds them out; `nth`: which one it is.
 */
export function pennant(s: Sink, a: V3, b: V3, out: V3, long: number, tint: RGB, nth: number, t: number, blown = 0.1): void {
  const own = dice(nth * 7 + 1), side = dice(nth * 7 + 2) < 0.5 ? -1 : 1, along = sub(b, a), wide = Math.hypot(...along) || 1, mid = add(a, along, 0.5)
  const lean = side * (OWN[0] + (OWN[1] - OWN[0]) * own) + blown * (0.8 + 0.3 * Math.sin(t * 2.3 + nth * 0.7)) + 0.07 * Math.sin(t * (3.1 + 1.3 * own) + nth * 2.4)
  const down: V3 = add(mul(out, Math.sin(lean)), [0, 1, 0], -Math.cos(lean)), over = cross(unit(along), down)
  const tip = add(add(mid, down, long), along, ((dice(nth * 7 + 3) * 2 - 1) * TURNED * long) / wide + (0.05 * Math.sin(t * 2.7 + nth)) / wide)
  const fold = add(add(mid, over, side * FOLD * wide), [0, 1, 0], -0.02)
  s.room(6)
  for (const [p, q, c] of [[a, fold, tint], [fold, b, mul(tint, 0.93)]] as const) {
    const n = unit(cross(sub(q, p), sub(tip, p)))
    for (const v of [p, q, tip]) s.corner(v[0], v[1], v[2], n[0], n[1], n[2], c, STUFF.cloth)
  }
}
