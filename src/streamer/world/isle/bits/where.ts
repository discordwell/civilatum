import { along } from '../../places/ring/road'
import { mown } from '../../places/runner/clear'
import type { Site } from '../../types'
import { bit, bits, heap, type Lying } from './index'
import type { BitName } from './kinds'
import { headphones, mug, spectacles } from './stands'

// Where they lie: in little heaps with a story, on the free ground where newcomers wander about and nothing had answered them (isle/quiet.check.ts paints the map). The plate has its own,
// places/plate/desk.ts.

type Heap = readonly Lying[]
/** Somebody has had a break. */
const BREAK: Heap = [['crushedCan', 0, 0], ['ringPull', 1.5, 0.7], ['cracker', -0.9, 1.6], ['cheeseCrumb', -1.7, 0.5], ['cheeseCrumb', 0.4, 2.2]]
/** Somebody has lost a bet. */
const BET: Heap = [['die', 0, 0], ['die', 0.9, 0.5], ['coin', -0.8, 0.9], ['coin', -1.2, 0.2], ['coin', 1.6, -0.8], ['noteWhy', 2.6, 1.6]]
/** Somebody has wanted to mend something. */
const MENDING: Heap = [['battery', 0, 0], ['screw', 1.1, 0.5], ['screw', 0.7, 1.4], ['nut', 1.7, 1.2], ['bentClip', -0.9, 0.9], ['noteFix', -2, -0.6]]
/** Homework. */
const HOMEWORK: Heap = [['pencil', 0, 0, 1.4], ['rubber', 1.4, 1.2], ['noteEggs', -1.8, 1.4], ['paperClip', 0.9, -1.2], ['paperClip', -1, -1]]
/** The line has come down. */
const WASHING: Heap = [['clothesPeg', 0, 0], ['clothesPeg', 2.1, 0.9], ['clothesPeg', -1.6, 1.7], ['buttonRed', 0.8, 1.9], ['buttonBlue', -1, -0.9]]
/** Somebody was in the dark here. */
const LIGHTS: Heap = [['match', 0, 0], ['match', 1.2, 0.8], ['burntMatch', -0.7, 0.9], ['burntMatch', 0.4, -1.1]]
/** Breakfast. */
const BREAKFAST: Heap = [['cerealRing', 0, 0], ['cerealRing', 0.7, 0.5], ['cerealRing', -0.6, 0.8], ['cerealRing', 0.3, -0.9], ['cerealRing', 1.5, -0.4], ['cracker', -1.6, -0.6]]
/** And this has fallen off somebody's desk. */
const DRAWER: Heap = [['elasticBand', 0, 0], ['memoryStick', 1.7, 0.8], ['stickCap', 1.5, 1.6], ['crayon', -1.4, 0.9, 0.3], ['crayonEnd', -1.8, 1.2, 1.9], ['drawingPin', 0.7, -1], ['penLid', -0.9, -1.2], ['noteFix', 2.3, -0.9]]
const KEYBOARD: Heap = [['keyZ', 0, 0], ['keyEsc', -1.6, -1], ['keyW', 1.3, 0.8]]
const CAN: Heap = [['can', 0, 0], ['ringPull', 1.4, 0.4], ['noteClaude', -1.9, 1.1]]

/** Turned and shifted a little, so that no two of a kind look alike; and nothing lies on the road that is only there to be ridden, or under its tyres. */
const laid = (site: Site, x: number, z: number, all: Heap): void => {
  const a = (x * 0.7 + z * 1.3) % 6.283, [c, n] = [Math.cos(a), Math.sin(a)]
  heap(site, x, z, all.map(([name, u, v, yaw]): Lying => [name, u * c - v * n, u * n + v * c, yaw]).filter(([, u, v]) => !mown(x + u, z + v, 8)))
}
/** The two meadows between the plate and the mountain, the shore behind the plate, and the fields on either side of it. Where the morning sun comes to: in the shade of a tree nobody sees them. */
const MEADOWS: readonly (readonly [x: number, z: number, what: Heap])[] = [
  [-26, 148, BET], [-46, 132, HOMEWORK], [-67, 143, BREAKFAST], [-33, 116, CAN], [-80, 118, DRAWER], [-57, 114, LIGHTS],
  [23, 146, MENDING], [48, 138, WASHING], [37, 124, DRAWER], [66, 124, BET], [84, 134, CAN], [57, 153, KEYBOARD], [96, 118, HOMEWORK], [87, 115, BREAK],
  [-62, 284, BREAK], [-34, 285, CAN], [-8, 284, BET], [20, 285, WASHING], [46, 284, LIGHTS],
  [-88, 196, WASHING], [-104, 214, MENDING], [-92, 238, HOMEWORK], [-112, 180, BREAKFAST], [-78, 262, DRAWER],
  [82, 196, BREAK], [96, 212, CAN], [84, 232, HOMEWORK], [104, 190, LIGHTS], [92, 252, BET], [76, 182, DRAWER],
]
/** Beside the ring road, `s` metres along it and so far to the right of its middle. */
const ROADSIDE: readonly (readonly [s: number, right: number, what: Heap])[] = [
  [126, 6.4, BREAK], [139, -6.6, BET], [161, 6.6, CAN], [174, -6.4, WASHING],
  [14, -6.4, BREAKFAST], [27, 6.6, HOMEWORK], [52, -6.8, BREAK], [71, 7, MENDING], [88, -6.6, LIGHTS],
  [-16, 6.4, BET], [-34, -6.6, DRAWER], [-55, 6.8, CAN], [-78, -6.4, WASHING], [-102, 6.6, KEYBOARD], [-131, -6.6, BREAK], [-160, 6.4, HOMEWORK],
]
/** And on it, one after the other, where he only has to go straight on: a row of clips is a scale. On an upright phone the page begins before the first one. */
const ROWS: readonly (readonly [s: number, right: number, name: BitName, n: number, apart: number])[] = [[-19, 0, 'paperClip', 6, 1.9], [112, 0.4, 'coin', 5, 2], [-118, -1.2, 'coin', 5, 2.1], [-68, 1.3, 'elasticBand', 1, 0], [-145, 1, 'clothesPeg', 3, 2.8]]

/** Out of the plate's gate and straight on to the mountain: six clips on the road, up the scale; and beside it what one sees from the gate. */
const OUT: readonly (readonly [x: number, z: number])[] = [[-0.5, 163.8], [-1.1, 161.6], [-1.8, 159.4], [-2.5, 157.2], [-3.3, 155], [-4.1, 152.8]]

export function strewn(site: Site): void {
  site.actor(bits)
  for (const [x, z, what] of MEADOWS) laid(site, x, z, what)
  for (const [s, right, what] of ROADSIDE) {
    const p = along(s, right)
    laid(site, p.x, p.z, what)
  }
  for (const [s, right, name, n, apart] of ROWS) for (let i = 0; i < n; i++) {
    const p = along(s + i * apart, right)
    bit(site, name, p.x, p.z, { yaw: p.yaw + 1.4 })
  }
  for (const [x, z] of OUT) bit(site, 'paperClip', x, z, { yaw: 0.3 })
  laid(site, 4.6, 158, BREAKFAST)
  laid(site, -10.5, 157, CAN)
  spectacles(site, 40, 146, 0.2)
  spectacles(site, -52, 151, -0.3)
  headphones(site, -96, 126, 0.7)
  headphones(site, 72, 112, 2.2)
  mug(site, 74, 146, 0.9)
  mug(site, -41, 147, 0.5)
}
