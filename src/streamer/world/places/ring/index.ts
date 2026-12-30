import { lampLight } from '../../hats/works'
import { cursor } from '../../isle/cursor'
import { scrollBar } from '../../isle/cursor/bar'
import { prize } from '../../isle/cursor/prize'
import { finale } from '../../isle/finale'
import { gifts } from '../../isle/pocket'
import { story } from '../../isle/story'
import type { Place } from '../../types'
import { ringFirst } from './first'

/** All that lies between the places, and everything within 182 m of the middle but the Heap. */
export const ring: Place = {
  ...ringFirst,
  // Whoever does something all over the island: on Big Cheese's own page nobody waits for them (places/first.ts).
  more(site) {
    site.actor(story)
    site.actor(lampLight)
    site.actor(cursor)
    site.actor(finale)
    gifts(site)
    scrollBar(site)
    prize(site)
  },
}
