import { FLOATS, Sink, stamp } from '../../deadwatch/ending/mesh'
import type { LooseKind, Quat, Shot, State, V3, World } from '../types'
import { rider } from './stroll'

/** Farther than this a loose thing is not drawn. */
const LOOSE = 130
const made = new Map<LooseKind, Sink>()

const axes = ([x, y, z, w]: Quat) => ({
  x: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)] as V3,
  y: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)] as V3,
  z: [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] as V3,
})
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Writes all that moves into the sink, and says at which corner he begins. */
export function live(sink: Sink, w: World, s: State, shot: Shot, more?: (sink: Sink, s: State, shot: Shot) => void): number {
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
    stamp(sink, part, { o: at, ...axes(q) })
  }
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me !== undefined && far(a.at, shot.at) < (a.seen ?? a.wakes ?? 120) + 60) a.draw(me, sink, s, shot)
  }
  more?.(sink, s, shot)
  const hero = sink.n / FLOATS
  rider(sink, s)
  return hero
}
