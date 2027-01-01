import type { Site } from '../types'
import type { Sown } from './flora/sown'
import { STANDS } from './folk/settle'
import { BESIDE, homeLantern, lanterns } from './lanterns'
import { gathers } from './gathers'
import { welcomes } from './homes'
import { SNAIL_HOME } from './places/garden/small'

// All that the game of the alp (games/alp/) sets down itself, in no place's name: the lanterns of the way home, what stays where somebody lives, and who comes to the yard in the evening. It comes last of all, so that it sees what is there.

/** The lantern round which they all sit in the evening. */
const HOME = [22, 82] as const
export function gameOf(site: Site): void {
  lanterns(site)
  homeLantern(site, ...HOME)
  welcomes(site)
  gathers(site)
}
/** Short turf, and right round him hardly a flower in it: somebody is looked at there from near, and from low down a daisy is as large as he is. */
const low = (x: number, z: number, size: Sown['size'], clear = size): readonly Sown[] => [{ at: [x, z], size, last: true, soft: 3, grass: 0.5, thick: 0.9 }, { at: [x, z], size: clear, last: true, soft: 2, flowers: 0.1 }]
/** Round all that is no higher than he is: beside each lantern, where somebody waits and where he lives; and in the yard, from the lantern to where one looks from. */
export const SOWN: readonly Sown[] = [...BESIDE.flatMap(([x, z]) => low(x, z, 7, 4)), ...[...STANDS, SNAIL_HOME].flatMap(([x, z]) => low(x, z, 11, 5)), ...low(HOME[0], HOME[1] + 5, [11, 11])]
