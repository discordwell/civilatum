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
export const TRUNK = { y: 89.6, half: 0.95, north: -45, gap: -11.5, on: 3.5, south: 62 } as const
export const CHIMNEY = { x: 2.2, z: -4, half: 3.5, top: 98 } as const
/** The board that goes round it: its bends. */
export const ROUND: readonly V3[] = [[0, 89.6, -12.6], [-3.9, 89.6, -8.2], [-3.9, 89.6, 0.2], [0, 89.6, 4.6]]
export const COTE = { z: 54, half: 2.7, high: 98.4 } as const

/** The wedge behind the hut: snow that comes down the slope goes over the roof and not into it. From its foot up to its head, where the plank begins. */
export const WEDGE = { foot: -151, head: -80, top: 85.4, half: 6.5 } as const
export const PLANK: readonly [V3, V3] = [[0, 85.55, -85], [0, 89.65, -57.2]]

/** The balcony along the southern gable: its floor, how deep, and its rail. */
export const BALCONY = { y: 46, front: 57, x: 41, rail: 59.5 } as const
/** The winter's wood along the western wall. */
export const PILE = { x: -52.4, inner: -48.2, north: -13, south: 46, foot: 22.6, top: 66 } as const

/** The gutter along the eastern eave, hewn out of one trunk: where its middle runs, how high its ground lies at a point, how wide it is inside; it ends far out before the gable. */
export const GUTTER = { x: 53.8, north: -58, south: 65, r: 2.35, thick: 0.75 } as const
export const gutterAt = (z: number): number => 63.1 - (z - GUTTER.north) * 0.034
/** The rain barrel under its end: its middle, its foot and rim, how wide it is there; and how high the water stands. */
export const BARREL = { x: 53.8, z: 80, foot: 23.4, rim: 38.6, r: 5.1, water: 37.7 } as const
/** The way down: x, how high over the ground it leads (over the shingles, or in the gutter), z. */
export const RUN: readonly V3[] = [
  [2.6, 89.65, -49.6], [5.8, 89.55, -49.6], [9, 87.5, -49.9], [13.4, 84, -50.3], [18, roofAt(18) + 0.62, -50.6], [22.5, roofAt(22.5) + 0.6, -49.4], [27.5, roofAt(27.5) + 0.6, -46.6], [33, roofAt(33) + 0.6, -45.2], [38, roofAt(38) + 0.6, -41.4], [42, roofAt(42) + 0.6, -36],
  [46, roofAt(46) + 0.62, -30.4], [49.6, roofAt(49.6) + 0.66, -23], [52.3, 65.6, -15.6], [53.6, 62.6, -8], [53.8, gutterAt(0) + 0.02, 0], ...[10, 20, 30, 40, 50, 60, 64.8].map((z): V3 => [53.8, gutterAt(z) + 0.02, z]),
]
/** The tray on a rope that carries shingles up, and mice: where it hangs, from where to where; and the boards from there up to the ridge. */
export const HOIST = { x: 45.6, z: 64, low: 23, high: 70.6 } as const
export const BOARDS: readonly V3[] = [[45.6, roofAt(45.6) + 1.75, 56.5], [38.7, roofAt(38.7) + 1.75, 35.4], [31.8, roofAt(31.8) + 1.75, 16.4], [24.9, roofAt(24.9) + 1.75, -2.7], [18, roofAt(18) + 1.75, -21.8], [3.5, 89.68, -44.7]]
