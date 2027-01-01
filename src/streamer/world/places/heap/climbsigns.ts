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

// What the climb tells somebody new (roll/tells.ts), in the picture: how far he would jump, and which way he wants to lean himself. Where he lets go of Space is spacebar.ts.

/** It comes in over so many metres of his way. */
const FADES = 2.2
const lifted = ([x, y, z]: V3): V3 => [x, y + CLIMB, z]

/** How far the space bar has grown out of the road before him, 0 to 1. */
export const barOf = (c: Climb, { bar }: Tells): number => (bar ? clamp(1 - (bar.from - c.x - 2.2) / FADES) : 0)

/** How far he would come down now, and by what way: the space bar itself says where to let go. */
export function markOf(c: Climb, { spot, lands }: Tells): Now | null {
  if (!spot || !lands) return null
  const course = courseOf(c), wide = 0.5, [p, q] = [point(course, lands.x, 0, 0), point(course, lands.x, 0, 1)]
  // On top of something it is as high as he stands there, and level; else it lies on the way as it slopes.
  const top = Math.abs(lands.height - ground(course, lands.x, lands.z)) > 0.1
  const at = (x: number, y: number): V3 => lifted(point(course, x, y, lands.z))
  const way = [...lands.way.map(([x, y, side]) => lifted(point(course, x, y, side))), at(lands.x, (top ? lands.height : ground(course, lands.x, lands.z)) + 0.04)]
  const [a, b] = top ? [at(lands.x - wide, 0), at(lands.x + wide, 0)] : [at(lands.x - wide, floor(course, lands.x - wide)), at(lands.x + wide, floor(course, lands.x + wide))]
  const goes: Now['lands'] = { way, ahead: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], side: [(q[0] - p[0]) * 1.25, 0, (q[2] - p[2]) * 1.25], over: lands.over, full: c.charge }
  return { line: [], side: [0, 0, 0], best: 0.5, much: clamp(1 - (spot.from - c.x - 5.5) / FADES), hot: 1, tint: [1.9, 1.12, 0.12], lands: goes }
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
