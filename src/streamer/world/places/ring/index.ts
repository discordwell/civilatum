import { duckling } from '../../isle/duckling'
import { find } from '../../isle/finds'
import { lift } from '../../isle/lift'
import { machine } from '../../isle/machine'
import { beach, granny, GRANNY } from '../../isle/people'
import { sky } from '../../isle/sky'
import type { Place } from '../../types'
import { bell } from './bell'
import { cartons } from './cartons'
import { gates } from './gates'
import { pins } from './pins'
import { song } from './song'

/** All that lies between the places, and everything within 182 m of the middle but the Heap: the ring road and its toys. */
export const ring: Place = {
  id: 'ring', file: 'Trash', x: 0, z: 0, rx: 0, rz: 0,
  build(site) {
    site.actor(sky)
    gates(site)
    song(site)
    cartons(site)
    pins(site)
    bell(site)
    site.actor(lift({ id: 'grandma', at: [2.6, 163, -Math.PI / 2], to: 'coast.grandma', tall: 2.3, weight: 2, size: GRANNY, bubble: 3, draw: granny, want: beach }))
    duckling(site, 'a', 12, 163, -Math.PI / 2, { to: [60, 5, 150] })
    duckling(site, 'b', 16, 162, -Math.PI / 2, { to: [60, 5, 150] })
    machine(site, 'trailWest', 30, 150, 0)
    find(site, 'box', -10, 150)
    find(site, 'party', -16, 150)
  },
}
