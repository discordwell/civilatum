import { turned, within, type Frame, type Sink } from '../deadwatch/ending/mesh'
import { cheese, spin } from './cheese'
import { courseOf, slope } from './course'
import { dip } from './engine'
import { ease, mix } from './math'
import { perch, point } from './model'
import { figure, mouse } from './mouse'
import { has } from './state'
import { tumbling } from './tumble'
import type { State } from './types'

export { tumbling }

/** The wheel, and him on it, off it, or walking ahead of it. */
export function rider(m: Sink, s: State) {
  const cube = has(s, 'cubeWheel')
  const plain = s.course === 'test'
  if (s.fall) {
    const { foot, pose, wheel, angle } = tumbling(s, s.fall)
    cheese(m, sized(within(wheel, spin(angle)), s.radius), cube, plain)
    if (has(s, 'mouseMissing')) return
    return figure(m, foot, pose, s)
  }
  const c = courseOf(s)
  const g = s.air ? 0 : Math.atan(slope(c, s.x))
  const p = perch(s.lean, cube ? 0 : dip(s.angle) * 0.162)
  const hub = (cube ? 0.84 * (Math.abs(Math.cos(s.angle)) + Math.abs(Math.sin(s.angle))) : p.hub) * s.radius
  const wheel = turned(point(c, s.x, s.height + hub, s.z), c.shape.bearing(s.x), p.tilt)
  if (s.loose) {
    const w = s.loose
    cheese(m, sized(within(turned(point(c, w.x, w.height + s.radius, w.z), c.shape.bearing(w.x)), spin(w.angle)), s.radius), cube, plain)
  } else cheese(m, sized(within(wheel, spin(s.angle - g)), s.radius), cube, plain)
  if (has(s, 'mouseMissing')) return

  if (s.walking) {
    const w = ease(s.walking)
    const h = mix(s.height + 2, s.height, w) + Math.sin(w * Math.PI) * 0.75
    mouse(m, turned(point(c, s.x + 0.63 * w, h, s.z), c.shape.bearing(s.x), 0, g), s)
    return
  }
  // He trembles as it gets serious, and stands still when there is nothing more to be done.
  const far = Math.abs(p.tip)
  const bob = plain ? 0 : Math.sin(s.tick * 0.36) * 0.15 * ease((far - 0.27) / 0.3) * (1 - ease((far - 0.62) / 0.06))
  const top = cube ? hub : p.top * s.radius + (1 - s.radius) * 0.02
  mouse(m, within(wheel, turned([p.x * s.radius, top, 0], 0, -p.tilt * 0.85, -p.tip + bob)), s)
}

const sized = (f: Frame, k: number): Frame => k === 1 ? f
  : { o: f.o, x: [f.x[0] * k, f.x[1] * k, f.x[2] * k], y: [f.y[0] * k, f.y[1] * k, f.y[2] * k], z: [f.z[0] * k, f.z[1] * k, f.z[2] * k] }
