import { bit, heap, type Lying } from '../../isle/bits'
import type { Site } from '../../types'
import { F } from './plan'

// What people have left lying about on the lot, each heap for a reason: a mouse is eight centimetres high, and all of it is as large as it is.

type Heap = readonly Lying[]
const HEAPS: readonly (readonly [x: number, z: number, what: Heap])[] = [
  // Somebody has painted NO BOUNCING, and has gone home.
  [156.6, -123.4, [['crayon', 0, 0, 0.5], ['rubber', 1.3, 0.9, 1.2], ['penLid', -0.9, 1.2]]],
  // Somebody has had nothing but coins for the machine.
  [163.4, -109.6, [['coin', 0, 0], ['coin', 0.7, 0.6], ['coin', -0.6, 0.9], ['buttonRed', 1.5, -0.4]]],
  // The jury has a bet on when it comes down.
  [203.4, -159.8, [['die', 0, 0], ['die', 1, 0.6], ['coin', -0.9, 0.5], ['coin', -1.3, -0.4], ['cracker', 1.9, -0.7], ['noteWhy', 3, 1.2]]],
  // They have looked for whatever has come off the car.
  [180.4, -160.4, [['nut', 0, 0], ['screw', 0.9, 0.6], ['screw', -0.8, 0.9], ['battery', 1.9, -0.4], ['noteFix', -2.1, -0.2]]],
  // The cannon wants a light each time.
  [220.6, -180.2, [['burntMatch', 0, 0], ['burntMatch', 0.9, 0.7, 1.9], ['burntMatch', -0.7, 1.2, 0.6], ['match', 1.7, -0.5, 2.4], ['burntMatch', 0.3, -1.1, 2.8]]],
  // Fallen off the planks up there: drinks, breakfast, and one of them.
  [205.6, -202.4, [['crushedCan', 0, 0], ['ringPull', 1.6, 0.5], ['cerealRing', -1.4, 0.8], ['cerealRing', -1.9, -0.3], ['clothesPeg', 2.9, 1.1, 0.7]]],
  [244.6, -186.6, [['can', 0, 0], ['ringPull', 1.3, 0.8], ['clothesPeg', -1.7, 1, 2.1], ['cheeseCrumb', 0.8, -1.4]]],
  [241.4, -129.8, [['cracker', 0, 0], ['cheeseCrumb', 1, 0.6], ['cheeseCrumb', -0.8, 0.9], ['elasticBand', 1.6, -1.1]]],
  // What the box has been turned up with, against its will.
  [190.6, -171.4, [['bentClip', 0, 0], ['bentClip', 0.8, 0.9, 2], ['paperClip', -0.8, 0.7, 1.1], ['noteClaude', 1.9, -0.9]]],
  [171.6, -197.4, [['pencil', 0, 0, 0.4], ['buttonBlue', 1.6, 1], ['memoryStick', -1.6, 1]]],
]
export function setLeft(site: Site): void {
  for (const [x, z, what] of HEAPS) heap(site, x, z, what, F)
  bit(site, 'clothesPeg', 229.6, -203.4, { yaw: 1.2, y: F })
}
