import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import { hero as draw } from '../hero'
import { riders } from '../isle/lift'
import { carFx } from '../ride/carfx'
import type { Shot, State, V3, World } from '../types'

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Writes all that moves into the sink, and says at which corner he begins. */
export function live(sink: Sink, w: World, s: State, shot: Shot, more?: (sink: Sink, s: State, shot: Shot) => void): number {
  sink.clear()
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me !== undefined && far(a.at, shot.at) < (a.seen ?? a.wakes ?? 120) + 60) a.draw(me, sink, s, shot)
  }
  more?.(sink, s, shot)
  if (s.ride.kind === 'car') carFx(sink, s, s.ride)
  const hero = sink.n / FLOATS
  // Whoever sits on top of his hats belongs to him, paper edge and all.
  riders(sink, w, s, shot, draw(sink, s, w, shot))
  return hero
}
