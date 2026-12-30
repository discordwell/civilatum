import { lampLight } from '../../hats/works'
import { cursor } from '../../isle/cursor'
import { scrollBar } from '../../isle/cursor/bar'
import { prize } from '../../isle/cursor/prize'
import { finale } from '../../isle/finale'
import { home } from '../../isle/home'
import { gifts } from '../../isle/pocket'
import { story } from '../../isle/story'
import type { Place } from '../../types'
import { bell } from './bell'
import { cakes } from './cake'
import { cartons } from './cartons'
import { ducks } from './ducks'
import { dummies } from './dummy'
import { ringFirst } from './first'
import { lazy } from './ox'
import { pins } from './pins'
import { speed } from './speed'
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
    site.actor(story)
    site.actor(lampLight)
    site.actor(cursor)
    site.actor(finale)
    home(site)
    gifts(site)
    ducks(site)
    scrollBar(site)
    prize(site)
  },
}
