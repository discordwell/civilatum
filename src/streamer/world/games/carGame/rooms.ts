import type { V3 } from '../../types'
import type { Flat } from './flats'
import { LANE, type Lane } from './lanes'
import type { Outline } from './paper'
import type { Plan } from './plan'

// The rooms: each lays out what stands in one lane, and the line of somebody who knows the way. At the end of each, 8 m before
// its end, waits a green thing.

export type RoomName = 'wall' | 'walls' | 'water' | 'town' | 'holes' | 'todo'
const GREEN_AT = 100

const green = (p: Plan, l: Lane, u = GREEN_AT, w = 0) => p.greens.push({ at: l.at(u, w), yaw: l.yaw + 0.3 })
const line = (l: Lane, points: readonly (readonly [u: number, w: number])[]): V3[] => points.map(([u, w]) => l.at(u, w))

/** A flat across the lane, looking at whoever comes. */
const across = (l: Lane, id: string, u: number, w: number, more: Partial<Flat> & Pick<Flat, 'wide' | 'high' | 'text' | 'foot'>): Flat =>
  ({ id: `${id}.${l.n}`, at: l.at(u, w), yaw: l.yaw + Math.PI, way: -1, ...more })

/** Forty bricks and a wall on each side of them: no way round. */
function bricks(p: Plan, l: Lane, u: number, heavy = false) {
  p.walls.push({ at: l.at(u, 0), yaw: l.yaw, lane: l.n, u, heavy })
  const wide = LANE.half - 8.2
  for (const side of [-1, 1])
    p.flats.push(across(l, `side.${u}.${side}`, u + 0.2, side * (8.2 + wide / 2), { wide: wide - 0.1, high: 6, text: 'WALL', foot: 'holds' }))
}

const TREE: Outline = [[-0.55, 0], [0.55, 0], [0.5, 2.6], [2.5, 2.4], [1.7, 4], [2.3, 4.1], [1.2, 5.9], [1.6, 6], [0.1, 8.4], [-1.5, 6.1], [-1, 5.9], [-2.2, 4], [-1.6, 4.1], [-2.6, 2.5], [-0.5, 2.6]]
/** One tree, and forty metres further the same. */
function trees(p: Plan, l: Lane, u: number, w: number) {
  for (const [i, text] of ['TREE', 'SAME TREE'].entries())
    p.flats.push(across(l, `tree.${i}`, u + 40 * i, w, { wide: 5, high: 8.4, text, shape: TREE, letters: i ? 0.8 : 1.15, word: 0.44, foot: 'goes' }))
}

const HOUSE: Outline = [[-3.5, 0], [3.5, 0], [3.5, 5.4], [2.4, 6.3], [2.4, 7.9], [1.5, 7.9], [1.5, 7], [0, 8.2], [-3.5, 5.4]]
const FLAT_ROOF: Outline = [[-3.5, 0], [3.5, 0], [3.5, 8], [-3.5, 8]]
const STEPS: Outline = [[-3.5, 0], [3.5, 0], [3.5, 5.6], [2.4, 5.6], [2.4, 6.8], [1.2, 6.8], [1.2, 8.1], [-1.2, 8.1], [-1.2, 6.8], [-2.4, 6.8], [-2.4, 5.6], [-3.5, 5.6]]
/** The one with two lines has them high up: the house before it comes to lie on its foot. */
const TOWN: readonly (readonly [text: string, shape: Outline])[] = [
  ['HOUSE', HOUSE], ['HOUSE', STEPS], ['SHOP', FLAT_ROOF], ['HOUSE', HOUSE], ['OTHER\nSHOP', FLAT_ROOF], ['HOUSE', STEPS], ['HOUSE', HOUSE], ['HOUSE', HOUSE],
  ['HOUSE', STEPS], ['HOUSE', HOUSE], ['HOUSE', HOUSE],
]
export const TALL = { u: 109, wide: 16, high: 15, door: [5.6, 8.4] as const, stop: 104.4 }

/** `m` -1 lays the same room the other way round. */
export const rooms: Record<RoomName, (p: Plan, l: Lane, m: 1 | -1) => void> = {
  wall(p, l, m) {
    bricks(p, l, 62)
    trees(p, l, 42, 10.5 * m)
    green(p, l)
    p.way.push(line(l, [[4, l.n ? 0 : -4], [30, 0], [62, 0], [100, 0]]))
  },
  walls(p, l) {
    for (const [i, u] of [34, 60, 84].entries()) bricks(p, l, u, i === 2)
    green(p, l)
    p.way.push(line(l, [[6, 0], [34, 0], [60, 0], [84, 0], [100, 0]]))
  },
  water(p, l, m) {
    const bridge = [[22, -8 * m], [42, 8 * m], [62, -8 * m], [82, 8 * m]] as const
    p.pools.push({ lane: l.n, from: 22, to: 82, bridge })
    green(p, l)
    // The autopilot sees water and drives in.
    p.way.push(line(l, [[6, 0], [22, 3 * m], [52, 2 * m], [82, 0], [100, 0]]))
  },
  town(p, l, m) {
    const first = p.flats.length
    p.flats.push(across(l, 'town', 16, 0, { wide: 2 * LANE.half - 1, high: 7, text: 'TOWN', letters: 4, foot: 'waits', time: 1 }))
    TOWN.forEach(([text, shape], i) => p.flats.push(across(l, `house.${i}`, 22 + i * 6, 7.5 * m, {
      wide: 7, high: 8, text, shape, word: text.includes('\n') ? 0.64 : 0.42, letters: 1.7, foot: 'waits', row: true, ...(i < TOWN.length - 1 ? { next: first + 2 + i } : null),
    })))
    p.town = { lane: l.n, first, from: 16, many: TOWN.length }
    trees(p, l, 34, -11 * m)
    p.tall = { lane: l.n, flat: p.flats.length }
    p.flats.push(across(l, 'tall', TALL.u, 0, { wide: TALL.wide, high: TALL.high, text: 'TALL HOUSE', letters: 2.4, door: TALL.door, foot: 'waits', way: 1, time: 1.4 }))
    green(p, l, 100, 0)
    p.way.push(line(l, [[6, 0], [16, -2 * m], [40, -3 * m], [80, -3 * m], [96, 0], [100, 0]]))
  },
  holes(p, l, m) {
    // Straight on one meets the first, a ramp over the second, and the third. With some care, or with Space, none.
    // In the first lane his title stands before all of it.
    const u0 = l.n ? 20 : 36
    for (const [u, w] of [[2, 0], [13, -7.5], [13, 7.5], [27, 0], [39, -6.5], [39, 5.5], [51, 0], ...(l.n ? [[64, -6]] : [])] as const) p.holes.push({ at: l.at(u0 + u!, w! * m), r: 3.5 })
    for (const [u, w] of [[17.5, 0], ...(l.n ? [[54.5, -6]] : [])] as const) p.ramps.push({ at: l.at(u0 + u!, w! * m), yaw: l.yaw, long: 5, wide: 5, high: 1.4 })
    green(p, l)
    p.way.push(line(l, [[6, 0], [100, 0]]))
  },
  todo(p, l, m) {
    // Fourteen metres from the turn; that is all there is.
    green(p, l, 32, 0)
    p.flats.push(across(l, 'fun', 44, -4 * m, { wide: 3.4, high: 2.2, text: 'fun goes here', letters: 0.42, word: 0.62, foot: 'goes' }))
    p.way.push(line(l, [[6, 0], [32, 0]]))
  },
}
