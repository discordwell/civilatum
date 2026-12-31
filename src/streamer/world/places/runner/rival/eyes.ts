import { fit } from '../../../ride/lent'
import { clamp } from '../../../ride/tuning'
import type { Eye, State, V3 } from '../../../types'
import { behind, LINE } from '../finish'
import { LONG, on, TOP } from '../line'
import { meOf, type Me } from './state'

// When both are down one wants to see all of it at once: him, the cardboard, and what hangs on the line. The eye stays where it was, behind him, and he rolls out before it.

/** So long he stops there, in ticks: longer where there is somebody to fall over. */
export const haltOf = (me: Me): number => (me.over?.how === 'won' ? 250 : 200)
/** And as long as he stays there of his own will all of it stays in the picture. */
export function stays(me: Me, s: State): boolean {
  const t = me.over ? s.tick - me.over.tick : -1, end = on(LONG)
  return t >= 0 && (t <= haltOf(me) || (Math.abs(s.ride.v) < 2.5 && t < 60 * 60 && Math.hypot(s.ride.at[0] - end.x, s.ride.at[2] - end.z) < 15))
}
export function eye(s: State, shape: number, own: Eye): Eye | null {
  const me = meOf(s)
  if (me?.other?.does === 'meets') return besides(shape, me.other.hats.length)
  if (!me || s.fall || s.held || s.rail) return null
  if (!stays(me, s)) return looksUp(me.from >= 0 || (!!me.last && s.tick - me.last.tick < 200), s, own)
  // Upright there is less room to the sides: from farther away, and higher. And higher too where there is something that lies on the ground.
  const tall = 1 - clamp((shape - 0.6) / 0.9), high = me.over!.how === 'won' ? 1 : 0
  return { at: behind(-6.8 - 5 * tall, 2.7 - 0.7 * tall, 3.9 + 1.9 * high + 1.2 * tall), aim: behind(13, -0.4 + (high ? 0.1 : 0.9) * tall, 4.1 - 0.5 * high - 0.6 * tall), up: [0, 1, 0], wide: fit(0.86, shape), on: s.ride.at }
}

/** From so many metres before the last thread on: his own eye, a little farther back and up, so that all of the line is in the picture before he is under it. */
const FROM = 11
function looksUp(rides: boolean, s: State, own: Eye): Eye | null {
  const [x, y, z] = s.ride.at, end = on(LONG), far = (x - end.x) * Math.cos(end.yaw) - (z - end.z) * Math.sin(end.yaw)
  if (!rides || far < -FROM || far > LINE.far - 1 || Math.hypot(x - end.x, z - end.z) > 24) return null
  const back = (k: number, a: number, b: number): number => b + (a - b) * k
  const at: V3 = [back(1.3, own.at[0], x), back(1.1, own.at[1], y) + 0.3, back(1.3, own.at[2], z)]
  return { ...own, at, aim: [own.aim[0], own.aim[1] + 1.9, own.aim[2]], wide: Math.max(own.wide, 0.98) }
}

/** Somebody has just opened an address: the two of them side by side at the top of the road, so that neither stands before the other, and the sea on the left. With a tower on his head he needs more room. */
function besides(shape: number, hats: number): Eye {
  const more = Math.min(8, Math.max(0, hats - 1.5))
  const tall = 1 - clamp((shape - 0.6) / 0.9), [c, n] = [Math.cos(TOP.yaw), Math.sin(TOP.yaw)]
  const at = (ahead: number, right: number, up: number): V3 => [TOP.x + c * ahead + n * right, TOP.y + up, TOP.z - n * ahead + c * right]
  return { at: at(-7.4 - 2.2 * tall - more * 0.95, 1.5 - 1.3 * tall + more * 0.25, 3.3 + 0.9 * tall), aim: at(6, -1.3 - 0.5 * tall - more * 0.1, 1.55 + 0.3 * tall + more * 0.62), up: [0, 1, 0], wide: fit(0.84, shape), on: at(0, 0, 2) }
}
