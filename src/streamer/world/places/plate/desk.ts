import { bit, heap, type Lying } from '../../isle/bits'
import { deadMouse, headphones, mug, spectacles } from '../../isle/bits/stands'
import { rests, smalls } from '../../things/small'
import type { Site } from '../../types'
import { TOP } from './ground'

// What a tired person has left on the plate at night: a break beside the road, a game that somebody has lost, notes. Each finds the studs near there that hold it by itself.

type At = readonly [x: number, z: number, all: readonly Lying[]]
const HEAPS: readonly At[] = [
  // The four keys everybody needs, as they sit on a keyboard, right in his way: whoever holds W rolls over it.
  [0.5, 255.5, [['keyW', 0, 0, 0.1], ['keyA', -1, 1, -0.12], ['keyS', 0, 1, 0.06], ['keyD', 1, 1, 0.2]]],
  [-6.5, 262.5, [['crushedCan', 0, 0, 0.5], ['ringPull', 2, 0, 0.4], ['cracker', -2, 1, 1.2], ['cheeseCrumb', 1, 2], ['cheeseCrumb', -1, 2]]],
  [-5.5, 252.5, [['die', 0, 0, 0.4], ['die', 1, -1, 1.1], ['coin', -1, 0], ['coin', -1, 1], ['coin', 1, 1], ['noteWhy', -3, -1, 0.5]]],
  [6.5, 241.5, [['pencil', 0, 0, 1.9], ['paperClip', 2, 1, 0.4], ['rubber', -1, 2, 0.8]]],
  [-7.5, 236.5, [['match', 0, 0, 0.7], ['match', 1, 1, 2.1], ['burntMatch', -1, 1, 1.4]]],
  [7.5, 232.5, [['screw', 0, 0, 0.3], ['nut', 1, 1], ['screw', 2, 0, 1.9], ['bentClip', -1, 1, 0.9]]],
  [36.5, 265.5, [['battery', 0, 0], ['screw', 2, 1, 0.4], ['noteFix', -2, 1, 0.3], ['nut', 1, -1]]],
  [40.5, 256.5, [['clothesPeg', 0, 0, 0.4], ['clothesPeg', 2, 1, 1.5], ['buttonRed', -1, 1], ['buttonBlue', 1, -1]]],
  [36.5, 231.5, [['can', 0, 0], ['ringPull', 2, 0], ['noteClaude', -2, 2, 0.7]]],
  [47.5, 214.5, [['pencilStub', 0, 0, 0.9], ['noteEggs', 2, 1, 0.2], ['crayon', -1, 2, 1.7], ['crayonEnd', 0, 2, 0.4]]],
  [31.5, 204.5, [['die', 0, 0], ['coin', 1, 1], ['coin', 2, -1], ['cerealRing', -1, 1], ['cerealRing', -2, 0]]],
  [58.5, 262.5, [['keyEsc', 0, 0, 0.2], ['keyZ', -1, 1, 0.5], ['memoryStick', 1, 2, 1.2], ['stickCap', 2, 1, 0.5]]],
  [-21.5, 268.5, [['elasticBand', 0, 0, 0.3], ['drawingPin', 2, 1], ['penLid', -1, 2, 1.1]]],
  [-58.5, 268.5, [['clothesPeg', 0, 0, 0.8], ['buttonBlue', 1, 1], ['coin', -1, 1]]],
  [-58.5, 226.5, [['battery', 0, 0], ['screw', 1, 1, 0.9], ['noteFix', 2, -1, 0.4]]],
  [-24.5, 194.5, [['cerealRing', 0, 0], ['cerealRing', 1, 1], ['cerealRing', -1, 0], ['cracker', 2, 0, 0.5]]],
  [24.5, 194.5, [['pencil', 0, 0, 0.3], ['paperClip', 1, 2, 1.1], ['noteWhy', -2, 1, 0.9]]],
]
/** Those nobody can knock about: too light, too flat, or only to be looked at. */
const STILL: readonly (readonly [name: string, x: number, z: number, yaw: number])[] = [
  ['shaving', 8.5, 243.5, 0.6], ['shaving', 9.5, 240.5, 2], ['crumbsOnStuds', -4.5, 264.5, 0], ['crumbsOnStuds', 12.5, 261.5, 0], ['coinTails', 7.5, 258.5, 0], ['priceTag', 13.5, 254.5, 0.7], ['crumbsOnStuds', -26.5, 196.5, 0],
]
/** In his way, where he goes straight on: they answer before he has learned anything. */
const LANE: readonly (readonly ['paperClip' | 'coin', number, number])[] = [['paperClip', 0.5, 196.5], ['paperClip', -0.5, 194.5], ['paperClip', 0.5, 192.5]]

export function desk(site: Site): void {
  for (const [x, z, all] of HEAPS) heap(site, x, z, all, TOP)
  for (const [name, x, z] of LANE) bit(site, name, x, z, { plate: TOP, yaw: 0.2 })
  for (const [name, x, z, yaw] of STILL) site.put(smalls[name]!, ...rests(site, smalls[name]!, x, z, yaw, TOP))
  // What is written on it looks to where he comes from.
  mug(site, 14.5, 257.5, -0.8, TOP)
  spectacles(site, 9.5, 235.5, 0.5, TOP)
  headphones(site, -15.5, 266.5, 0.8, TOP)
  // Outside the gate, beside the road: one sees it through the gate, and goes past it on the way out. Not on the studs, where its cable would hang in the air.
  deadMouse(site, 3.6, 186.5, 0.25)
}
