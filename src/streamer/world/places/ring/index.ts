import { deep, lampLight } from '../../hats/works'
import { beacons } from '../../isle/beacons'
import { strewn } from '../../isle/bits/where'
import { cursor } from '../../isle/cursor'
import { scrollBar } from '../../isle/cursor/bar'
import { prize } from '../../isle/cursor/prize'
import { finale } from '../../isle/finale'
import { first } from '../../isle/first'
import { sails, warms } from '../../isle/first/gran'
import { home } from '../../isle/home'
import { shows } from '../../isle/home/opera'
import { lift } from '../../isle/lift'
import { meets } from '../../isle/meets'
import { beach, granny, GRANNY } from '../../isle/people'
import { gifts } from '../../isle/pocket'
import { stops } from '../../isle/stops'
import { welcome } from '../../isle/welcome'
import { story } from '../../isle/story'
import { mouths } from '../../isle/mouth'
import { waterAt } from '../../ride/water'
import type { Place, Site, State, World } from '../../types'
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
import { traps } from './traps'
import { wash } from './wash'

/** Where the till's belt begins: beside the road, and whoever looks at it from there is brought to it. */
function ends(site: Site): void {
  mouths(site, 'ring.belt.mouths', [{ at: [-102.2, 6.2, 171.4], yaw: -0.95, deep: 24, run: 5, most: 7 }])
}
/** Down at the sea, wherever that is. "For the third time I bring grandma to a beach with sand, sea and sun, and for the third time she stays sitting. What does she want?!" (2026-12-31) */
const atTheSea = (s: State, w: World): boolean => s.ride.at[1] < 4.4 && [[14, 0], [-14, 0], [0, 14], [0, -14]].some(([x, z]) => {
  const p = [s.ride.at[0] + x!, s.ride.at[2] + z!] as const, water = waterAt(w, ...p)
  return water !== null && water < 0.5 && (w.solid.under(p[0], s.ride.at[1] + 3, p[1])?.y ?? -9) < water - 0.4
})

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
    ends(site)
    traps(site)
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
    site.actor(welcome)
    prize(site)
    // From the foot of her hill she goes up by herself: with W alone he slides off it into the sea, twenty metres from her chair (2026-12-31).
    site.actor(lift({ id: 'grandma', at: [2.6, 163, -Math.PI / 2], to: 'coast.grandma', near: 18, stays: [CHAIR.x, CHAIR.z, CHAIR.yaw], tall: 2.3, weight: 2, size: GRANNY, bubble: 3, draw: granny, want: beach, lives: (me, s) => (warms(me, s), shows(me, s)), step: sails, almost: atTheSea }))
  },
}
