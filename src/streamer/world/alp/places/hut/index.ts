import type { Place, State, V3 } from '../../../types'
import { bell } from '../../bells'
import { BALCONY, COTE, DECK, HOIST, LANES, TRUNK, WEDGE } from './plan'
import { balcony } from './balcony'
import { barrel, staves } from './barrel'
import { details } from './details'
import { hoist } from './hoist'
import { lenses } from './lenses'
import { pile } from './pile'
import { roof } from './roof'
import { gutter, run } from './run'
import { walls } from './walls'
import { ways } from './ways'
import { flora, ground, into, up, wedge } from './wedge'

// The hut: a mountain one lives in. plan.ts says how large everything is, timber.ts what it is made of; each of the others is a part of it.

const N = Math.PI / 2, S = -Math.PI / 2, W = Math.PI
export const hut: Place = {
  id: 'hut', file: 'hut', x: 0, z: -45, rx: 84, rz: 105,
  land: ground.land, paint: ground.paint, roads: [up, into], flora,
  *build(site) {
    site.spot('gate', -1, -146, S)
    site.spot('view', 0, WEDGE.head - 8, S)
    site.spot('head', 0, WEDGE.head - 16, S)
    site.spot('ridge', 0, -50, S, 90)
    site.spot('bell', 0, 16, S, TRUNK.y)
    site.spot('pile', -68, 47.7, 0)
    site.spot('east', 66, 6, W)
    site.spot('nest', -43.9, 1, N, LANES.nest)
    site.spot('balcony', -34, 52.6, 0, BALCONY.y)
    site.spot('rail', 0, BALCONY.front, Math.PI, BALCONY.rail)
    site.spot('run', 1, DECK.south - 4.8, 0, DECK.y)
    site.spot('hoist', HOIST.x, HOIST.z + 12, N)
    site.spot('barrel', 45, 82, 0.3)
    yield* wedge(site)
    yield* roof(site)
    yield* walls(site)
    yield* details(site)
    yield* pile(site)
    yield* balcony(site)
    run(site)
    yield* gutter(site)
    barrel(site)
    yield* staves(site)
    yield* hoist(site)
    yield
    lenses(site)
    ways(site)
    bell(site, { id: 'hut', at: [0, COTE.high - 1.3, COTE.z], note: 11, size: 3, by: below })
  },
}
/** Where one rings it from: the trunk under it, and the shingles on both sides of that (he had rolled by down there, and it had hung over him and said nothing). Who only stands there does not ring it, but does as soon as he rolls on. */
function below({ ride: { at, v } }: State): V3 {
  if (Math.abs(at[2] - COTE.z) > 5) return [0, TRUNK.y, COTE.z]
  const within = (n: number, low: number, high: number): number => Math.min(high, Math.max(low, n))
  return [within(at[0], -1.4, 1.4), Math.abs(v) > 1 ? within(at[1], TRUNK.y - 3, TRUNK.y) : TRUNK.y + 4, COTE.z]
}
