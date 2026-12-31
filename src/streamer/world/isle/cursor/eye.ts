import { add, atIn, clamp, mix3, turned } from '../../../deadwatch/ending/mesh'
import { AT as WALL, walled } from '../../places/ring/cartons'
import { along } from '../../places/ring/road'
import { fit } from '../../ride/lent'
import type { Eye, State, V3 } from '../../types'
import { aloft } from './aloft'
import { ease } from './arrow'
import { FOLDS } from './chase'
import { gap } from './ringroad'
import { CURSOR, cursorOf, flat, secs, type Chase, type Folder } from './state'
import { backs, before as beforeIt, between, eyeAt, more, PASSES, SWINGS, turnsBy } from './view'

// The eye when the arrow has done something to him that his own cannot follow.

/** Null: his own. For Game.eye, before all others of the island. */
export function cursorEye(s: State, own: Eye, shape: number): Eye | null {
  const me = cursorOf(s)
  if (!me?.on) return null
  const c = me.chase
  const mine = c?.round ? round(s, own, before(s, own, c), c.round, c.side) : null
  if (me.sunk && s.held === CURSOR) return into(s, mine ?? own)
  if (me.play?.kind === 'fetch' && s.held === CURSOR) return carriedAlong(s, own)
  const piece = me.play?.seen && !s.held ? aloft(s, own, me.play) : null
  if (piece) return piece
  if (!c || s.held) return null
  const f = c.folder
  if (mine || !f) return mine
  // Whoever has fallen, or is somewhere else by now, is seen as ever.
  if (s.fall || flat(s.ride.at, f.at) > 34 || Math.abs(s.ride.at[1] - f.at[1]) > 3) return null
  if (!f.in) return own
  // One sees him shoot out of it, from beside it: over there at once, for between here and there is the folder. And at the end it goes round him, back to where one rides.
  return round(s, own, beside(s, own, f, shape), f.left ? 1 - secs(s, f.left) / SWINGS : 1, c.side)
}

/** From his own eye to another one it goes round him on that side, near him, and never through him. */
function round(s: State, own: Eye, to: Eye, part: number, side: 1 | -1): Eye {
  const u = ease(part), { at } = s.ride
  if (u >= 1) return to
  const polar = (e: Eye): [number, number, number] => [Math.atan2(e.at[2] - at[2], e.at[0] - at[0]), Math.hypot(e.at[0] - at[0], e.at[2] - at[2]), e.at[1]]
  const [[a, r, y], [b, q, z]] = [polar(own), polar(to)]
  const turn = a + turnsBy(a, b, side) * u, wide = r + (q - r) * u, mid = between(u), far = wide + (Math.min(wide, PASSES) - wide) * mid
  // Close to him it sees more to all sides.
  return { ...own, at: [at[0] + Math.cos(turn) * far, y + (z - y) * u, at[2] + Math.sin(turn) * far], aim: mix3(mix3(own.aim, to.aim, u), [at[0], at[1] + 2.6, at[2]], mid * 0.88), up: [0, 1, 0],
    wide: own.wide + (to.wide - own.wide) * u + 0.2 * mid, on: to.on }
}

/** It carries him over the trees, faster than his own could turn after him: right behind him all the way. */
function carriedAlong(s: State, own: Eye): Eye {
  const { at, yaw } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)], k = more(s)
  const to = (ahead: number, right: number, up: number): V3 => [at[0] + c * ahead + n * right, at[1] + up, at[2] - n * ahead + c * right]
  return { ...own, at: to(-9.6 - 2.4 * k, 3.4, 5 + k), aim: to(4, 1.6, 2.2 + 0.7 * k), up: [0, 1, 0], wide: 0.95, on: to(0, 0, 2.3) }
}
/** So near to him it comes there, in metres. */
const NEAREST = 3.1
/** He runs towards it, and behind him the road goes. It looks down the road and not where his nose points, or it would swing with every wobble. */
function before(s: State, own: Eye, chase: Chase): Eye {
  const { at, v } = s.ride, yaw = along(chase.s).yaw + (chase.way > 0 ? 0 : Math.PI), [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  const to = (ahead: number, right: number, up: number): V3 => [at[0] + c * ahead + n * right, at[1] + up, at[2] - n * ahead + c * right]
  // ROAD CLOSED: with the wall between the two he was a ghost for a second. So it backs away before him only as far as that, and is on the other side of it at once, just before he bursts out there.
  const k = more(s), far = 7.4 + v * 0.16 + 3 * k, wall = walled(s) ? gap(chase.s, WALL) * chase.way - 1.1 : far, ahead = wall > NEAREST && wall < far ? wall : far
  return { ...own, at: to(ahead, -2.7 - 0.7 * k, 5.4 + 0.7 * k - 0.3 * (far - ahead)), aim: to(-6.5, 1.7, 0.9 + 1.3 * k), up: [0, 1, 0], wide: 0.96, on: to(0, 0, 2.3) }
}
/** From beside the road: he comes out of the door, it falls shut, and what comes through it stops behind his back. It shakes with the blow, and as he rolls on it goes back with him as far as there is
 * room (view.ts), and from there it looks after him. */
function beside(s: State, own: Eye, f: Folder, shape: number): Eye {
  const h = f.shut ? secs(s, f.shut) - FOLDS.hits : -1, k = more(s), side = Math.sign(f.from[2]), shakes = h > 0 ? 0.32 * Math.exp(-h * 7) : 0
  const { at, on, past } = eyeAt(f, s), his = beforeIt(f, s.ride.at), wide = fit(0.92 + 0.02 * Math.min(past, 9), shape)
  const aim: [number, number, number] = [3 + on * 0.5 + past * 0.7, 3.4 + 0.7 * k + shakes * Math.sin(h * 61), side * clamp(his.near, 0, 9) * 0.4 + shakes * Math.cos(h * 47)]
  // Before all it is he who has to be in it, and not at its edge.
  const [ex, , ez] = backs(f.from, on), to = [Math.atan2(aim[0] - ex, (ez - aim[2]) * side), Math.atan2(his.on - ex, (ez - his.near * side) * side)] as const
  const most = EDGE * Math.atan(Math.tan(wide / 2) * shape), off = clamp(to[0] - to[1], -most, most) + to[1], far = (ez - aim[2]) * side
  aim[0] = ex + Math.tan(clamp(off, -1.3, 1.3)) * far
  return { ...own, at, aim: atIn(turned(f.at, f.yaw), aim), up: [0, 1, 0], wide, on: add(s.ride.at, [0, 2.3, 0]) }
}
/** So far from the middle of the picture he may be there, 1 is its edge. */
const EDGE = 0.68
/** Over the hole, straight down, and after him until there is nothing else in the picture. */
function into(s: State, own: Eye): Eye | null {
  const me = cursorOf(s)!, m = me.sunk!, f = s.fall
  if (!f) return null
  const t = secs(s, m.tick), him = f.him.at
  const yaw = f.from.yaw
  const back: V3 = [-Math.cos(yaw), 0, Math.sin(yaw)]
  const u = ease(t / 0.55)
  // It leans over the edge, then goes in head first.
  const over: V3 = add(add([m.at[0], m.high, m.at[2]], back, 4.5 * (1 - 0.7 * clamp((t - 0.5) / 0.7))), [0, 1, 0], 9.5 - 26 * Math.max(0, t - 0.55) ** 1.6)
  const at = mix3(own.at, over, u)
  return { ...own, at, aim: mix3(own.aim, him, Math.min(1, u * 1.3)), up: mix3([0, 1, 0], [-back[0], 0.12, -back[2]], u), wide: own.wide + 0.16 * u }
}
