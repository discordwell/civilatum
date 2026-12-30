import { CHAIR } from '../coast/hill'
import { lift } from '../../isle/lift'
import { beach, granny, GRANNY } from '../../isle/people'
import { played } from '../../isle/machine'
import { lampLight } from '../../hats/works'
import { gifts } from '../../isle/pocket'
import { home } from '../../isle/home'
import { shows } from '../../isle/home/opera'
import { strewn } from '../../isle/bits/where'
import { meets } from '../../isle/meets'
import { sky } from '../../isle/sky'
import { story } from '../../isle/story'
import { cursor } from '../../isle/cursor'
import { first } from '../../isle/first'
import { sails } from '../../isle/first/gran'
import { scrollBar } from '../../isle/cursor/bar'
import { prize } from '../../isle/cursor/prize'
import { finale } from '../../isle/finale'
import { soon } from '../../soon'
import type { Place } from '../../types'
import { bell } from './bell'
import { bonsai } from './bonsai'
import { cakes } from './cake'
import { car } from './car'
import { cartons } from './cartons'
import { country } from './country'
import { dummies } from './dummy'
import { garden } from './garden'
import { gates } from './gates'
import { lazy } from './ox'
import { meadow } from './meadow'
import { pins } from './pins'
import { ducks } from './ducks'
import { rainbow } from './rainbow'
import { small } from './small'
import { song } from './song'
import { speed } from './speed'
import { sprinkler } from './sprinkler'
import { wash } from './wash'

/** All that lies between the places, and everything within 182 m of the middle but the Heap: the ring road and its toys. */
export const ring: Place = {
  id: 'ring', file: 'Trash', x: 0, z: 0, rx: 0, rz: 0,
  // The machines stand in the places, but what is in them belongs to nobody's.
  Over: soon(() => import('../../isle/Arcade')), covers: (s) => !!played(s)?.me.covers,
  *build(site) {
    site.actor(sky)
    site.actor(meets)
    site.actor(story)
    site.actor(lampLight)
    site.actor(first)
    site.actor(cursor)
    site.actor(finale)
    gates(site)
    yield
    song(site)
    wash(site)
    cartons(site)
    pins(site)
    bell(site)
    yield
    lazy(site)
    speed(site)
    cakes(site)
    home(site)
    dummies(site)
    car(site)
    small(site)
    yield
    yield* meadow(site)
    rainbow(site)
    yield
    sprinkler(site)
    yield
    yield* country(site)
    garden(site)
    yield
    bonsai(site)
    yield
    gifts(site)
    strewn(site)
    ducks(site)
    scrollBar(site)
    prize(site)
    site.actor(lift({ id: 'grandma', at: [2.6, 163, -Math.PI / 2], to: 'coast.grandma', stays: [CHAIR.x, CHAIR.z, CHAIR.yaw], tall: 2.3, weight: 2, size: GRANNY, bubble: 3, draw: granny, want: beach, lives: shows, step: sails }))
  },
}
