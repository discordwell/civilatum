import { cross, FLOATS, unit, type Sink, type Frame } from '../../deadwatch/ending/mesh'
import { hero as draw, landing, type HeroFrames } from '../hero'
import { riders } from '../isle/lift'
import { drawCarried } from '../isle/pocket'
import { carFx } from '../ride/carfx'
import { frameOf } from '../ride/cars'
import { spray } from '../ride/spray'
import { write } from '../signs/hand'
import { drawUnasked } from '../unasked'
import type { Shot, State, Style, V3, World } from '../types'
import { begins, keep } from './kept'

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

type Draws = (sink: Sink, s: State, shot: Shot) => void
/** He as he is: what stands on his sign is written on it, and whoever sits on top of his hats belongs to him, the line round him and all. */
export function himself(sink: Sink, w: World, s: State, shot: Shot, style?: Style): void {
  const frames: HeroFrames = {}
  const top = draw(sink, style === 'grey' && !s.style ? { ...s, style } : s, w, shot, frames)
  if (frames.sign && frames.what) write(sink, frames.sign, frames.what, { high: 0.29, wide: 1.03, tall: 0.47, lines: 2 })
  riders(sink, w, s, shot, top)
}
/** Writes all that moves into the sink, and says at which corner he begins. `more` and `him` are a game's own (Game.draw, Game.hero). */
export function live(sink: Sink, w: World, s: State, shot: Shot, more?: Draws, him?: Draws, style?: Style): number {
  sink.clear()
  begins()
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me !== undefined && far(a.at, shot.at) < (a.seen ?? a.wakes ?? 120) + 60) keep(a, me, sink, s, shot)
  }
  more?.(sink, s, shot)
  if (s.ride.kind === 'car') carFx(sink, s, s.ride)
  drawUnasked(sink, s)
  spray(sink, s, w)
  drawCarried(sink, s, shot)
  landing(sink, s, w)
  const hero = sink.n / FLOATS
  if (him) him(sink, s, shot)
  else himself(sink, w, s, shot, style)
  if (s.ride.kind === 'car' && s.ride.squash) squash(sink, hero * FLOATS, frameOf(s.ride), s.ride.squash)
  if (s.act?.kind === 'sticker') press(sink, hero * FLOATS, s)
  return hero
}

/**
 * `sticker`: something has rolled over him (places/heap/ball.ts), and `what` says for how many ticks he and his cheese are as
 * flat as one, on their side, on the ground whose way up is `ride.up`. At the end he pops up again.
 */
function press(sink: Sink, from: number, s: State): void {
  const { at, up, yaw } = s.ride as { at: V3; up?: V3; yaw: number }
  const n = up ?? [0, 1, 0]
  const age = s.tick - s.act!.tick, left = Number(s.act!.what) - age
  const u = Math.min(1, age / 5) * (left > 9 ? 1 : left / 9)
  const pop = left < 9 ? 1 + 0.25 * Math.sin((left / 9) * Math.PI) : 1
  // As he stood: ahead, up, and to his right. As he lies: ahead, to the left on the ground, and out of it.
  const ahead: V3 = unit(cross([Math.sin(yaw), 0, Math.cos(yaw)], n).map((v) => -v) as unknown as V3)
  const left3 = cross(n, ahead)
  const right = cross(ahead, n)
  const d = sink.data
  for (let i = from; i < sink.n; i += FLOATS) {
    const [x, y, z] = [d[i] - at[0], d[i + 1] - at[1], d[i + 2] - at[2]]
    // He stood on that ground, be it a wall.
    const along = (v: V3): number => x * v[0] + y * v[1] + z * v[2]
    const [a, h, b] = [along(ahead), along(n), along(right)]
    for (let k = 0; k < 3; k++) {
      const lies = at[k] + ahead[k] * a * 1.18 + left3[k] * (h - 1.6) * 1.18 + n[k] * (0.09 - b * 0.03)
      const stands = at[k] + (k === 1 ? y : k ? z : x) + n[k] * h * (pop - 1)
      d[i + k] = stands + (lies - stands) * u
      d[i + 3 + k] += (n[k] * (b > 0 ? -1 : 1) * 0.4 + n[k] - d[i + 3 + k]) * u * 0.8
    }
  }
}

/** All that was written since `from` becomes longer, higher and wider by these, along the axes of a frame: he and his car in the tip of the giant cone. */
export function squash(sink: Sink, from: number, { o, x, y, z }: Frame, [long, high, wide]: V3): void {
  const d = sink.data
  for (let i = from; i < sink.n; i += FLOATS) {
    const [a, b, c] = [d[i]! - o[0], d[i + 1]! - o[1], d[i + 2]! - o[2]]
    const u = (a * x[0] + b * x[1] + c * x[2]) * (long - 1), v = (a * y[0] + b * y[1] + c * y[2]) * (high - 1)
    const w = (a * z[0] + b * z[1] + c * z[2]) * (wide - 1)
    for (let k = 0; k < 3; k++) d[i + k]! += x[k]! * u + y[k]! * v + z[k]! * w
  }
}
