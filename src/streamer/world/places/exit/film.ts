import { add, atIn, turned, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Site, State, World } from '../../types'
import type { FamilyMe } from './family'
import { HIGH } from './ground'
import type { Track } from './loop'
import { frameOf, inCar, leant, TOP } from './tower'

// The two moments with the family that one has to see from outside: they stand behind him and honk, and he has found the glasses. As soon as he
// presses a key the eye is behind him again.

/** From before him, so that one sees who it is that honks: he before the bumper, and over him the dog. */
const FILMS = [[9, 9.5], [12, 6], [13, 3], [15, 0.5], [9, -9.5]] as const
/** What of him and of them has to be free: ahead of him, to his right, and up. */
const SHOWS = [[0, 0, 2.2], [0, 0, 0.6], [-3, 1.6, 1.6], [-4, 1, 3.4], [-8, 1, 3.4], [-11, 1, 5], [-7, 0, 9.6]] as const
/** From where: so far ahead of him and to his right, as the road ran. */
export interface Film { yaw: number; ahead: number; right: number }
const beside = ([x, y, z]: V3, yaw: number, ahead: number, right: number, up: number): V3 =>
  [x + Math.cos(yaw) * ahead + Math.sin(yaw) * right, y + up, z - Math.sin(yaw) * ahead + Math.cos(yaw) * right]
/** The first of them from which there is nothing before the two; `yaw` is that of the road where he is. They have to come from behind him: from in front
 * he sees them himself. */
export function filmed(yaw: number, s: State, w: World): Film | null {
  const { at: o, yaw: his } = s.ride
  if (Math.cos(his - yaw) < 0.3) return null
  const shows = SHOWS.map(([ahead, right, up]) => beside(o, yaw, ahead, right, up))
  const free = FILMS.find(([ahead, right]) => {
    const eye = beside(o, yaw, ahead, right, 3.2)
    return !w.solid.touch(eye, 1.2).length && shows.every((p) => !w.solid.ray(p, eye))
  })
  return free ? { yaw, ahead: free[0], right: free[1] } : null
}
function honked(s: State, shape: number): Eye | null {
  const me = s.cast.family as FamilyMe | undefined
  if (!me?.film || s.fall || s.ride.v > 1) return null
  const { film: { yaw, ahead, right } } = me, o = s.ride.at
  const [x, , z] = inCar(me, o)
  // Past him on the side from which one looks it would be before him.
  if (x < -5 || (me.round && (me.round - me.off + z) * right < 0)) return null
  return { at: beside(o, yaw, ahead, right, 3.2), aim: beside(o, yaw, -2.4, -0.4, 3.4), up: [0, 1, 0], wide: fits(0.86, shape), on: add(o, [0, 2, 0]) }
}
/** He has the glasses: all of them see it, and one sees all of them, from one of these points in the wagon's own frame. */
const GLORIES: readonly V3[] = [[11.5, 9.6, 10.5], [16, 8.6, 3.5], [16, 8.6, -2], [11.5, 9.6, -10.5]]
const FACES: readonly V3[] = [[-3.35, 12.4, -1.05], [0.95, 4, 0.7], [-0.95, 3.6, 1]]
/** For so many ticks. */
export const GLORY = 230
/** Which of them: the first from which nothing will come before their faces as long as it lasts; -1 for none. */
export function glories(me: FamilyMe, t: Track, w: World): number {
  return GLORIES.findIndex((from) => Array.from({ length: 12 }, (_, k) => k * 2.4).every((far) => {
    const i = Math.floor((me.along + far) / t.step) % t.n
    const f = turned([t.x[i]!, t.y[i]!, t.z[i]!], t.yaw[i]!)
    const eye = atIn(f, from)
    return !w.solid.touch(eye, 1).length && FACES.every((p) => !w.solid.ray(atIn(f, p), eye))
  }))
}
/** The way he turns to be seen in it: the glasses on their suitcase look to his right (hats/), so that is the side he shows. */
function poses(me: FamilyMe, him: V3): number | null {
  const from = GLORIES[me.view]
  if (!from) return null
  const [x, , z] = atIn(frameOf(me), from)
  return Math.atan2(him[2] - z, x - him[0]) + 1.25
}
/** The moment is his: as long as they cheer, and he does not want to go anywhere, he stands in the middle of the top, and shows whoever looks what he has on. */
export function glory(me: FamilyMe, s: State): void {
  const { drive, lean, jump } = s.input
  if (!me.glad || s.tick - me.glad >= GLORY || !me.on || s.ride.air || drive || lean || jump) return
  const [mx, , mz] = leant(frameOf(me), me, TOP.x, TOP.top, TOP.z).o, [rx, ry, rz] = s.ride.at
  if (Math.hypot(mx - rx, mz - rz) < 1.6) s.ride.at = [rx + (mx - rx) * 0.06, ry, rz + (mz - rz) * 0.06]
  const to = poses(me, s.ride.at)
  if (to !== null) s.ride.yaw += Math.atan2(Math.sin(to - s.ride.yaw), Math.cos(to - s.ride.yaw)) * 0.09
}
function seen(s: State, shape: number): Eye | null {
  const me = s.cast.family as FamilyMe | undefined
  const from = GLORIES[me?.view ?? -1]
  if (!me?.glad || !from || !me.on || s.fall || s.tick - me.glad > GLORY) return null
  const f = frameOf(me)
  return { at: atIn(f, from), aim: atIn(f, [-1.2, 7.6, 0]), up: [0, 1, 0], wide: fits(0.95, shape), on: add(s.ride.at, [0, 2, 0]) }
}
/** Somebody as large as a house looks down at him: the eye stays where it is, and turns up to the two of them and opens as far as it takes. `to`: what one has to
 * see of him up there, and `size` metres round it. Null when that is behind one's back. */
