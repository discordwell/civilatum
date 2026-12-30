import { turned, type V3 } from '../../../deadwatch/ending/mesh'
import { find } from '../../isle/finds'
import { BELOW, BOX, box } from '../../isle/first/box'
import { machine } from '../../isle/machine'
import { mix, rise } from '../../land/noise'
import type { Place } from '../../types'
import { boxed, DUCK } from './boxed'
import { bricks, slope } from './bricks'
import { desk } from './desk'
import { flat } from './flat'
import { greenThing } from './green'
import { floor, loners, marks } from './floor'
import { TOP } from './ground'
import { lane } from './lane'
import { doorLeaf, houseFront, sunDisc, town, wall, water } from './rooms'
import { title } from './letters'
import { HOUSES_AT, LANE, NORTH, PAD, SEA, STAIRS, TITLE, WALL } from './plan'
import { roundTown, TALL, tallFalls } from './round'
import { scenery } from './scenery'
import { scraps } from './scraps'
import { SHARK, sharkActor } from './shark'
import { arrow } from './tidy'
import { todo } from './todo'

// CAR GAME (1): the grey plate with its studs. Everything begins here.

export const plate: Place = {
  id: 'plate', file: 'CAR GAME (1)', x: 0, z: 235, rx: 78, rz: 60,
  // The grass comes up to a hand below the plate; in the south the ground falls away under it, to a strip of beach.
  land: (x, z, y) => mix(mix(TOP - 0.3, y, rise(66, 78, Math.abs(x)) * 0.6), Math.min(y, 1.1 - rise(280, 294, z) * 1.3), rise(272, 279, z)),
  paint: (x, z) => (z > 273 ? { floor: 'sand', tint: [0.98, 0.88, 0.64] } : Math.abs(x) < 66 && z > 189 ? { floor: 'dirt' } : null),
  light: { sun: [0.45, 0.75, 0.5] },
  *build(site) {
    floor(site)
    yield
    marks(site)
    site.draw(scraps, { seen: 64, flat: true })
    loners(site)
    desk(site)
    yield
    const stand = title(site, TITLE.x, TITLE.z, NORTH)
    slope(site, 'z', LANE.x, LANE.wide, [LANE.from, TOP], [LANE.edge, TOP + LANE.high], TOP)
    slope(site, 'z', LANE.x, LANE.wide, [LANE.to, TOP], [LANE.far, TOP + LANE.high], TOP)
    site.actor(lane)
    water(site, SEA)
    site.actor(sharkActor(SEA, LANE.x))
    wall(site, WALL.x, WALL.z, NORTH, { other: (i, j) => (i === 6 && j === 1 ? DUCK : null) })
    boxed(site, WALL.x + 2, WALL.z)
    yield
    greenThing(site, PAD.x, PAD.z)

    const { x0, x1, z, wide, steps } = STAIRS
    for (let i = 0; i < steps; i++) {
      const long = (x1 - x0) / steps
      bricks(site, [x1 - long * (i + 1), TOP, z - wide / 2], [x1 - long * i, TOP + 0.3 * (i + 1), z + wide / 2])
    }
    bricks(site, [-36, TOP, 223], [-30, TOP + 3, 229])
    bricks(site, [-34, TOP + 2, 216], [-32, TOP + 3, 223])
    bricks(site, [-34, TOP + 2, 205], [-32, TOP + 3, 212])
    bricks(site, [-36, TOP, 199], [-30, TOP + 3, 205])
    // The tower that TALL HOUSE falls on: its near corner lies on the middle line of the house.
    bricks(site, [-41, TOP, 221], [-36, TOP + 5, 226])
    // Down from the far one again, to the east.
    slope(site, 'x', 202, 4, [-14, TOP], [-30, TOP + 3], TOP)
    yield
    town(site, 'plate.town', HOUSES_AT, { id: TALL, far: 3 })
    site.actor(arrow({ title: stand, isBox: (w, i) => w.loose[i].kind.id.startsWith('box '), houses: HOUSES_AT.map((_, i) => `plate.town.${i}`), middle: [WALL.x - 6, TOP, 232] }))
    site.actor(flat({ id: TALL, at: [-49, TOP, 234], yaw: Math.PI / 4, wide: 12, high: 14, falls: 1, firm: true, stop: Math.PI / 2 - Math.atan(5.12 / 11.3), back: 14,
      door: { wide: 3.4, high: 4.6 }, draw: (s) => houseFront(s, 12, 14, 'TALL HOUSE', 0, { wide: 3.4, high: 4.6 }), leaf: (s) => doorLeaf(s, 3.4, 4.6) }))
    site.lens(tallFalls)
    site.lens(roundTown)
    todo(site, -54, 200)
    scenery(site)
    site.draw((s) => sunDisc(s, turned([44, 1.2, 288], NORTH, 0, 0.16), 1), { seen: 900 })
    machine(site, 'carGame', 11, 228, NORTH)

    site.spot('gate', 0, 186, -NORTH)
    site.actor(box([LANE.x, TOP + 0.5, 203]))
    find(site, 'box', LANE.x, 203, { on: BOX, at: [0, BELOW, 0] })
    find(site, 'party', -33, 202, { y: TOP + 3, abs: true })
    find(site, 'tiny', -38.5, 223.5, { y: TOP + 5, abs: true })
    find(site, 'wedge', 0, 0, { on: SHARK, at: [0, 0, 0] })
    site.spot('view', 0, 266, NORTH)
    site.spot('land', -50, 214.5, 0, TOP)
    site.spot('machine', 11, 228, NORTH, TOP)
    const p = (x: number, z: number, y = TOP): V3 => [x, y, z]
    // Straight on behind the title until he is past where its letters come down.
    site.way({ id: 'tour', speed: 7, points: [p(0, 186), p(18, 196), p(24, 206), p(24, 218), p(24, 230), p(19, 244), p(15.5, 256), p(12, 265), p(4, 269), p(-4, 262), p(-8, 250), p(-8, 236), p(-13, 226.5), p(-22, 226, TOP + 1.5),
      p(-32, 226, TOP + 3), p(-33, 217, TOP + 3), p(-33, 210, TOP + 3), p(-32, 202.4, TOP + 3), p(-22, 202, TOP + 1.5), p(-12, 200), p(-3, 192), p(0, 186)] })
  },
}
