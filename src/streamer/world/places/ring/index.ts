import { CHAIR } from '../coast/hill'
import { lift } from '../../isle/lift'
import { beach, granny, GRANNY } from '../../isle/people'
import { sky } from '../../isle/sky'
import type { Place } from '../../types'
import { bell } from './bell'
import { cakes } from './cake'
import { car } from './car'
import { cartons } from './cartons'
import { dummies } from './dummy'
import { gates } from './gates'
import { lazy } from './ox'
import { pins } from './pins'
import { ducks } from './ducks'
import { small } from './small'
import { song } from './song'
import { wash } from './wash'

/** All that lies between the places, and everything within 182 m of the middle but the Heap: the ring road and its toys. */
export const ring: Place = {
  id: 'ring', file: 'Trash', x: 0, z: 0, rx: 0, rz: 0,
  *build(site) {
    site.actor(sky)
    gates(site)
    yield
    song(site)
    wash(site)
    cartons(site)
    pins(site)
    bell(site)
    yield
    lazy(site)
    cakes(site)
    dummies(site)
    car(site)
    small(site)
    ducks(site)
    site.actor(lift({ id: 'grandma', at: [2.6, 163, -Math.PI / 2], to: 'coast.grandma', stays: [CHAIR.x, CHAIR.z, CHAIR.yaw], tall: 2.3, weight: 2, size: GRANNY, bubble: 3, draw: granny, want: beach }))
  },
}
