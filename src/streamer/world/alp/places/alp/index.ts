import type { Place } from '../../../types'
import { BETWEEN } from '../../flora/between'
import { ROUND } from '../../ways'
import { fence } from './fences'
import { gate, spring, stile } from './made'
import { mark, on } from './on'
import { puddle, PUDDLES } from './puddle'
import { grit, stones } from './stones'
import { gutter, stick, underfoot } from './underfoot'
import { GAP_AT, wall } from './wall'
import { wild } from './wild'

// The way: the round and all that lies between the places. What one goes to stands in the others; three quarters of the time one is here.

export const between: Place = {
  id: 'alp', file: 'alp', x: 0, z: 0, rx: 0, rz: 0, flora: BETWEEN, pools: PUDDLES,
  *build(site) {
    underfoot(site)
    yield
    gate(site, mark(80, 121))
    yield
    puddle(site)
    spring(site, 508)
    gutter(site, 521, 2.6, 7)
    yield
    // Along the brook, where it goes down beside the path; round the outside of the great bend; and along the abyss in the south-west, with a stile.
    yield* fence(site, 418, 58, 9.4, 1, { falls: 4 })
    yield* fence(site, 1396, 84, 9.8, 2, { falls: 7 })
    stile(site, on(site, 1484), 9.8)
    stones(site)
    yield
    grit(site, ROUND.long)
    yield
    wild(site)
    yield
    yield* wall(site, [[GAP_AT + 34, 4.6], [GAP_AT + 43, 9.4], [GAP_AT + 27, 9.2]])
  },
}
