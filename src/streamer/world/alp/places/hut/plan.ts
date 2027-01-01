import type { V3 } from '../../../types'

// The hut in numbers: whatever two parts of it have to agree on. x east, z south, y up, metres (one is six centimetres). Gables look north and south, the slope comes down from the north.

/** The walls on the outside, half of each way; where the stone ends and the timber begins, before and behind. */
export const WALL = { x: 42, z: 48, foot: 22, stone: 46, back: 57 } as const
/** Two planes of shingles from the ridge down, nine metres and more over the walls. `lies`: so high over the plane is what one rolls on. */
export const ROOF = { ridge: 88, fall: 0.42, half: 52, north: -58, south: 58, lies: 0.5 } as const
/** How high the plane of the roof lies there, without its shingles. */
export const roofAt = (x: number): number => ROOF.ridge - ROOF.fall * Math.abs(x)
/** On the shingles. */
export const onRoof = (x: number, z: number, y = 0): V3 => [x, roofAt(x) + ROOF.lies + y, z]
export const PITCH = Math.atan(ROOF.fall)
/** From the ridge to the eave, along the slope. */
export const SLOPE = ROOF.half * Math.hypot(1, ROOF.fall)

/** On the ridge: the boards where the roofers work, the hewn trunk from there to the bell, and the chimney that stands in its way. */
export const DECK = { y: 89.6, west: -5.4, east: 6.4, north: -58, south: -44.5 } as const
export const TRUNK = { y: 89.6, half: 0.76, north: -45, gap: -17.4, on: 9.4, south: 62 } as const
export const CHIMNEY = { x: 3.6, z: -4, half: 3.5, top: 98 } as const
/** The board that goes round it: its bends. */
export const ROUND: readonly V3[] = [[0, 89.6, -18.4], [-3.7, 89.6, -8.8], [-3.7, 89.6, 0.8], [0, 89.6, 10.4]]
export const COTE = { z: 54, half: 2.7, high: 98.2 } as const

/** The wedge behind the hut: snow that comes down the slope goes over the roof and not into it. From its foot up to its head, where the plank begins. */
export const WEDGE = { foot: -151, head: -80, top: 85.4, half: 6.5 } as const
export const PLANK: readonly [V3, V3] = [[0, 85.55, -85], [0, 89.65, -57.2]]

/** The balcony along the southern gable: its floor, how deep, and its rail. */
export const BALCONY = { y: 46, front: 57.4, x: 41, rail: 59.5 } as const
/** The winter's wood along the western wall. */
export const PILE = { x: -52.7, inner: -48.9, wall: -42.3, north: -13, south: 46.4, foot: 22.5, top: 63.4 } as const
/** The way through it: up along the wall to where he lives, round his nest, and up over the first one to the balcony. x, z and the height at both ends of each. */
export const LANES = { wall: -43.95, out: -47.15, half: 1.5, low: 22.7, nest: 34.7, high: BALCONY.y + 0.1, from: 45, turn: -3 } as const
export const laneUp = (z: number): number => LANES.low + (LANES.nest - LANES.low) * Math.min(1, Math.max(0, (LANES.from - 1 - z) / (LANES.from - 1 - LANES.turn - 1)))
export const laneOn = (z: number): number => LANES.nest + (LANES.high - LANES.nest) * Math.min(1, Math.max(0, (z - LANES.turn - 1) / (LANES.from - 3 - LANES.turn)))

/** The gutter along the eastern eave, hewn out of one trunk: where its middle runs, how high its ground lies at a point, how wide it is inside; it ends far out before the gable. */
export const GUTTER = { x: 53.8, north: -58, south: 65, r: 2.35, thick: 0.75 } as const
export const gutterAt = (z: number): number => 63.1 - (z - GUTTER.north) * 0.034
/** The rain barrel under its end: its middle, its foot and rim, how wide it is there; and how high the water stands. */
export const BARREL = { x: 53.8, z: 80, foot: 23.4, rim: 38.6, r: 5.1, water: 37.7 } as const
/** The way down: x, how high over the ground it leads (over the shingles, or in the gutter), z. */
export const RUN: readonly V3[] = [
  [2.6, 89.65, -49.6], [5.8, 89.55, -49.6], [9, 87.5, -49.9], [13.4, 84, -50.3], [18, roofAt(18) + 0.52, -50.6], [22.5, roofAt(22.5) + 0.5, -49.4], [27.5, roofAt(27.5) + 0.5, -46.6], [33, roofAt(33) + 0.5, -45.2], [38, roofAt(38) + 0.5, -41.4], [42, roofAt(42) + 0.5, -36],
  [46, roofAt(46) + 0.52, -30.4], [49.4, roofAt(49.4) + 0.55, -23.6], [52.2, roofAt(52.2) + 0.86, -16.6], [53.6, 64.2, -9.6], [53.8, gutterAt(-2) + 0.02, -2], ...[10, 20, 30, 40, 50, 60, 66.6].map((z): V3 => [53.8, gutterAt(z) + 0.02, z]),
]
/** The tray on a rope that carries shingles up, and mice: where it hangs, from where to where; and the boards from there up to the ridge. */
export const HOIST = { x: 45.6, z: 64, low: 23, high: 70.6 } as const
export const BOARDS: readonly V3[] = [[45.6, roofAt(45.6) + 1.85, 56.5], [38.7, roofAt(38.7) + 1.9, 35.4], [31.8, roofAt(31.8) + 1.9, 16.4], [24.9, roofAt(24.9) + 1.9, -2.7], [18, roofAt(18) + 1.9, -21.8], [3.5, 89.68, -44.7]]

/** The board that leans on the rail of the balcony, and the line for the wash, from the post at its western end over to the apple tree. */
export const LEANS: readonly [V3, V3] = [[35.6, BALCONY.y + 0.1, 54.5], [-4.6, BALCONY.rail + 0.2, 54.2]]
export const LINE: readonly [V3, V3] = [[-41.6, BALCONY.rail + 0.25, 57.4], [-140, 62, -20]]
export const SAG = 9
export const lineAt = (u: number): V3 => [LINE[0][0] + (LINE[1][0] - LINE[0][0]) * u, LINE[0][1] + (LINE[1][1] - LINE[0][1]) * u - SAG * 4 * u * (1 - u), LINE[0][2] + (LINE[1][2] - LINE[0][2]) * u]
/** Through the little gate at the eastern end of the balcony, over the board to the tray. */
export const GATE: readonly [V3, V3] = [[40.4, BALCONY.y + 0.08, 51.6], [44.7, BALCONY.y + 0.12, 61.7]]
