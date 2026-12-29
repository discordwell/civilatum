// The first place: a shut tram depot at night. One hall round a stranded tram, a workshop to the east, a corridor to the
// south, and holes in the outer wall the dead climb in through.
import { layOut } from './map'

export const LINTEL = 2.5

/** # wall, T tram, P pillar, c crate, C stacked crates, b workbench. */
const PLAN = [
  '#####O#########O############',
  '#..................#.......#',
  '#................@.#.......O',
  '#..cC..............#..bb...#',
  '#..cc......P.......#..bb...#',
  'O..................+.......#',
  '#.....TTTTTTTTT....+.......#',
  '#.....TTTTTTTTT....#.......#',
  '#.....TTTTTTTTT....#.....cc#',
  '#..................#.....cC#',
  '#..P..........P....#.......#',
  '#..................+.......#',
  '#...............cc.+.......O',
  '#..cc...........cc.#.......#',
  '####++##########++####++####',
  '#..........................#',
  '#......................c...O',
  'O......Cc.......bbb........#',
  '#..........................#',
  '###########O################',
] as const

export const DEPOT = layOut({
  id: 'depot',
  plan: PLAN,
  tall: {
    '#': { kind: 'wall', h: 4 },
    T: { kind: 'tram', h: 3 },
    P: { kind: 'pillar', h: 4 },
    c: { kind: 'crate', h: 1.1 },
    C: { kind: 'crate', h: 2.1 },
    b: { kind: 'bench', h: 0.95 },
  },
  ceiling: 4,
  sill: 0.8,
  lintel: LINTEL,
  // Beside the tram, looking down the lit aisle at a hole the first of them come in by.
  yaw: -1.7,
})
