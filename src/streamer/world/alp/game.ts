import type { Site } from '../types'
import { mown, type Sown } from './flora/sown'
import { BESIDE, homeLantern, lanterns } from './lanterns'
import { welcomes } from './homes'
import { DOOR, FLOOR, ROOM } from './places/yard/stone'
import { needle } from './standins/needle'
import { posts, WHERE } from './standins/posts'

// All that the game of the alp (games/alp/) sets down itself, in no place's name: the way out of the cellar, the lanterns of the way home, what stays where somebody lives, and stand-ins for whatever its places have not made yet. It comes last of all, so that it sees what is there.

const MID = (DOOR.from + DOOR.to) / 2
export function gameOf(site: Site): void {
  // Whoever only holds W comes out through the door, under the bell that hangs in it, and down to where one sees everything.
  site.way({ id: 'out', pull: 6, points: ([[8, ROOM.z0 + 6], [8, -14], [10, 12], [MID, 34], [MID, 46], [MID, 58], [11, 74], [4, 88], [0, 96]] as const).map(([x, z]) => [x, FLOOR, z] as const) })
  lanterns(site)
  // Beside the way: in the middle of it whoever came out of the yard ran into it.
  homeLantern(site, 22, 82)
  welcomes(site)
  // Stand-ins: each of them makes room by itself as soon as the real thing hangs, stands or lives there.
  posts(site)
  needle(site)
}
/** Round all that is low the grass is. */
export const SOWN: readonly Sown[] = [...Object.values(WHERE), ...BESIDE].map(([x, z]) => mown(x, z, 8))
