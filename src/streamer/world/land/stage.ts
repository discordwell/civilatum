import { add, cross, FLOATS, unit, type Sink } from '../../deadwatch/ending/mesh'
import { hero as draw, landing, worn, type HeroFrames } from '../hero'
import { bib } from '../isle/home/bib'
import { squash } from '../hero/frame'
import { riders } from '../isle/lift'
import { stoop } from '../isle/stoop'
import { fx } from '../fx'
import { shadowed, softOver } from '../fx/memory'
import { drawCarried } from '../isle/pocket'
import { carFx } from '../ride/carfx'
import { frameOf } from '../ride/cars'
import { spray } from '../ride/spray'
import { cry } from '../signs/cry'
import { write } from '../signs/hand'
import { drawUnasked } from '../unasked'
import { givesWay, outOfTheWay, whole } from '../draw/way'
import type { Shot, State, Style, V3, World } from '../types'
import { begins, boxOf, keep } from './kept'
import { boxSeen } from './lens'

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

type Draws = (sink: Sink, s: State, shot: Shot) => void
/** He as he is: what stands on his sign is written on it, and whoever sits on top of his hats belongs to him, the line round him and all. */
export function himself(sink: Sink, w: World, it: State, shot: Shot, style?: Style): void {
  const hop = it.ride.kind === 'wheel' && !it.fall ? it.ride.body?.hop : undefined, up = hop?.tick === it.tick ? hop.up : 0, [x, y, z] = it.ride.at
  const s: State = up ? { ...it, ride: { ...it.ride, at: [x, y + up, z] } as State['ride'] } : it
  const frames: HeroFrames = {}
  const top = draw(sink, style === 'grey' && !s.style ? { ...s, style } : s, w, shot, frames)
  if (frames.sign && frames.what) write(sink, frames.sign, frames.what, { high: 0.29, wide: 1.03, tall: 0.47, lines: 2 })
  if (frames.body) bib(sink, s, frames.body)
  worn(sink, s, frames, shot)
  riders(sink, w, s, shot, top, frames)
}
/** How much room somebody took up when he was drawn last, and in which picture that was. */
interface Room { low: V3; high: V3; at: number }
const rooms = new WeakMap<World, { picture: number; of: Map<string, Room> }>()
/** So many pictures nobody draws whom one does not see: then again, for he may have gone somewhere. Half of all that moves is behind one's back. */
const AGAIN = 9
/** Is he in the picture, or his shadow? What stands beside it throws one into it, more than twice as long as it is high where the sun is low. */
function inSight({ low, high }: Room, shot: Shot): boolean {
  const by = 3 + Math.min(24, (high[1] - low[1]) * 2.4)
  return boxSeen(shot.vp, [low[0] - by, low[1] - by, low[2] - by], [high[0] + by, high[1] + 3, high[2] + by])
}

/** Writes all that moves into the sink, and says at which corner he begins. `more` and `him` are a game's own (Game.draw, Game.hero). `all`: also what is behind one's
 * back, for a mirror. `level`: how good a picture the machine can keep up with (draw/pace.ts); the worse, the longer whoever hardly moves keeps his drawing. */
