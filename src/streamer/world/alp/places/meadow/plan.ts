import type { V3 } from '../../../types'

// Where everything on the high meadow is. x east, z south, metres; heights are the land's (alp/height.ts) but where it says so.

/** Its middle and half its size: ten metres more to the north than on the map, for the hill Greg leans on is his. */
export const FIELD = { x: -8, z: -200, rx: 98, rz: 60 } as const

/** Greg: the middle of his belly, and the way he looks, over the round and the hut into the sun. The hill behind him reaches up to his rump. */
export const GREG = { at: [-14, -215], yaw: -1.38 } as const
/** The spur of the hill that ends at his rump: from, to, and how high it is there. */
export const SPUR = { from: [10, -251, 89], to: [-16.6, -235.5, 91.4], flat: 3.6, wide: 15 } as const

/** The clearing of the clocks: its middle, half its length and width, and which way it runs: with the wind, into the sunrise. */
export const GLADE = { at: [-60, -163.5], half: [27, 11], way: [0.88, 0.475] } as const
/** The wind over the grass, as the painter has it (draw/alp/glsl.ts, `blown`). */
export const WIND: readonly [x: number, z: number] = [0.84, 0.54]
/** Where whoever has flown comes down: a haycock somebody has raked together. */
export const COCK: readonly [x: number, z: number] = [2, -142]

/** A rack hay hangs on to dry: the middle of its ridge, the way that runs, half its length, half its width at the ground, and how high it is over the land there. */
export interface Rack { id: string; at: readonly [x: number, z: number]; yaw: number; long: number; wide: number; high: number }
export const RACKS: readonly Rack[] = [
  { id: 'high', at: [43, -224], yaw: -0.785, long: 13, wide: 11.5, high: 21 },
  { id: 'near', at: [17, -212], yaw: -1.15, long: 9, wide: 8, high: 14.5 },
  { id: 'path', at: [60, -164], yaw: -0.2, long: 12, wide: 9.5, high: 17 },
  { id: 'low', at: [83, -156], yaw: 0.55, long: 10, wide: 8.5, high: 15.5 },
  { id: 'last', at: [52, -143], yaw: -0.05, long: 9.5, wide: 8, high: 14 },
]
/** The plank from the hill up to the ridge of the highest. */
export const PLANK: { from: V3; wide: number } = { from: [6.5, 89.2, -250.5], wide: 3 }

/** The rake: where its teeth are, and the way its handle lies. */
export const RAKE = { at: [38, -180.6], yaw: -0.1, long: 31 } as const
/** The post with the scythe. */
export const POST = { at: [17.5, -181.5], yaw: 2.5 } as const
/** The spring and its trough. */
export const SPRING = { at: [-91, -213.5], yaw: -0.5 } as const
/** Where the mole is. */
export const MOLE: readonly (readonly [x: number, z: number])[] = [[-2, -178], [6, -181.5], [2.5, -173]]
