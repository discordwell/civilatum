import type { Site } from '../types'
import { homeLantern, lanterns } from './lanterns'
import { welcomes } from './homes'
import { cellar, dug } from './standins/cellar'
import { guests } from './standins/guests'
import { needle } from './standins/needle'
import { posts } from './standins/posts'

// All that the game of the alp (games/alp/) sets down itself, in no place's name: the lanterns of the way home, what stays where somebody lives, and stand-ins for whatever its places have not made yet. It comes last of all, so that it sees what is there.

export { dug }
export function gameOf(site: Site): void {
  lanterns(site)
  homeLantern(site, 6, 88)
  welcomes(site)
  // Stand-ins: each of them makes room by itself as soon as the real thing hangs, stands or lives there.
  posts(site)
  needle(site)
  cellar(site)
  guests(site)
}
