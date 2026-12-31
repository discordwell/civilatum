import type { Pose } from '../../../roll/pose'
import { toward } from '../../../roll/pose'
import { courseOf, floor, ground } from '../../../roll/course'
import { clamp } from '../../../roll/math'
import { point } from '../../../roll/model'
import type { Tells } from '../../../roll/tells'
import type { State as Climb } from '../../../roll/types'
import type { Now } from '../../fx/memory'
import type { V3 } from '../../types'
import { CLIMB } from './shape'

// What the climb tells somebody new (roll/tells.ts), in the picture: the strip on which he lets go of Space, how far that takes him, and which way he wants to lean himself.

/** It comes in over so many metres of his way, and is so wide to either side of its middle. */
const FADES = 2.2, HALF = 0.9
const lifted = ([x, y, z]: V3): V3 => [x, y + CLIMB, z]

/** How far the space bar has grown out of the road before him, 0 to 1. */
export const barOf = (c: Climb, { bar }: Tells): number => (bar ? clamp(1 - (bar.from - c.x - 2.2) / FADES) : 0)

export function markOf(c: Climb, { spot, space, lands }: Tells): Now | null {
  if (!spot) return null
  const course = courseOf(c), wide = 0.5, z = clamp(c.z, -0.8, 0.8)
  const on = (x: number, up = 0.03): V3 => lifted(point(course, x, ground(course, x, z) + up, z))
  const across = (x: number, half: number): V3 => { const [a, b] = [point(course, x, 0, 0), point(course, x, 0, 1)]; return [(b[0] - a[0]) * half, 0, (b[2] - a[2]) * half] }
  const line = Array.from({ length: 9 }, (_, i) => on(spot.from + ((spot.to - spot.from) * i) / 8))
  const till = spot.from - c.x, inside = till <= 0 && c.x <= spot.to
  let goes: Now['lands'] = null
  if (lands) {
    // On top of something it is as high as he stands there, and level; else it lies on the way as it slopes.
    const top = Math.abs(lands.height - ground(course, lands.x, lands.z)) > 0.1
    const at = (x: number, y: number): V3 => lifted(point(course, x, y, lands.z))
    const way = [...lands.way.map(([x, y, side]) => lifted(point(course, x, y, side))), at(lands.x, (top ? lands.height : ground(course, lands.x, lands.z)) + 0.04)]
    const [a, b] = top ? [at(lands.x - wide, 0), at(lands.x + wide, 0)] : [at(lands.x - wide, floor(course, lands.x - wide)), at(lands.x + wide, floor(course, lands.x + wide))]
    goes = { way, ahead: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], side: across(lands.x, 1.25), over: lands.over, full: c.charge }
  }
  return { line, side: across((spot.from + spot.to) / 2, HALF), best: 0.5, much: clamp(1 - (till - 5.5) / FADES), hot: inside && space === 'go' ? 1 : 0.62, tint: [1.9, 1.12, 0.12], lands: goes }
}

/** He knows which way it goes: he looks there, his arms reach for it, and he throws himself over that way, a little before the key would. `lean` 1 is up the way, to the right in the picture.
 * And as soon as Space should be down he goes down in his knees, and further with it. */
export function wantsTo(p: Pose, { lean, much, down, space }: Tells, charge: number): void {
  if (space === 'hold' && !charge) toward(p, 0.5, { coil: 1, slip: -0.34, shell: -0.13, nod: -0.12, hands: [[-0.2, 0.02, -0.6], [-0.2, 0.02, 0.6]], roll: -0.3 })
  if (!lean) return
  const u = much * (down ? 0.6 : 1)
  toward(p, u, lean > 0
    ? { yaw: -0.5, turn: 0.1, nod: 0.02, roll: -0.34, fore: 0.16, gaze: [6, 1.2, 0.6], you: 0, hands: [[0.95, 0.5, -0.3], [1.02, 0.42, 0.42]], splay: 1, brow: 0.7, arch: 0.6, wide: 0.5 }
    : { yaw: -2.3, turn: -0.35, nod: 0.02, roll: -0.3, fore: -0.16, gaze: [-6, 1.2, 0.6], you: 0, hands: [[0.95, 0.5, -0.3], [1.02, 0.42, 0.42]], splay: 1, brow: 0.7, arch: 0.6, wide: 0.5 })
}
