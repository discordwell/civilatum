import type { Place } from '../../../types'
import { BETWEEN } from '../../flora/between'
import { cliff } from './cliff'
import { between as fenced, fence } from './fences'
import { finches } from './finches'
import { forest } from './forest'
import { gate, spring, stile } from './made'
import { mark, on } from './on'
import { puddle, PUDDLES } from './puddle'
import { freeIn, lay, lying } from './lying'
import { greatStones, stones } from './stones'
import { gully, gutter, LAID, underfoot } from './underfoot'
import { GAP_AT, holeAt, wall } from './wall'
import { weasel } from './weasel'
import { wild } from './wild'

// The way: the round and all that lies between the places. What one goes to stands in the others; three quarters of the time one is here.

/** Joints of the wall that somebody has made his doors: how far along it, and how high. They look out over the fallen spruce. */
const DOORS = [[GAP_AT - 30, 3.55], [GAP_AT - 24, 8.85], [GAP_AT - 38, 6.35], [GAP_AT - 45, 11.1]] as const

export const between: Place = {
  id: 'alp', file: 'alp', x: 0, z: 0, rx: 0, rz: 0, flora: BETWEEN, pools: PUDDLES,
  *build(site) {
    underfoot(site)
    yield
    gully(site)
    yield
    // Between the yard and the garden. To both sides of it the fence goes on as far as somebody has kept it up.
    const door = mark(80, 121), beside = (right: number, along = 0): readonly [number, number] => { const { at } = on(site, door + along, right); return [at[0], at[2]] }
    gate(site, door)
    yield
    yield* fenced(site, [beside(-7.6), beside(-36, 5)], 4)
    yield* fenced(site, [beside(7.4), beside(36, -3), beside(62, -11)], 5, { falls: 4 })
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
    lay(site, yield* lying(freeIn(site, (x, z) => site.road(x, z) < 0.5 && LAID.some(([from, to]) => { const s = mark(x, z); return s > from && s < to })), site.road, greatStones(site)))
    yield
    finches(site, 'alp.finches', wild(site).seats)
    yield
    yield* wall(site, DOORS)
    weasel(site, 'alp.weasel', DOORS.map(([along, up]) => holeAt(site, along, up)))
    yield* forest(site)
    yield* cliff(site)
  },
}
