import { Sink, turned, within, type Frame } from '../deadwatch/ending/mesh'
import { cheese, spin } from './cheese'
import { courseOf, slope } from './course'
import { dip } from './engine'
import { along } from './fall'
import { clamp, ease, mix, TAU } from './math'
import { point, spotAt } from './model'
import { mouse } from './mouse'
import { has } from './state'
import type { Fall, State } from './types'

/** The wheel, and him on it, off it, or walking ahead of it. */
export function rider(m: Sink, s: State) {
  if (s.fall) return tumbling(m, s, s.fall)
  const c = courseOf(s)
  const cube = has(s, 'cubeWheel')
  const tilt = s.lean * 0.75
  const g = s.air ? 0 : Math.atan(slope(c, s.x))
  const rise = cube ? 0.84 * (Math.abs(Math.cos(s.angle)) + Math.abs(Math.sin(s.angle)))
    : 1.02 + Math.abs(tilt) * 0.21 - dip(s.angle) * 0.162
  const hub = turned(point(c, s.x, s.height + rise, s.z), c.shape.bearing(s.x), tilt)
  if (s.loose) {
    const w = s.loose
    cheese(m, within(turned(point(c, w.x, w.height + 1, w.z), c.shape.bearing(w.x)), spin(w.angle)), cube)
  } else cheese(m, within(hub, spin(s.angle - g)), cube)
  if (has(s, 'mouseMissing')) return

  if (s.walking) {
    const w = ease(s.walking)
    const h = mix(s.height + 2, s.height, w) + Math.sin(w * Math.PI) * 0.75
    mouse(m, turned(point(c, s.x + 0.63 * w, h, s.z), c.shape.bearing(s.x), 0, g), s)
    return
  }
  const tip = s.lean * 0.8
  const bob = Math.sin(s.tick * 0.36) * 0.15 * ease((Math.abs(tip) - 0.27) / 0.4)
  mouse(m, within(hub, turned([tip * 0.55, (cube ? rise : 0.985) - tip * tip * 0.12, 0], 0, -tilt * 0.85, -tip + bob)), s)
}

/** Both on their arcs. He turns over in a slip, and lies back in the long falls; the cheese tumbles, comes rolling and takes him. */
function tumbling(m: Sink, s: State, f: Fall) {
  const t = f.time
  const a = along(f.mouse, t)
  const w = along(f.wheel, t)
  const rolling = clamp((t - f.scoop) / (f.last - f.scoop))
  const loose = 1 - ease((t - f.seat) / Math.max(0.05, f.scoop - f.seat))
  const cube = has(s, 'cubeWheel')
  const wheel = turned(spotAt([w.turn, w.out, w.up + 1]), w.turn, Math.sin(t * 5) * (f.kind === 'up' ? 0.3 : 1.2 * loose))
  cheese(m, within(wheel, spin(s.angle + t * 9 * (f.side > 0 ? 1 : 0.8))), cube)
  if (has(s, 'mouseMissing')) return
  // Thrown up the well by the canvas he stays on his wheel.
  if (f.kind === 'up') return mouse(m, within(wheel, turned([0, 0.985, 0], 0)), s)
  // Up from where he sits onto the wheel that comes in under him.
  const hop = ease(rolling)
  const spot = spotAt([a.turn, a.out, a.up + hop * 2 + Math.sin(hop * Math.PI) * 0.5])
  const air = t < f.seat
  const over = f.kind === 'slip' && f.by !== 'void'
  const roll = !air ? 0 : over ? -f.side * TAU * ease((t - f.hang) / (f.seat - f.hang)) : 0
  const back = !air || over ? 0 : ease((t - f.hang) / 0.3) * (1 - ease((t - f.seat + 0.3) / 0.3))
  const body: Frame = within(turned([spot[0], spot[1] + (air ? 0.9 : 0), spot[2]], a.turn - 0.25 * back, 0, roll + back * (1.25 + Math.sin(t * 4) * 0.2)),
    turned([0, air ? -0.9 : 0, 0], 0))
  mouse(m, body, s)
}
