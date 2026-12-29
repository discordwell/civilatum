import { FLOATS, Sink, stamp } from '../../deadwatch/ending/mesh'
import { standIn } from '../ride/standin'
import { toFrame } from '../ride/turns'
import type { LooseKind, Shot, State, V3, World } from '../types'
import { rider } from './stroll'

/** Farther than this a loose thing is not drawn. */
const LOOSE = 130
const made = new Map<LooseKind, Sink>()

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Writes all that moves into the sink, and says at which corner he begins. */
export function live(sink: Sink, w: World, s: State, shot: Shot, more?: (sink: Sink, s: State, shot: Shot) => void,
  him?: (sink: Sink, s: State, shot: Shot) => void): number {
  sink.clear()
  const moved = new Map(s.loose.map((l) => [l.i, l]))
  for (const [i, thing] of w.loose.entries()) {
    const { at, q } = moved.get(i) ?? thing
    if (far(at, shot.at) > LOOSE) continue
    let part = made.get(thing.kind)
    if (!part) {
      made.set(thing.kind, part = new Sink())
      thing.kind.draw(part)
    }
    stamp(sink, part, toFrame(q, at))
  }
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me !== undefined && far(a.at, shot.at) < (a.seen ?? a.wakes ?? 120) + 60) a.draw(me, sink, s, shot)
  }
  more?.(sink, s, shot)
  const hero = sink.n / FLOATS
  if (him) him(sink, s, shot)
  else if (s.ride.kind === 'car') standIn(sink, s)
  else rider(sink, s)
  return hero
}
