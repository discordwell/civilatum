import { FLOATS, Sink, stamp, type Frame } from '../../deadwatch/ending/mesh'
import { frameOf } from '../ride/cars'
import { hero as draw } from '../hero'
import { riders } from '../isle/lift'
import { toFrame } from '../ride/turns'
import type { LooseKind, Shot, State, V3, World } from '../types'

/** Farther than this a loose thing is not drawn. */
const LOOSE = 130
const made = new Map<LooseKind, Sink>()

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** What flies between the eye and him makes itself small: 1, and 0 right in front of the lens. By ride/careye.ts's job. */
function room(at: V3, half: V3, shot: Shot, s: State): number {
  const him = s.fall?.him.at ?? s.ride.at
  const [ax, ay, az] = [at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2]]
  if (ax * ax + ay * ay + az * az > 400) return 1
  const [dx, dy, dz] = [him[0] - shot.at[0], him[1] + 1.4 - shot.at[1], him[2] - shot.at[2]]
  const long = Math.hypot(dx, dy, dz) || 1
  const along = Math.max(0, Math.min(long - 3.2, (ax * dx + ay * dy + az * dz) / long)) / long
  const off = Math.hypot(ax - dx * along, ay - dy * along, az - dz * along) - half[1] * 0.6
  const u = Math.max(0, Math.min(1, (off - 0.9) / 1.6))
  return u * u * (3 - 2 * u)
}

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
    const k = room(at, thing.kind.half, shot, s)
    if (k > 0.02) stamp(sink, part, toFrame(q, at), k)
  }
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me !== undefined && far(a.at, shot.at) < (a.seen ?? a.wakes ?? 120) + 60) a.draw(me, sink, s, shot)
  }
  more?.(sink, s, shot)
  const hero = sink.n / FLOATS
  const from = sink.n
  // Whoever sits on top of his hats belongs to him, paper edge and all.
  riders(sink, w, s, shot, draw(sink, s, w, shot))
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
