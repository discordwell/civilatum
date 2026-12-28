import { Sink, turned, within, type Frame } from '../deadwatch/ending/mesh'
import { cheese, spin } from './cheese'
import { courseOf, slope } from './course'
import { dip } from './engine'
import { along } from './fall'
import { clamp, ease, TAU } from './math'
import { point, spotAt } from './model'
import { mouse } from './mouse'
import type { Fall, State } from './types'

/** The wheel and him on it. The bugs that change either draw them in glitches.ts. */
export function rider(m: Sink, s: State) {
  if (s.fall) {
    const { foot, wheel, angle } = tumbling(s, s.fall)
    cheese(m, within(wheel, spin(angle)), false)
    return mouse(m, foot, s)
  }
  const c = courseOf(s)
  const tilt = s.lean * 0.75
  const g = s.air ? 0 : Math.atan(slope(c, s.x))
  const rise = 1.02 + Math.abs(tilt) * 0.21 - dip(s.angle) * 0.162
  const hub = turned(point(c, s.x, s.height + rise, s.z), c.shape.bearing(s.x), tilt)
  cheese(m, within(hub, spin(s.angle - g)), false)
  const tip = s.lean * 0.8
  const bob = Math.sin(s.tick * 0.36) * 0.15 * ease((Math.abs(tip) - 0.27) / 0.4)
  mouse(m, within(hub, turned([tip * 0.55, 0.985 - tip * tip * 0.12, 0], 0, -tilt * 0.85, -tip + bob)), s)
}

/** Both on their arcs. He turns over in a slip, and lies back in the long falls; the cheese tumbles, comes rolling and takes him. */
export function tumbling(s: State, f: Fall): { foot: Frame; wheel: Frame; angle: number } {
  const t = f.time
  const a = along(f.mouse, t)
  const w = along(f.wheel, t)
  const rolling = clamp((t - f.scoop) / (f.last - f.scoop))
  const loose = 1 - ease((t - f.seat) / Math.max(0.05, f.scoop - f.seat))
  const wheel = turned(spotAt([w.turn, w.out, w.up + 1]), w.turn, Math.sin(t * 5) * (f.kind === 'up' ? 0.3 : 1.2 * loose))
  const angle = s.angle + t * 9 * (f.side > 0 ? 1 : 0.8)
  // Thrown up the well by the canvas he stays on his wheel.
  if (f.kind === 'up') return { foot: within(wheel, turned([0, 0.985, 0], 0)), wheel, angle }
  // Up from where he sits onto the wheel that comes in under him.
  const hop = ease(rolling)
  const spot = spotAt([a.turn, a.out, a.up + hop * 2 + Math.sin(hop * Math.PI) * 0.5])
  const air = t < f.seat
  const over = f.kind === 'slip' && f.by !== 'void'
  const roll = !air ? 0 : over ? -f.side * TAU * ease((t - f.hang) / (f.seat - f.hang)) : 0
  const back = !air || over ? 0 : ease((t - f.hang) / 0.3) * (1 - ease((t - f.seat + 0.3) / 0.3))
  const body: Frame = within(turned([spot[0], spot[1] + (air ? 0.9 : 0), spot[2]], a.turn - 0.25 * back, 0, roll + back * (1.25 + Math.sin(t * 4) * 0.2)),
    turned([0, air ? -0.9 : 0, 0], 0))
  return { foot: body, wheel, angle }
}
