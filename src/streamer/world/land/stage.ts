import { FLOATS, type Frame, type Sink } from '../../deadwatch/ending/mesh'
import { frameOf } from '../ride/cars'
import { hero as draw } from '../hero'
import { riders } from '../isle/lift'
import { carFx } from '../ride/carfx'
import type { Shot, State, V3, World } from '../types'

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

type Draws = (sink: Sink, s: State, shot: Shot) => void
/** Writes all that moves into the sink, and says at which corner he begins. `more` and `him` are a game's own (Game.draw, Game.hero). */
export function live(sink: Sink, w: World, s: State, shot: Shot, more?: Draws, him?: Draws): number {
  sink.clear()
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me !== undefined && far(a.at, shot.at) < (a.seen ?? a.wakes ?? 120) + 60) a.draw(me, sink, s, shot)
  }
  more?.(sink, s, shot)
  if (s.ride.kind === 'car') carFx(sink, s, s.ride)
  const hero = sink.n / FLOATS
  const from = sink.n
  if (him) him(sink, s, shot)
  // Whoever sits on top of his hats belongs to him, paper edge and all.
  else riders(sink, w, s, shot, draw(sink, s, w, shot))
  if (s.ride.kind === 'car' && s.ride.squash) squash(sink, from, frameOf(s.ride), s.ride.squash)
  return hero
}

/** All that was written since `from` becomes longer, higher and wider by these, along the axes of a frame. */
export function squash(sink: Sink, from: number, { o, x, y, z }: Frame, [long, high, wide]: V3): void {
  const d = sink.data
  for (let i = from; i < sink.n; i += FLOATS) {
    const [a, b, c] = [d[i]! - o[0], d[i + 1]! - o[1], d[i + 2]! - o[2]]
    const u = (a * x[0] + b * x[1] + c * x[2]) * (long - 1), v = (a * y[0] + b * y[1] + c * y[2]) * (high - 1)
    const w = (a * z[0] + b * z[1] + c * z[2]) * (wide - 1)
    for (let k = 0; k < 3; k++) d[i + k]! += x[k]! * u + y[k]! * v + z[k]! * w
  }
}