export function live(sink: Sink, w: World, s: State, shot: Shot, more?: Draws, him?: Draws, style?: Style, all = false, level = 0): number {
  sink.clear()
  softOver()
  begins(level)
  let seen = rooms.get(w)
  if (!seen) rooms.set(w, (seen = { picture: 0, of: new Map() }))
  // A picture that is about two of them has been chosen so that nothing stands before them (isle/pair.ts); Grandma had come and gone at the long table meanwhile.
  const now = ++seen.picture, eyes = shot.also ? undefined : givesWay(w, shot).on
  const gone = new Set(outOfTheWay)
  outOfTheWay.clear()
  /** Between the eye and him, or so near to the eye that it fills the picture. But what he can steer to does not go for that: the anvil beside him was not there any more just when he could have had it (2026-12-31). */
  const hides = eyes && ((it: { n: number; low: V3; high: V3 }, lure: boolean, was: boolean): boolean => it.n > 0 && whole(it.low, it.high, eyes, shot, lure ? 'lure' : 'all', was))
  for (const [i, a] of w.actors.entries()) {
    const me = s.cast[a.id]
    if (me === undefined || far(a.at, shot.at) >= (a.seen ?? a.wakes ?? 120) + 60) continue
    const last = seen.of.get(a.id), away = !all && !a.roams && !!last && !inSight(last, shot)
    if (away && now - last.at < AGAIN * (level > 1 ? 2 : 1) + (i % 5)) continue
    let room: { low: V3; high: V3 } | null = null
    if (a.roams) {
      const from = sink.n
      a.draw(me, sink, s, shot, w)
      if (sink.n > from) room = !last || now - last.at > 3 ? boxOf(sink.data, from, sink.n) : last
    } else {
      // Out of sight he is drawn as he is now, not as he was: only so one knows where he has got to.
      const goes = a.stays ? undefined : hides && ((it: { n: number; low: V3; high: V3 }): boolean => hides(it, !!a.lure, gone.has(a.id))), it = keep(a, me, sink, s, shot, w, away, goes)
      if (goes?.(it)) outOfTheWay.add(a.id)
      if (it.n) room = it
    }
    // Whoever has nothing to show now may have in the next picture.
    if (!room) seen.of.delete(a.id)
    else if (room !== last) seen.of.set(a.id, { low: room.low, high: room.high, at: now })
  }
  more?.(sink, s, shot)
  if (s.ride.kind === 'car') carFx(sink, s, s.ride)
  drawUnasked(sink, s)
  // (On the alp water is water: fx/alp/.)
  if (style !== 'alp') spray(sink, s, w)
  fx(sink, s, w, shot.at, style)
  drawCarried(sink, s, shot)
  shadowed(landing(s, w))
  cry(sink, s, shot)
  const hero = sink.n / FLOATS
  if (him) him(sink, s, shot)
  else himself(sink, w, s, shot, style)
  stoop(sink, hero * FLOATS, s)
  if (s.ride.kind === 'car' && s.ride.squash) squash(sink, hero * FLOATS, frameOf(s.ride), s.ride.squash)
  if (s.act?.kind === 'sticker') press(sink, hero * FLOATS, w, s)
  return hero
}

/**
 * `sticker`: something has rolled over him (places/heap/ball.ts), and `what` says for how many ticks he and his cheese are as
 * flat as one, on their side, on the ground whose way up is `ride.up`. At the end he pops up again.
 */
export function press(sink: Sink, from: number, w: World, s: State): void {
  const { at, up, yaw } = s.ride as { at: V3; up?: V3; yaw: number }
  const n = up ?? [0, 1, 0]
  const age = s.tick - s.act!.tick, left = Number(s.act!.what) - age
  const u = Math.min(1, age / 5) * (left > 9 ? 1 : left / 9)
  const pop = left < 9 ? 1 + 0.25 * Math.sin((left / 9) * Math.PI) : 1
  // As he stood: ahead, up, and to his right. As he lies: ahead, to the left on the ground, and out of it.
  const ahead: V3 = unit(cross([Math.sin(yaw), 0, Math.cos(yaw)], n).map((v) => -v) as unknown as V3)
  const left3 = cross(n, ahead)
  const right = cross(ahead, n)
  // On top of all that lies under him, a sheet of paper, the edge of a plank: he is thinner than either.
  let over = 0
  if (n[1] > 0.8) for (const a of [-1.2, 0, 1.2]) for (const b of [-1.8, -0.6, 0.6, 1.8]) {
    const p = add(add(at, ahead, a), left3, b), lies = w.solid.under(p[0], p[1] + 0.5, p[2])?.y ?? -Infinity
    over = Math.max(over, Math.min(0.5, (lies - p[1]) * n[1]))
  }
  const d = sink.data
  for (let i = from; i < sink.n; i += FLOATS) {
    const [x, y, z] = [d[i] - at[0], d[i + 1] - at[1], d[i + 2] - at[2]]
    // He stood on that ground, be it a wall.
    const along = (v: V3): number => x * v[0] + y * v[1] + z * v[2]
    const [a, h, b] = [along(ahead), along(n), along(right)]
    for (let k = 0; k < 3; k++) {
      const lies = at[k] + ahead[k] * a * 1.18 + left3[k] * (h - 1.6) * 1.18 + n[k] * (0.14 + over - b * 0.03)
      const stands = at[k] + (k === 1 ? y : k ? z : x) + n[k] * h * (pop - 1)
      d[i + k] = stands + (lies - stands) * u
      d[i + 3 + k] += (n[k] * (b > 0 ? -1 : 1) * 0.4 + n[k] - d[i + 3 + k]) * u * 0.8
    }
  }
}
