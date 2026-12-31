import type { V3 } from '../../../types'

// The hen yard in numbers: whatever two parts of it have to agree on. x east, z south, y up, metres (one is six centimetres). The sun comes up in the south-east, so the front and the eastern gable of the house have it.

/** How high the yard lies, trodden flat. */
export const GROUND = 22
/** The house: its middle, half of each side; its floor; where the walls end; the ridge, which runs from east to west. */
export const HOUSE = { x: -150, z: 80, hx: 17, hz: 13, floor: 33, wall: 42.6 } as const
export const EAST = HOUSE.x + HOUSE.hx, WEST = HOUSE.x - HOUSE.hx, SOUTH = HOUSE.z + HOUSE.hz, NORTH = HOUSE.z - HOUSE.hz
/** Two planes of shingles. `lies`: so high over the plane is what one rolls on. */
export const ROOF = { ridge: 49.7, fall: 0.5, half: 15.6, west: WEST - 2, east: EAST + 2, lies: 0.45 } as const
export const PITCH = Math.atan(ROOF.fall)
export const roofAt = (z: number): number => ROOF.ridge - ROOF.fall * Math.abs(z - HOUSE.z)

/** The hatch in the front, and the hens' ladder up to it: one board with slats. */
export const HATCH = { x: -160, half: 3.1, high: 7.7 } as const
export const LADDER: readonly [foot: V3, head: V3] = [[HATCH.x, GROUND + 0.9, 118], [HATCH.x, HOUSE.floor + 0.12, SOUTH + 0.3]]
export const LADDER_HALF = 2.1

/** The perch that has come down at one end: from the straw on the floor to the sill of the window in the eastern gable. */
export const WINDOW = { z: 81, half: 2.9, sill: 36.6, top: 44.2 } as const
export const PERCH: readonly [V3, V3] = [[-153.5, HOUSE.floor + 0.35, WINDOW.z], [EAST + 0.4, WINDOW.sill + 0.1, WINDOW.z]]
/** The little roof below it, on two posts: from the gable down to its edge. */
export const LID = { x0: EAST, x1: EAST + 12, y0: 36.4, y1: 33, z0: 69.5, z1: 91.5 } as const
export const lidAt = (x: number): number => LID.y0 + ((LID.y1 - LID.y0) * (x - LID.x0)) / (LID.x1 - LID.x0)

/** The young spruce that a winter has thrown through the roof; it was the best perch they ever had, and there it stayed. Its lower end lies in the straw, the upper one looks out. */
export const TRUNK: readonly [V3, V3] = [[-162.6, HOUSE.floor + 0.4, 72.8], [-136.4, 47.4, 86.2]]
/** Where the shingles are missing: along the ridge, and down from it. */
export const HOLE = { x0: -145.6, x1: -135.2, z0: 81.4, z1: 88.6 } as const

/** Five nests along the back, and one more for whoever has still to come home. */
export const NESTS: readonly (readonly [x: number, eggs: number])[] = [[-161.5, 0], [-156, 2], [-150.5, 0], [-145, 1], [-139.5, 0]]
export const NEST_Z = NORTH + 2.9

/** The heap of loose straw that has come out of the bale, and the bale. */
export const HEAP = { x: -112.5, z: 80, rx: 10.5, rz: 9.5, high: 5.2 } as const
export const BALE = { x: -108.5, z: 93.8, hx: 4, hz: 7.4, high: 5.6 } as const
/** The straw before the house, through which one rides. */
export const STREWN = { x: -143, z: 103, rx: 8, rz: 5.5, high: 1.5 } as const

/** Under the house, where it is always dry: a trough hewn out of a trunk, and the grain that lies round it. */
export const TROUGH = { x: -140, z: 75.4, long: 5.2, half: 1.25, high: 1.9 } as const
export const BOWL: V3 = [-133.5, GROUND, 108.5]
/** Hollows where they bathe in the dust. */
export const BATHS: readonly (readonly [x: number, z: number, r: number])[] = [[-128, 118, 6], [-170, 124, 5.2], [-156, 84, 4.6]]

/** The fence, from the back of the house in the east once round to the back in the west. */
export const FENCE: readonly (readonly [x: number, z: number])[] = [
  [-103, 63], [-98.5, 76], [-96.5, 90], [-97.5, 104], [-101, 117], [-109.4, 129.6], [-121, 139], [-135, 144.6], [-150, 146.4], [-165, 144], [-179, 137], [-190.5, 126.5], [-197.5, 113], [-199.5, 98], [-196, 83.5], [-187, 71], [-176, 63.6],
]
/** Which of its fields has the hole: between this post and the next one. */
export const TORN = 4
/** The way in: from the round through the hole, past the bale, and in under the little roof to where the grain is. */
export const WAY_IN: readonly (readonly [x: number, z: number])[] = [[-87, 141], [-97, 131.5], [-105.2, 123.3], [-114, 113], [-121, 103.5], [-126.6, 95], [-130.4, 87], [-135.5, 80.8]]

/** The way of the fright, from the trough to the bale: under the house and out at its front, through the straw, round to the right, up the ladder, in, round to the right again, along the perch, out. */
export const FLIGHT: readonly V3[] = [
  [-135.5, GROUND, 80.8], [-139.6, GROUND, 80.4], [-142.6, GROUND, 82.8], [-143.6, GROUND, 88], [-143.4, GROUND, 96], [-143.8, GROUND, 105], [-146, GROUND, 113.5], [-150.5, GROUND, 120], [-155.6, GROUND, 122.4], [-159.3, GROUND + 0.2, 121], LADDER[0], LADDER[1],
  [HATCH.x, HOUSE.floor + 0.1, 88.5], [-158.6, HOUSE.floor + 0.1, 84.2], [-156.2, HOUSE.floor + 0.2, 81.8], PERCH[0], PERCH[1], [LID.x1 - 0.4, LID.y1 + 0.5, WINDOW.z], [HEAP.x, GROUND + HEAP.high, HEAP.z],
]
