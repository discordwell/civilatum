import type { Place } from '../../../types'
import { bell } from '../../bells'
import { COTE, DECK, HOIST, WEDGE } from './plan'
import { barrel, staves } from './barrel'
import { hoist } from './hoist'
import { roof } from './roof'
import { gutter, run } from './run'
import { ground, up, wedge } from './wedge'

// The hut: a mountain one lives in. plan.ts says how large everything is, timber.ts what it is made of; each of the others is a part of it.

const N = Math.PI / 2, S = -Math.PI / 2
export const hut: Place = {
  id: 'hut', file: 'hut', x: 0, z: -45, rx: 84, rz: 105,
  land: ground.land, paint: ground.paint, roads: [up],
  *build(site) {
    site.spot('gate', -1, -146, S)
    site.spot('view', 0, -112, S)
    site.spot('head', 0, WEDGE.head - 4, S)
    site.spot('ridge', 0, -50, S, 90)
    site.spot('yard', 0, 62, N)
    site.spot('run', 1, DECK.south - 4.8, 0, DECK.y)
    site.spot('hoist', HOIST.x, HOIST.z + 12, N)
    site.spot('barrel', 45, 82, 0.3)
    yield* wedge(site)
    yield* roof(site)
    run(site)
    yield* gutter(site)
    barrel(site)
    yield* staves(site)
    yield* hoist(site)
    yield
    bell(site, { id: 'hut', at: [0, COTE.high - 1, COTE.z], note: 11, size: 3 })
  },
}
