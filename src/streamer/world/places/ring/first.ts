import { lazy as later } from 'react'
import { CHAIR } from '../coast/plan'
import { lift } from '../../isle/lift'
import { shows } from '../../isle/home/opera'
import { beach, granny, GRANNY } from '../../isle/people'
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
    site.actor(lift({ id: 'grandma', at: [2.6, 163, -Math.PI / 2], to: 'coast.grandma', stays: [CHAIR.x, CHAIR.z, CHAIR.yaw], tall: 2.3, weight: 2, size: GRANNY, bubble: 3, draw: granny, want: beach, lives: shows }))
  },
}
