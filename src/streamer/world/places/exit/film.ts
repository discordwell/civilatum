import { add, atIn, turned, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Site, State, World } from '../../types'
import type { FamilyMe } from './family'
import { HIGH } from './ground'
import type { Track } from './loop'
import { frameOf, inCar } from './tower'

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
function seen(s: State, shape: number): Eye | null {
  const me = s.cast.family as FamilyMe | undefined
  const from = GLORIES[me?.view ?? -1]
  if (!me?.glad || !from || !me.on || s.fall || s.tick - me.glad > GLORY) return null
  const f = frameOf(me)
  return { at: atIn(f, from), aim: atIn(f, [-1.2, 7.6, 0]), up: [0, 1, 0], wide: fits(0.95, shape), on: add(s.ride.at, [0, 2, 0]) }
}
/** A narrow window sees as much to the sides as a wide one. */
const fits = (wide: number, shape: number): number => 2 * Math.atan(Math.tan(wide / 2) * Math.max(1, Math.min(1.6, 1.5 / shape)))

export function films(site: Site): void {
  const all = { at: [-196, HIGH + 6, -146] as V3, half: [62, 16, 58] as V3 }
  site.lens({ id: 'exit.glad', ...all, idle: 0.25, blend: 0.8, clear: true, eye: seen })
  site.lens({ id: 'exit.honks', ...all, idle: 0.7, blend: 1, clear: true, eye: honked })
}
