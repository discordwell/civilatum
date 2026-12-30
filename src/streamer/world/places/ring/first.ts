import { lazy as later } from 'react'
import { played } from '../../isle/machine'
import { sky } from '../../isle/sky'
import type { Place } from '../../types'
import { car } from './car'
import { gates } from './gates'
import { small } from './small'
import { song } from './song'

/** The ring road, and what stands beside it where he begins. The toys further on come with index.ts. */
export const ringFirst: Place = {
  id: 'ring', file: 'Trash', x: 0, z: 0, rx: 0, rz: 0,
  // The machines stand in the places, but what is in them belongs to nobody's.
  Over: later(() => import('../../isle/Arcade')), covers: (s) => !!played(s)?.me.covers,
  *build(site) {
    site.actor(sky)
    gates(site)
    yield
    song(site)
    car(site)
    small(site)
  },
}
