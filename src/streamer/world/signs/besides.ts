import { add, cross, mul, sub, unit, type V3 } from '../../deadwatch/ending/mesh'
import type { Shot } from '../types'

/**
 * Whatever floats in the air and is nearer to the eye than he is steps aside, so that it is never before his face: the notes of the singing road, a word that one of the small things says. It goes
 * by `clear` metres beside him, as one sees it, on the side on which it is anyway.
 */
export function besides(o: V3, him: V3, shot: Shot, clear: number): V3 {
  const to = sub(him, shot.at), far = Math.hypot(...to), way = mul(to, 1 / far), d = sub(o, shot.at)
  const along = d[0] * way[0] + d[1] * way[1] + d[2] * way[2]
  if (along > far + 1 || along < 0.5) return o
  const right = unit(cross(way, [0, 1, 0])), aside = d[0] * right[0] + d[1] * right[1] + d[2] * right[2]
  // As much nearer as it is, so much larger it looks, and so much less far aside it need be.
  const least = clear * Math.max(0.35, along / far) * Math.min(1, far + 1 - along)
  return Math.abs(aside) >= least ? o : add(o, right, (aside < 0 ? -least : least) - aside)
}
