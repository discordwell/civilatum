import { deep, lampLight } from '../../hats/works'
import { beacons } from '../../isle/beacons'
import { strewn } from '../../isle/bits/where'
import { cursor } from '../../isle/cursor'
import { scrollBar } from '../../isle/cursor/bar'
import { prize } from '../../isle/cursor/prize'
import { finale } from '../../isle/finale'
import { first } from '../../isle/first'
import { sails } from '../../isle/first/gran'
import { home } from '../../isle/home'
import { shows } from '../../isle/home/opera'
import { lift } from '../../isle/lift'
import { meets } from '../../isle/meets'
import { beach, granny, GRANNY } from '../../isle/people'
import { gifts } from '../../isle/pocket'
import { stops } from '../../isle/stops'
import { story } from '../../isle/story'
import type { Place } from '../../types'
import { CHAIR } from '../coast/plan'
import { bell } from './bell'
import { bonsai } from './bonsai'
import { cakes } from './cake'
import { cartons } from './cartons'
import { country } from './country'
import { ducks } from './ducks'
import { dummies } from './dummy'
import { ringFirst } from './first'
import { garden } from './garden'
import { lazy } from './ox'
import { meadow } from './meadow'
import { pins } from './pins'
import { rainbow } from './rainbow'
import { speed } from './speed'
import { sprinkler } from './sprinkler'
import { wash } from './wash'

/** All that lies between the places, and everything within 182 m of the middle but the Heap: the ring road and its toys. */
export const ring: Place = {
  ...ringFirst,
  // What stands far from where he begins, and whoever does something all over the island: on Big Cheese's own page nobody waits for them (places/first.ts).
  *more(site) {
    lazy(site)
    speed(site)
    wash(site)
    cartons(site)
    yield
    pins(site)
    cakes(site)
    dummies(site)
    bell(site)
    yield
    site.actor(meets)
    site.actor(story)
    site.actor(lampLight)
    site.actor(deep)
    site.actor(first)
    site.actor(cursor)
    site.actor(finale)
    home(site)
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
    yield
    strewn(site)
    ducks(site)
    scrollBar(site)
    beacons(site)
    site.actor(stops)
    prize(site)
    site.actor(lift({ id: 'grandma', at: [2.6, 163, -Math.PI / 2], to: 'coast.grandma', stays: [CHAIR.x, CHAIR.z, CHAIR.yaw], tall: 2.3, weight: 2, size: GRANNY, bubble: 3, draw: granny, want: beach, lives: shows, step: sails }))
  },
}
