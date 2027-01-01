import { add, cross, len, mul, sub, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { STUFF, type RGB, type Shot, type V3 } from '../../types'

/** Warm white, as light: over 1 it shines past its edge. */
const WARM: RGB = [2.7, 1.8, 0.6]
/** Half as large as one is near by, and as it stays, for each metre it is away. */
const HALF = 0.16, STAYS = 0.0032

/** Lights at these points, `much` of 0 to 1. With `running`, the tick, one after the other goes bright, in their order, `by` at a time. */
export function glows(sink: Sink, shot: Shot, at: readonly V3[], much: number, running: number | null, by = 1, tints: readonly RGB[] = [WARM]): void {
  sink.room(at.length * 6)
  const long = Math.min(Math.ceil(at.length / by), 9)
  at.forEach((o, i) => {
    const to = sub(shot.at, o), far = len(to), z = mul(to, 1 / (far || 1))
    // So many places behind the bright one, which runs along and begins again every nine.
    const behind = running === null ? 1 : (((running / 5 - Math.floor(i / by)) % long) + long) % long, wave = Math.max(0.22, 1 - 0.3 * behind)
    // Right before the lens it would be a sheet of coloured paper.
    const near = Math.min(1, Math.max(0, (far - 1.5) / 3))
    if (!near) return
    const k = Math.max(HALF, far * STAYS) * (0.8 + 0.7 * wave) * near, x = mul(unit(cross([0, 1, 0], z)), k), y = mul(cross(z, unit(x)), k), c = mul(tints[i % tints.length]!, much * wave)
    const p = (u: number, v: number): V3 => add(add(add(o, x, u), y, v), z, 0.3)
    sink.quad(p(-1, 0), p(0, -1), p(1, 0), p(0, 1), z, c, STUFF.glow)
  })
}
