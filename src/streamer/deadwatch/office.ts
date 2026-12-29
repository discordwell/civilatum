// The second place: the citizens' office at night. Forty of the dead sit on benches and wait for their number. You are window
// 3. The hall to the north, the counter across it, the room behind the counter to the south.
import { layOut } from './map'
import type { Opening, Seat, Solid } from './map'

const CEILING = 4.4
/** The counter's top: what they climb over. */
export const COUNTER = 0.95
/** The lower edge of the wall over the windows. */
export const HEAD = 2.75

/**
 * # wall, E the door they came in by, b a bench, one seat a square; = window 3's counter, s a window with its shutter down;
 * D the door for staff, the only way round the counter, and none of the dead ever uses it; d a desk, f a cabinet, K the
 * canteen's door.
 */
const PLAN = [
  '##########OOO##########',
  '#.....................#',
  '#....bbbbb...bbbbb....#',
  '#.....................#',
  '#....bbbbb...bbbbb....#',
  '#.....................#',
  '#....bbbbb...bbbbb....#',
  '#.....................#',
  '#....bbbbb...bbbbb....#',
  '#.....................#',
  '#.....................#',
  '#.....................#',
  '#sss#sss#=====#sss#ssD#',
  '#.....................#',
  '#..........@..........#',
  '#..dd.............dd..#',
  '#.....................#',
  '#ff.................ff#',
  '#####O###########O#####',
] as const

const row = (ch: string): number => PLAN.findIndex((r) => r.includes(ch))
export const WINDOWS = row('=')

/** A bench is a board to sit on with a back behind it, not a block. */
const benches: Solid[] = PLAN.flatMap((line, r) =>
  [...line.matchAll(/b+/g)].flatMap((m): Solid[] => {
    const x = { x0: m.index, x1: m.index + m[0].length }
    return [
      { kind: 'bench', ...x, z0: r + 0.12, z1: r + 0.62, y0: 0, y1: 0.45 },
      { kind: 'bench', ...x, z0: r + 0.06, z1: r + 0.13, y0: 0.45, y1: 0.92 },
    ]
  }),
)

/** The five windows, from the first square to the one after the last. */
export const WICKETS: readonly (readonly [x0: number, x1: number])[] = [...PLAN[WINDOWS]!.matchAll(/s+|=+/g)].map((m) => [m.index, m.index + m[0].length])

/** Where the plant stands, the corner left of the front doors, and where those who come in are first seen. */
export const CORNER = { x: 2.1, z: 1.75 } as const
export const FRONT_DOOR = { x: 11.5, z: 0.9 } as const

export const SEATS: readonly Seat[] = PLAN.flatMap((line, r) =>
  [...line].flatMap((ch, c) => (ch === 'b' ? [{ x: c + (r % 4 ? 0.32 : 0.68), z: r + 0.36, yaw: Math.PI }] : [])),
).map((s, id) => ({ id, ...s }))

/** Every square of a window with its shutter up is a place to climb through. */
const hatch = (x: number): Omit<Opening, 'id'> => ({
  ...{ x: x + 0.5, z: WINDOWS + 0.7, sill: COUNTER, dx: 0, dz: 1 },
  ...{ out: { x: x + 0.5, z: WINDOWS - 0.3 }, in: { x: x + 0.5, z: WINDOWS + 1.5 } },
})

const ground = (id: 'office' | 'lunch', up: string) =>
  layOut({
    id,
    plan: PLAN,
    tall: {
      '#': { kind: 'wall', h: CEILING },
      b: { kind: 'bench', h: 0 },
      '=': { kind: 'counter', h: COUNTER, inset: { n: 0.4 } },
      s: up.includes('s') ? { kind: 'counter', h: COUNTER, inset: { n: 0.4 } } : { kind: 'shutter', h: CEILING, inset: { n: 0.4 } },
      d: { kind: 'desk', h: 0.78 },
      f: { kind: 'cabinet', h: 1.35 },
    },
    ceiling: CEILING,
    sill: 0,
    lintel: 2.4,
    yaw: 0,
    back: 0.5,
    shut: 'D',
    hatches: () => [...PLAN[WINDOWS]!].flatMap((ch, x) => (up.includes(ch) ? [hatch(x)] : [])),
    seats: SEATS,
    more: [
      ...benches,
      // The front doors are shut: nobody goes home before his turn.
      { kind: 'door', x0: 10, x1: 13, z0: 0.35, z1: 0.6, y0: 0, y1: 2.4 },
      ...[...PLAN[WINDOWS]!.matchAll(/s+|=+/g)].filter((m) => up.includes(m[0][0]!)).map((m): Solid => ({
        ...{ kind: 'lintel', x0: m.index, x1: m.index + m[0].length, z0: WINDOWS + 0.4, z1: WINDOWS + 1, y0: HEAD, y1: CEILING },
      })),
      // Over the door for staff.
      { kind: 'lintel', x0: PLAN[WINDOWS]!.indexOf('D'), x1: PLAN[WINDOWS]!.indexOf('D') + 1, z0: WINDOWS, z1: WINDOWS + 1, y0: 2.2, y1: CEILING },
    ],
  })

export const OFFICE = ground('office', '=')
/** The lunch break is over: all five windows are open. */
export const LUNCH = ground('lunch', '=s')

/** The board over the benches, for whoever sits behind it and for you; and the one over the counter, for the others. */
export const BOARDS = { hall: { x: 11.5, y: 3.2, z: 6 }, desk: { x: 11.5, y: 3.45, z: WINDOWS + 0.36 } } as const
/** Metres of the hall board from side to side, its frame left out, and the counter's window in it. */
export const BOARD_W = 3.6
