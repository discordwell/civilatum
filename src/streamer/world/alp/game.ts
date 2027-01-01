import type { Site } from '../types'
import { mown, type Sown } from './flora/sown'
import { STANDS } from './folk/settle'
import { BESIDE, homeLantern, lanterns } from './lanterns'
import { welcomes } from './homes'
import { needle } from './standins/needle'
import { posts, WHERE } from './standins/posts'

// All that the game of the alp (games/alp/) sets down itself, in no place's name: the lanterns of the way home, what stays where somebody lives, and stand-ins for whatever its places have not made yet. It comes last of all, so that it sees what is there.

export function gameOf(site: Site): void {
  lanterns(site)
  // Beside the way: in the middle of it whoever came out of the yard ran into it.
  homeLantern(site, 22, 82)
  welcomes(site)
  // Stand-ins: each of them makes room by itself as soon as the real thing hangs, stands or lives there.
  posts(site)
  needle(site)
}
/** Round all that is no higher than he is the grass is low. */
export const SOWN: readonly Sown[] = [...[...Object.values(WHERE), ...BESIDE].map(([x, z]) => mown(x, z, 8)), ...STANDS.map(([x, z]) => mown(x, z, 11))]
