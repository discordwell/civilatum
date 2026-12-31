import { add, cross, lerp, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { heightAt } from '../../solid'
import type { Eye, State, V3, World } from '../../types'
import { cutOf } from './boxes'
import { there } from './rim'
import type { Play } from './state'
import { crownsOf } from '../../ride/crowns'
import { inCrown } from './view'

/** What it carries he is on: from behind him and from one side, so far off that one sees all of it hang there, what it is made of, and the hole where it was. */
const OFF = { back: 14.5, side: 13, up: 4.4, part: 0.78 }
/** From `side` (1 his right, -1 his left, in between more from behind him) as it hangs at `o`, turned like that, `up` metres over where it was. */
function eyeAt(o: V3, yaw: number, up: number, side: number): V3 {
  const [cs, n] = [Math.cos(yaw), Math.sin(yaw)], back = OFF.back + 4 * (1 - Math.abs(side)), right = OFF.side * side
  // It does not go up as high as the piece: one looks over its edge and no further.
  return [o[0] - cs * back + n * right, o[1] - up * (1 - OFF.part) + OFF.up, o[2] + n * back + cs * right]
}
const aimAt = (o: V3, yaw: number): V3 => [o[0] + Math.cos(yaw) * 2, o[1] - 0.6, o[2] - Math.sin(yaw) * 2]
export function aloft(s: State, own: Eye, { id, seen }: Play): Eye | null {
  const c = cutOf(s, id!)
  if (!c?.moved) return null
  const { turn, by } = c.moved, yaw = c.yaw + turn, o = there(c, [c.at[0], c.floor, c.at[2]])
  return { ...own, at: eyeAt(o, yaw, by[1], seen!), aim: aimAt(o, yaw), up: [0, 1, 0], wide: own.wide + 0.1, on: s.fall?.him.at ?? s.ride.at }
}

/** From the right, where its hand is not before him; from the left; and more from behind, so much worse is each of them. */
const SIDES = [[1, 0], [-1, 0.5], [0.35, 1], [-0.35, 1.2]] as const
/** Where it is looked at: how much of its way it has gone, and how high it hangs. */
const WAY = [[0, 1], [0, 6], [0, 11], [0.25, 11], [0.5, 11], [0.75, 11], [1, 11], [1, 6], [1, 1]] as const
/** So near the lens nothing may stand, in metres. */
const NEAR = 11
/** From which side: where the least gets before him or before the lens on all of the way. The gate of a place went by there and had a third of the picture (2026-12-30). */
export function sideOf(w: World, { at, yaw, m = 0, spots }: Play): number {
  const to = spots![1]!, trees = crownsOf(w)
  const cost = (side: number): number => WAY.reduce((sum, [u, up]) => {
    const a = yaw + m * u, o: V3 = [lerp(at[0], to[0], u), lerp(at[1], to[1], u) + up, lerp(at[2], to[2], u)]
    const eye = eyeAt(o, a, up, side), him: V3 = [o[0], o[1] + 2.5, o[2]]
    const hid = w.solid.ray(him, eye, false, true) || trees.some((t) => [0.45, 0.7, 1].some((k) => inCrown(t, mix3(him, eye, k), 0.3)))
    // What stands right before the lens, all over the picture: three by three of it.
    const ahead = unit(sub(aimAt(o, a), eye)), right = unit(cross(ahead, [0, 1, 0])), over = cross(right, ahead)
    let covers = 0
    for (const x of [-0.75, 0, 0.75]) for (const y of [-0.42, -0.1, 0.25]) {
      const hit = w.solid.ray(eye, add(eye, unit(add(add(ahead, right, x), over, y)), NEAR), false, true)
      if (hit && hit.at[1] > heightAt(w.land, hit.at[0], hit.at[2]) + 0.8) covers++
    }
    return sum + (hid ? 2 : 0) + covers / 3
  }, 0)
  let [best, least]: [number, number] = [1, Infinity]
  for (const [side, worse] of SIDES) {
    const c = cost(side) + worse
    if (c < least) [best, least] = [side, c]
    if (c <= 1e-6) break
  }
  return best
}
