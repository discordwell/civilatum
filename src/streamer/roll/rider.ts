import { turned, within, type Sink } from '../deadwatch/ending/mesh'
import { cheese, spin } from './cheese'
import { courseOf, slope } from './course'
import { dip } from './engine'
import { ease } from './math'
import { perch, point } from './model'
import { figure, mouse } from './mouse'
import { tumbling } from './tumble'
import type { State } from './types'

/** He trembles as it gets serious, and stands still when there is nothing more to be done. */
export function trembles(s: State, tip: number) {
  const far = Math.abs(tip)
  return s.course === 'test' ? 0 : Math.sin(s.tick * 0.36) * 0.15 * ease((far - 0.27) / 0.3) * (1 - ease((far - 0.62) / 0.06))
}

/** The wheel and him on it. The bugs that change either draw them in glitches.ts. */
export function rider(m: Sink, s: State) {
  const plain = s.course === 'test'
  if (s.fall) {
    const { foot, pose, wheel, angle } = tumbling(s, s.fall)
    cheese(m, within(wheel, spin(angle)), plain)
    return figure(m, foot, pose, s)
  }
  const c = courseOf(s)
  const g = s.air ? 0 : Math.atan(slope(c, s.x))
  const p = perch(s.lean, dip(s.angle) * 0.162)
  const wheel = turned(point(c, s.x, s.height + p.hub, s.z), c.shape.bearing(s.x), p.tilt)
  cheese(m, within(wheel, spin(s.angle - g)), plain)
  mouse(m, within(wheel, turned([p.x, p.top, 0], 0, -p.tilt * 0.85, -p.tip + trembles(s, p.tip))), s)
}
