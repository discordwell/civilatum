import { ball, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Sink } from '../../types'

/** A cloud of smoke or dust, `r` large and `thick` from 0 to 1: it has no edge, the sun lies on it, and before him it is thin (draw/surface.ts). */
export function smoke(s: Sink, o: V3, r: number, c: RGB, thick: number, flat = 1): void {
  if (r < 0.03 || thick < 0.03) return
  const from = s.n
  ball(s, { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [r, r * flat, r], c, STUFF.smoke, 10)
  for (let i = from; i < s.n; i += 10) for (let k = 3; k < 6; k++) s.data[i + k]! *= thick
}
