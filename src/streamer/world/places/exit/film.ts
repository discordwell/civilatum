import { add, atIn, type V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Site, State, World } from '../../types'
import type { FamilyMe } from './family'
import { HIGH } from './ground'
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
function honked(s: State): Eye | null {
  const me = s.cast.family as FamilyMe | undefined
  if (!me?.film || s.fall || s.ride.v > 1) return null
  const { film: { yaw, ahead, right } } = me, o = s.ride.at
  const [x, , z] = inCar(me, o)
  // Past him on the side from which one looks it would be before him.
  if (x < -5 || (me.round && (me.round - me.off + z) * right < 0)) return null
  return { at: beside(o, yaw, ahead, right, 3.2), aim: beside(o, yaw, -2.4, -0.4, 3.4), up: [0, 1, 0], wide: 0.86, on: add(o, [0, 2, 0]) }
}
/** He has the glasses: all of them see it, and one sees all of them. */
function seen(s: State): Eye | null {
  const me = s.cast.family as FamilyMe | undefined
  if (!me?.glad || !me.on || s.fall || s.tick - me.glad > 230) return null
  const f = frameOf(me)
  return { at: atIn(f, [11.5, 9.6, 10.5]), aim: atIn(f, [-1.2, 7.6, 0]), up: [0, 1, 0], wide: 0.95, on: add(s.ride.at, [0, 2, 0]) }
}

export function films(site: Site): void {
  const all = { at: [-196, HIGH + 6, -146] as V3, half: [62, 16, 58] as V3 }
  site.lens({ id: 'exit.glad', ...all, idle: 0.25, blend: 0.8, eye: seen })
  site.lens({ id: 'exit.honks', ...all, idle: 0.7, blend: 1, eye: honked })
}