export function glance(own: Eye, shape: number, him: V3, to: V3, size: number): Eye | null {
  const way = (p: V3): [round: number, up: number, far: number] => {
    const [x, y, z] = [p[0] - own.at[0], p[1] - own.at[1], p[2] - own.at[2]], far = Math.hypot(x, z)
    return [Math.atan2(-z, x), Math.atan2(y, far), far]
  }
  const near = (a: number, low: number, high: number): number => Math.max(low, Math.min(high, a))
  const [yaw, up] = way(own.aim), his = way(him), its = way(to), heart = way(add(him, [0, 1.5, 0]))[1]
  const round = (a: number): number => Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw))
  if (Math.abs(round(its[0])) > 1.3) return null
  const [a, b, big] = [round(his[0]), round(its[0]), size / its[2]]
  // Half of the widest it opens for that; more in a narrow window.
  const most = Math.max(own.wide / 2, Math.atan(0.71 * near(1.5 / shape, 1, 1.4)))
  let [half, turn, pitch] = [own.wide / 2, 0, up]
  // What is far to the side is higher in the picture, or lower, than it is: so once more, and again.
  for (let i = 0; i < 4; i++) {
    const wide = Math.atan(Math.tan(half) * shape)
    // To the side as little as it takes, and he himself stays in the picture.
    turn = near(near(0, b - wide + big + 0.06, b + wide - big - 0.06), a - wide + 0.2, a + wide - 0.2)
    const seen = (angle: number, aside: number): number => Math.atan(Math.tan(angle) / Math.cos(aside - turn))
    const low = seen(his[1], a) - 0.05, high = seen(its[1] + big, b) + 0.02
    const beside = Math.atan(Math.tan((Math.abs(b - a) + big + 0.26) / 2) / shape)
    half = near(Math.max((high - low) / 2, beside), own.wide / 2, most)
    // Where there is not room for both, he counts, down to his middle.
    pitch = Math.min(Math.max(high - half, Math.min(up, low + half)), seen(heart, a) + half - 0.05)
  }
  const [c, way2] = [Math.cos(pitch) * 10, yaw + turn]
  return { ...own, both: true, aim: add(own.at, [Math.cos(way2) * c, Math.sin(pitch) * 10, -Math.sin(way2) * c]), wide: 2 * half }
}
/** A narrow window sees as much to the sides as a wide one. */
const fits = (wide: number, shape: number): number => 2 * Math.atan(Math.tan(wide / 2) * Math.max(1, Math.min(1.6, 1.5 / shape)))

export function films(site: Site): void {
  const all = { at: [-196, HIGH + 6, -146] as V3, half: [62, 16, 58] as V3 }
  site.lens({ id: 'exit.glad', ...all, idle: 0.25, blend: 0.8, clear: true, eye: seen })
  site.lens({ id: 'exit.honks', ...all, idle: 0.7, blend: 1, clear: true, eye: honked })
}
