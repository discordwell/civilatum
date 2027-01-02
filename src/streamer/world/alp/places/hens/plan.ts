import type { V3 } from '../../../types'

// The hen yard in numbers: whatever two parts of it have to agree on. x east, z south, y up, metres (one is six centimetres). The sun comes up in the south-east, so the front and the eastern gable of the house have it.

/** How high the yard lies, trodden flat. */
export const GROUND = 22
/** The house: its middle, half of each side; its floor; where the walls end; the ridge, which runs from east to west. */
export const HOUSE = { x: -150, z: 80, hx: 17, hz: 13, floor: 33, wall: 42.6 } as const
export const EAST = HOUSE.x + HOUSE.hx, WEST = HOUSE.x - HOUSE.hx, SOUTH = HOUSE.z + HOUSE.hz, NORTH = HOUSE.z - HOUSE.hz
/** Two planes of shingles. `lies`: so high over the plane is what one rolls on. */
export const ROOF = { ridge: 49.7, fall: 0.5, half: 15.6, west: WEST - 2, east: EAST + 2, lies: 0.45 } as const
/** The two boards along the ridge: so high over it they lie, and half as wide as both. */
export const RIDGE = 0.52, RIDGE_HALF = 1.5
/** The poles that hold the uppermost shingles down, one on each side of those boards; on the south one there is a gap where one comes up. */
export const POLES: readonly (readonly [x0: number, x1: number, side: 1 | -1])[] = [[-169.4, -130.8, -1], [-169.4, -156, 1], [-146, -130.8, 1]]
export const POLE = { off: 2.1, r: 0.52 } as const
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
export const LID = { x0: EAST, x1: EAST + 12, y0: 36.4, y1: 33, z0: 69.5, z1: 100.6 } as const
/** Where its posts stand, along its edge. */
export const LID_POSTS = { x: LID.x1 - 1.1, z: [LID.z0 + 1.5, LID.z1 - 1.5, 83.4] } as const
export const lidAt = (x: number): number => LID.y0 + ((LID.y1 - LID.y0) * (x - LID.x0)) / (LID.x1 - LID.x0)

/** Up to the ridge, for whoever wants to: a plank from the yard to the corner of the little roof, one from there to the eave, both left behind by whoever last mended the shingles; then over those. */
export const PLANKS: readonly (readonly [V3, V3])[] = [[[-106.2, GROUND - 0.45, 117], [-121.9, 34.05, 97.4]], [[-125.4, 34.85, 98.4], [-148.6, 43.25, 96.7]]]
export const PLANK_HALF = 1.6
export const OVER: readonly V3[] = [[-148.6, 43.35, 96.7], [-150, 43.9, 93.6], [-150.4, 45.9, 88.2], [-150.6, 48, 84], [-151.2, 49.6, 81.6], [-152.8, 50.2, 80.4], [-155.4, 50.2, 80]]
/** All of it, from the yard to the bell. */
export const CLIMB: readonly V3[] = [...PLANKS[0]!, ...PLANKS[1]!, ...OVER.slice(1), [-157.6, ROOF.ridge + RIDGE, HOUSE.z - 0.8], [-163.4, ROOF.ridge + RIDGE, HOUSE.z - 0.8], [-166, ROOF.ridge + RIDGE, HOUSE.z + 0.5], [ROOF.west + 1, ROOF.ridge + RIDGE, HOUSE.z + 0.6]]
/** Where the bell hangs from: a little to the south, so that one sees it behind the cock; and how high it is. Its yoke lies along the ridge, on two forked posts. */
export const BELL: V3 = [ROOF.west + 1.7, ROOF.ridge + 5.9, HOUSE.z + 3.3]
export const BELL_SIZE = 2.8
/** Where the cock stands. */
export const COCK_AT = { x: -160.4, z: HOUSE.z - 0.9 } as const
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
/** What has been swept out at the western end: whoever goes on over the end of the ridge comes down in it. */
export const SWEPT = { x: -174.2, z: 81.5, rx: 7.6, rz: 8, high: 3.6 } as const
/** The straw before the house, through which one rides. */
export const STREWN = { x: -143, z: 103, rx: 8, rz: 5.5, high: 1.5 } as const

/** Under the house, where it is always dry: a trough hewn out of a trunk, and the grain that lies round it. */
export const TROUGH = { x: -143.4, z: 74.2, long: 5.2, half: 1.25, high: 1.9 } as const
export const BOWL: V3 = [-133.5, GROUND, 108.5]
/** In the middle of the bend before the ladder there is an eye (film.ts), and nobody runs through it. */
export const BEND: V3 = [-154.2, GROUND + 3.2, 108.4]
/** Hollows where they bathe in the dust. */
export const BATHS: readonly (readonly [x: number, z: number, r: number])[] = [[-128, 118, 6], [-170, 124, 5.2], [-156, 84, 4.6]]

/** Where each of the three sits down for the night; the chicks creep under the first one. */
export const ROOST: readonly (readonly [x: number, z: number])[] = [[-149.5, 112], [-143.5, 116.5], [-151.5, 119.5]]
/** The fence, once round everything: from the back of the house in the east by the south to the west, and through the nettles behind the house. */
export const FENCE: readonly (readonly [x: number, z: number])[] = [
  [-103, 63], [-98.5, 76], [-96.5, 90], [-97.5, 104], [-101, 117], [-109.4, 129.6], [-124, 140.4], [-135, 144.6], [-150, 146.4], [-165, 144], [-179, 137], [-190.5, 126.5], [-197.5, 113], [-199.5, 98], [-196, 83.5], [-187, 71], [-176, 63.6], [-163, 58.4], [-147, 56.6], [-130, 56.4], [-115, 58.2],
]
/** Which of its fields has the hole: between this post and the next one. */
export const TORN = 4
/** And which one is the gate: on the side from which one comes along the round, and looks in. */
export const GATE = 6
/** From the round to it, and a little way in. */
export const TO_GATE: readonly (readonly [x: number, z: number])[] = [[-118, 161], [-124.5, 153], [-129.3, 142.9], [-133, 134], [-135.5, 130]]
/** The way in: from the round through the hole, past the bale, and in under the little roof to where the grain is. */
export const WAY_IN: readonly (readonly [x: number, z: number])[] = [[-87, 141], [-97, 131.5], [-105.2, 123.3], [-113.5, 117.6], [-121.3, 108.6], [-127, 98], [-130.6, 88], [-135.5, 80.8]]

/** The way of the fright, from the trough to the bale: under the house and out at its front, through the straw, round to the right, up the ladder, in, round to the right again, along the perch, out. */
export const FLIGHT: readonly V3[] = [
  [-135.5, GROUND, 80.8], [-139.6, GROUND, 80.4], [-142.6, GROUND, 82.8], [-143.6, GROUND, 88], [-143.4, GROUND, 96], [-143.8, GROUND, 105], [-146, GROUND, 113.5], [-150.5, GROUND, 120], [-155.6, GROUND, 122.4], [-159.3, GROUND + 0.2, 121], LADDER[0], LADDER[1],
  [HATCH.x, HOUSE.floor + 0.1, 88.5], [-158.6, HOUSE.floor + 0.1, 84.2], [-156.2, HOUSE.floor + 0.2, 81.8], PERCH[0], PERCH[1], [LID.x1 - 0.4, LID.y1 + 0.5, WINDOW.z], [HEAP.x, GROUND + HEAP.high, HEAP.z],
]
