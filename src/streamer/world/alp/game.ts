import type { Site } from '../types'
import { mown, type Sown } from './flora/sown'
import { BESIDE, homeLantern, lanterns } from './lanterns'
import { welcomes } from './homes'
import { HIS } from './places/yard/cheeses'
import { DOOR, FLOOR, ROOM } from './places/yard/stone'
import { guests, LIVE } from './standins/guests'
import { needle } from './standins/needle'
import { posts, WHERE } from './standins/posts'

// All that the game of the alp (games/alp/) sets down itself, in no place's name: where the first minute is played, the lanterns of the way home, what stays where somebody lives, and stand-ins for whatever its places have not made yet. It comes last of all, so that it sees what is there.

const S = -Math.PI / 2, MID = (DOOR.from + DOOR.to) / 2
export function gameOf(site: Site): void {
  // The first minute (games/alp/wake.ts): on his shelf, then in the aisle, then out of the door.
  site.spot('bed', HIS.x, HIS.z, 0, HIS.y)
  site.spot('aisle', 8, ROOM.z0 + 10, S, FLOOR)
  site.spot('door', MID, DOOR.out + 2, S, FLOOR)
  // Whoever only holds W comes out through the door, and onto the board that leads to the first bell.
  site.way({ id: 'out', pull: 6, points: ([[8, ROOM.z0 + 6], [8, -14], [10, 12], [MID, 40], [12.6, 47], [9.6, 52.6], [6.4, 56.6], [3.4, 59.6]] as const).map(([x, z]) => [x, FLOOR, z] as const) })
  lanterns(site)
  homeLantern(site, 6, 90)
  welcomes(site)
  // Stand-ins: each of them makes room by itself as soon as the real thing hangs, stands or lives there.
  posts(site)
  needle(site)
  guests(site)
}
/** Round all that is low the grass is. */
export const SOWN: readonly Sown[] = [...Object.values(WHERE), ...LIVE, ...BESIDE].map(([x, z]) => mown(x, z, 8))
