import type { Site } from '../types'
import { mown, type Sown } from './flora/sown'
import { BESIDE, homeLantern, lanterns } from './lanterns'
import { welcomes } from './homes'
import { needle } from './standins/needle'
import { posts, WHERE } from './standins/posts'

// All that the game of the alp (games/alp/) sets down itself, in no place's name: the lanterns of the way home, what stays where somebody lives, and stand-ins for whatever its places have not made yet. It comes last of all, so that it sees what is there.

export function gameOf(site: Site): void {
  lanterns(site)
  homeLantern(site, 6, 90)
  welcomes(site)
  // Stand-ins: each of them makes room by itself as soon as the real thing hangs, stands or lives there.
  posts(site)
  needle(site)
}
/** Round all that is low the grass is. */
export const SOWN: readonly Sown[] = [...Object.values(WHERE), ...BESIDE].map(([x, z]) => mown(x, z, 8))
