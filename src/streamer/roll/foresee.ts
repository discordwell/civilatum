import { atIn, type V3 } from '../deadwatch/ending/mesh'
import { camera, onPicture } from './camera'
import { along, missed, passes } from './arcs'
import { topAt } from './clear'
import { courseOf, floor } from './course'
import { step } from './engine'
import { through } from './glitcheye'
import { GIANT, grownTo } from './glitches'
import { fitPicture } from './heap/picture'
import { perch, point, spotAt } from './model'
import { always, type Box, type Room, type Seen } from './places'
import { has } from './state'
import { tumbling } from './tumble'
import type { Look, Shot, State } from './types'

// What the picture holds, now and for as long as a word is going to stand on it. The rules are pure, so the next second is
// played on a copy of the run: that says where he will be, his wheel and the eye, whatever throws them about meanwhile.

/** One moment of the picture. */
export interface Sight {
  /** Where a place of the world is in it, in CSS pixels. */
  on(at: V3): { x: number; y: number }
  /** Him alone. */
  him: Box
  /** What nobody may write over: him, his wheel, what catches him, the way ahead, your face. */
  seen: Seen[]
}

/** A round thing in the world, and how much it matters that one sees it. */
type Ball = readonly [at: V3, r: number, matters: number]

/** Him, the stars round his head while he sees them, his wheel, and in a fall what catches him, until it lets go. */
function both(s: State): Ball[] {
  const big = has(s, 'mouseGiant') ? GIANT : 1
  const hub = 1.1 * s.radius
  const stars = (at: V3): Ball => [at, 0.9 * big, 4]
  if (s.fall) {
    const f = s.fall
    const { foot, pose, wheel } = tumbling(s, f)
    // Grandma, who is too late, comes before it.
    const catchers = [...(missed(f) ? [passes(f)] : []), f.hit].map((t): Ball => {
      const p = along(f.mouse, t)
      return [spotAt([p.turn, p.out, p.up - 0.9]), 1.4, 5]
    })
    const over = (up: number) => grownTo(s, foot, atIn(foot, [0, up, 0]))
    return [[over(0.95), 1.12 * big, 12], [wheel.o, hub, 10], ...(f.time < f.leaves + 0.2 ? catchers : []), ...(pose.dizzy > 0.5 ? [stars(over(1.95))] : [])]
  }
  const c = courseOf(s)
  const w = s.loose
  const p = perch(s.lean)
  const [x, y, tip] = w ? [s.x + 0.4, s.height, 0] : [s.x + p.x, s.height + p.up * s.radius, p.tip]
  /** So far over his feet. */
  const over = (up: number) => point(c, x + Math.sin(tip) * up * big, y + Math.cos(tip) * up * big, s.z)
  const wheel = w ? point(c, w.x, w.height + s.radius, w.z) : point(c, s.x, s.height + s.radius, s.z)
  return [[over(0.95), 1.12 * big, 12], [wheel, hub, 10], ...(s.tick - s.reset < 32 ? [stars(over(1.95))] : [])]
}

/** The way ahead of him and what stands on it: where he has to look, but for a moment. */
function ahead(s: State): Ball[] {
  if (s.fall || s.goal) return []
  const c = courseOf(s)
  return [2, 3.5, 5, 6.5, 8, 9.5].map((far) => {
    const x = Math.min(c.long, s.x + far)
    const [low, top] = [floor(c, x), topAt(c, x, 0, 0.9)]
    return [point(c, x, (low + top) / 2 + 0.6), 0.9 + (top - low) / 2, 1.5]
  })
}

function sight(s: State, room: Room, on: Sight['on'], metre: number): Sight {
  const seen = [...both(s), ...ahead(s)].map(([at, r, matters]): Seen => {
    const { x, y } = on(at)
    return [{ x: x - r * metre, y: y - r * metre, w: 2 * r * metre, h: 2 * r * metre }, matters]
  })
  return { on, him: seen[0][0], seen: [...seen, ...always(room)] }
}
/** As it is now. */
export const present = (s: State, shot: Shot, room: Room) => sight(s, room, onto(shot, room), room.h / shot.size)
const onto = (shot: Shot, { w, h }: Room): Sight['on'] => (at) => {
  const p = onPicture(shot, at)
  return { x: p.left * w, y: p.top * h }
}

/** Ticks from one look ahead to the next. */
const EVERY = 5

/** Now, and every few ticks for so many seconds. He goes on as he goes, holds on to Space, and does not fall. */
export function foresee(s: State, shot: Shot, room: Room, look: Look, seconds: number): Sight[] {
  const { w, h } = room
  const eye = camera()
  const see = (k: State) => {
    const next = eye(k, w, h, look)
    fitPicture(next, k, w / h, look)
    return through(k, next, w / h, look)
  }
  const copy: State = structuredClone({ ...s, moments: [] })
  // This eye has settled where the real one is still on its way to, as fast as camera.ts lets it.
  const first = see(copy)
  const [is, was] = [onto(shot, room), onto(first, room)]
  const drive = Math.sign(Math.round(s.speed))
  const sights: Sight[] = []
  for (let t = 0; t <= seconds * 60; t++) {
    const lean = Math.abs(copy.lean) > 0.25 ? -Math.sign(copy.lean) : 0
    if (t) step(copy, { drive, lean, jump: s.charge > 0 })
    if (t % EVERY) continue
    const next = t ? see(copy) : first
    const late = Math.exp((-7 * t) / 60)
    const will = onto(next, room)
    const on: Sight['on'] = (at) => {
      const [p, a, b] = [will(at), is(at), was(at)]
      return { x: p.x + (a.x - b.x) * late, y: p.y + (a.y - b.y) * late }
    }
    sights.push(sight(copy, room, on, h / next.size + (h / shot.size - h / first.size) * late))
  }
  return sights
}
