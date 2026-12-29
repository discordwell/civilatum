// The third place: the swimming baths, late. A pool with five lanes in the middle of a hall, and one can go all the way round
// it. They come out of the changing rooms at the far end.
import { layOut } from './map'

const CEILING = 5.2
/** The top of the pool's edge, and the water just under it. */
export const EDGE = 0.44
export const WATER = 0.38
/** How wide the tiles are that go round it. */
export const RIM = 0.3

/** # wall, O the changing rooms' doors, w the pool, L the lifeguard's high chair, b a bench along the wall. */
const PLAN = [
  '#####O########O#####',
  '#..................#',
  '#..................#',
  '#....wwwwwwwwww....#',
  '#....wwwwwwwwww....#',
  '#....wwwwwwwwww....#',
  '#....wwwwwwwwww....#',
  '#b...wwwwwwwwww....#',
  '#b...wwwwwwwwwwL...#',
  '#b...wwwwwwwwww....#',
  '#....wwwwwwwwww...b#',
  '#....wwwwwwwwww...b#',
  '#....wwwwwwwwww...b#',
  '#....wwwwwwwwww....#',
  '#..................#',
  '#.........@........#',
  '#..................#',
  '####################',
] as const

export const BATHS = layOut({
  id: 'baths',
  plan: PLAN,
  tall: {
    '#': { kind: 'wall', h: CEILING },
    w: { kind: 'pool', h: WATER },
    L: { kind: 'chair', h: 1.9, inset: { n: 0.1, s: 0.1, e: 0.2 } },
    b: { kind: 'bench', h: 0.48, inset: { e: 0.4 } },
  },
  ceiling: CEILING,
  sill: 0,
  lintel: 2.4,
  yaw: 0,
})

const row = (ch: string): number[] => PLAN.flatMap((line, r) => (line.includes(ch) ? [r] : []))
const [first, last] = [row('w')[0]!, row('w').at(-1)!]
const west = PLAN[first]!.indexOf('w')
/** The pool from side to side and from its far end to yours. */
export const POOL = { x0: west, x1: PLAN[first]!.lastIndexOf('w') + 1, z0: first, z1: last + 1 } as const
/** Whether this spot of the pool is water, and not the tiles round it. */
export const onWater = (x: number, z: number): boolean => x > POOL.x0 + RIM && x < POOL.x1 - RIM && z > POOL.z0 + RIM && z < POOL.z1 - RIM
export const LANES = 5
const LANE_W = (POOL.x1 - POOL.x0) / LANES
/** Where one swims in a lane: down it on the one side of the line, back on the other. */
export const laneX = (lane: number, south: boolean): number => POOL.x0 + LANE_W * (lane + 0.5) + (south ? -0.42 : 0.42)
export const CHAIR = { x: POOL.x1 + 0.4, z: PLAN.findIndex((r) => r.includes('L')) + 0.5 } as const
