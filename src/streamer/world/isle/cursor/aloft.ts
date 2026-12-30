import { lerp } from '../../../deadwatch/ending/mesh'
import type { Eye, State, V3, World } from '../../types'
import { cutOf } from './boxes'
import { there } from './rim'
import type { Play } from './state'
import { crownsOf } from '../../ride/crowns'
import { inCrown } from './view'

/** What it carries he is on: from behind him and from one side, so far off that one sees all of it hang there, what it is made of, and the hole where it was. */
const OFF = { back: 14.5, side: 13, up: 4.4, part: 0.78 }
export function aloft(s: State, own: Eye, { id, seen }: Play): Eye | null {
  const c = cutOf(s, id!)
  if (!c?.moved) return null
  const { turn, by } = c.moved, yaw = c.yaw + turn, [cs, n] = [Math.cos(yaw), Math.sin(yaw)]
  const o = there(c, [c.at[0], c.floor, c.at[2]])
  const to = (ahead: number, right: number, y: number): V3 => [o[0] + cs * ahead + n * right, y, o[2] - n * ahead + cs * right]
  // It does not go up as high as the piece: one looks over its edge and no further.
  return { ...own, at: to(-OFF.back, OFF.side * seen!, o[1] - by[1] * (1 - OFF.part) + OFF.up), aim: to(2, 0, o[1] - 0.6), up: [0, 1, 0], wide: own.wide + 0.1, on: s.fall?.him.at ?? s.ride.at }
}
/** From which side: from the right, where its hand is not before him, if nothing stands there, nor a tree. */
export function sideOf(w: World, { at, yaw, m = 0, spots }: Play): 1 | -1 {
  const to = spots![1]!, trees = crownsOf(w)
  const stands = (side: number): number => [0, 0.25, 0.5, 0.75, 1].filter((u) => {
    const a = yaw + m * u, [cs, n] = [Math.cos(a), Math.sin(a)]
    const o: V3 = [lerp(at[0], to[0], u), lerp(at[1], to[1], u) + 11, lerp(at[2], to[2], u)]
    const eye: V3 = [o[0] - cs * OFF.back + n * OFF.side * side, o[1] + 2, o[2] + n * OFF.back + cs * OFF.side * side]
    return w.solid.ray([o[0], o[1] + 2.5, o[2]], eye, false, true) || trees.some((t) => [0.45, 0.7, 1].some((k) => inCrown(t, [lerp(o[0], eye[0], k), lerp(o[1] + 2.5, eye[1], k), lerp(o[2], eye[2], k)], 0.3)))
  }).length
  return stands(1) <= stands(-1) + 1 ? 1 : -1
}
