import { add, box as solidBox, hex, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { greenPad } from '../../../roll/props/summit'
import { mix, rise } from '../../land/noise'
import { STUFF, type Place, type Site } from '../../types'
import { bricks, red } from './bricks'
import { flat } from './flat'
import { PLATE, slab, TOP } from './ground'
import { houseFront, sunDisc, town, wall, wallFlat, water, type Cloth } from './rooms'
import { title } from './title'

// CAR GAME (1): the grey plate with its studs. Everything begins here.

export const NORTH = Math.PI / 2
export const START = { x: 0, z: 268, yaw: NORTH } as const
export const TITLE = { x: 6, z: 246 } as const
export const SEA: Cloth = { id: 'plate.water', x0: -60, x1: 10, z0: 210.5, z1: 218.5 }
export const PAD = { x: 12, z: 196 } as const
export const WALL = { x: 24, z: 218 } as const
/** The way over WATER: up to the edge of the gap, over it, and down again. */
export const LANE = { x: 0, wide: 5, high: 1.5, from: 230, edge: 218, far: 211, to: 199 } as const
const STAIRS = { x0: -30, x1: -14, z: 226, wide: 5, steps: 10 } as const
const RING = { x: -35, z: 248, r: 20 } as const

/** A smooth slope of toy brick, rising from z0 to z1 (y0 to y1), `wide` round x. */
function slope(site: Site, x: number, wide: number, [z0, y0]: readonly [number, number], [z1, y1]: readonly [number, number]): void {
  const shape = (s: Sink, foot: number): void => {
    const [l, r, n] = [x - wide / 2, x + wide / 2, Math.hypot(z1 - z0, y1 - y0)]
    const up: V3 = [0, Math.abs(z1 - z0) / n, (-(y1 - y0) * Math.sign(z1 - z0)) / n]
    s.quad([l, y0, z0], [r, y0, z0], [r, y1, z1], [l, y1, z1], up, red, STUFF.gloss)
    for (const k of [-1, 1]) {
      const at = k < 0 ? l : r
      s.quad([at, foot, z0], [at, foot, z1], [at, y1, z1], [at, y0, z0], [k, 0, 0], hex(0xc81d30), STUFF.gloss)
    }
    for (const [z, y] of [[z0, y0], [z1, y1]] as const) if (y > foot + 0.01)
      s.quad([l, foot, z], [r, foot, z], [r, y, z], [l, y, z], [0, 0, Math.sign(z - (z0 + z1) / 2)], hex(0xc81d30), STUFF.gloss)
  }
  site.draw((s) => shape(s, TOP), { solid: true, floor: 'rubber', seen: 500 })
}

/** The house fronts stand on a circle, each across it; bump the first and roll along outside while they fall. */
export const HOUSES_AT = Array.from({ length: 11 }, (_, i) => {
  const a = ((41 + i * 17.5) * Math.PI) / 180
  // Its front looks back along the way they fall.
  return { x: RING.x + Math.cos(a) * RING.r, z: RING.z + Math.sin(a) * RING.r, yaw: Math.atan2(Math.cos(a), Math.sin(a)) }
})

export const plate: Place = {
  id: 'plate', file: 'CAR GAME (1)', x: 0, z: 235, rx: 78, rz: 60,
  // The grass comes up to a hand below the plate; in the south the ground falls away under it, to a strip of beach.
  land: (x, z, y) => mix(mix(TOP - 0.3, y, rise(66, 78, Math.abs(x)) * 0.6), Math.min(y, 1.1 - rise(280, 294, z) * 1.3), rise(272, 279, z)),
  paint: (x, z) => (z > 273 ? { floor: 'sand', tint: [0.98, 0.88, 0.64] } : null),
  light: { sun: [0.45, 0.75, 0.5] },
  *build(site) {
    slab(site, PLATE)
    yield
    title(site, TITLE.x, TITLE.z, NORTH)
    slope(site, LANE.x, LANE.wide, [LANE.from, TOP], [LANE.edge, TOP + LANE.high])
    slope(site, LANE.x, LANE.wide, [LANE.to, TOP], [LANE.far, TOP + LANE.high])
    water(site, SEA)
    wall(site, WALL.x, WALL.z, NORTH)
    yield
    site.draw((s) => greenPad(s, turned([PAD.x, TOP, PAD.z], 0)), { solid: true, floor: 'plate' })

    const { x0, x1, z, wide, steps } = STAIRS
    for (let i = 0; i < steps; i++) {
      const long = (x1 - x0) / steps
      bricks(site, [x1 - long * (i + 1), TOP, z - wide / 2], [x1 - long * i, TOP + 0.3 * (i + 1), z + wide / 2])
    }
    bricks(site, [-36, TOP, 223], [-30, TOP + 3, 229])
    bricks(site, [-34, TOP + 2, 216], [-32, TOP + 3, 223])
    bricks(site, [-34, TOP + 2, 205], [-32, TOP + 3, 212])
    bricks(site, [-36, TOP, 199], [-30, TOP + 3, 205])
    bricks(site, [-41, TOP, 223.5], [-36, TOP + 5, 228.5])
    // Down from the far one again, to the east.
    site.draw((s) => {
      s.quad([-30, TOP + 3, 200], [-30, TOP + 3, 204], [-14, TOP, 204], [-14, TOP, 200], [0.18, 0.98, 0], red, STUFF.gloss)
      for (const k of [200, 204]) s.quad([-30, TOP, k], [-14, TOP, k], [-14, TOP, k], [-30, TOP + 3, k], [0, 0, k === 200 ? -1 : 1], hex(0xc81d30), STUFF.gloss)
    }, { solid: true, floor: 'rubber', seen: 500 })
    yield
    town(site, 'plate.town', HOUSES_AT, { back: 25 })
    site.actor(flat({ id: 'plate.tall', at: [-49, TOP, 234], yaw: Math.PI / 4, wide: 12, high: 14, falls: 1, firm: true, stop: Math.PI / 2 - Math.asin(5 / 14), back: 8,
      door: { wide: 3.4, high: 4.6 }, draw: (s) => houseFront(s, 12, 14, 'TALL HOUSE', 0, { wide: 3.4, high: 4.6 }) }))
    const todo: V3 = [-54, TOP, 200]
    for (let i = 0; i < 4; i++) {
      const yaw = (i * Math.PI) / 2
      wallFlat(site, `plate.todo.${i}`, add(todo, [Math.cos(yaw) * 5, 0, -Math.sin(yaw) * 5]), yaw, 10, 6, i === 1 ? 'WALL (door)' : 'WALL', { firm: i !== 1, falls: -1 })
    }
    site.draw((s) => sunDisc(s, turned([44, 1.2, 288], NORTH, 0, 0.16), 1), { seen: 900 })
    // Where the arcade machine stands.
    site.draw((s) => solidBox(s, turned([11, TOP + 1.6, 228], NORTH), [0.8, 1.6, 0.9], hex(0x3a3550)), { solid: true })

    site.spot('gate', 0, 186, -NORTH)
    site.spot('view', 0, 266, NORTH)
    site.spot('land', -50, 214.5, 0, TOP)
    site.spot('duckling', WALL.x, WALL.z, NORTH, TOP)
    site.spot('machine', 11, 228, NORTH, TOP)
    const p = (x: number, z: number, y = TOP): V3 => [x, y, z]
    site.way({ id: 'tour', speed: 7, points: [p(0, 186), p(18, 196), p(24, 206), p(24, 218), p(24, 230), p(19, 244), p(15, 258), p(4, 264), p(-6, 250), p(-8, 236), p(-13, 226.5), p(-22, 226, TOP + 1.5),
      p(-32, 226, TOP + 3), p(-33, 217, TOP + 3), p(-33, 210, TOP + 3), p(-32, 202.4, TOP + 3), p(-22, 202, TOP + 1.5), p(-12, 200), p(-3, 192), p(0, 186)] })
  },
}
