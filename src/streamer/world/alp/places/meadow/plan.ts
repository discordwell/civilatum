import type { V3 } from '../../../types'

// Where everything on the high meadow is. x east, z south, metres; heights are the land's (alp/height.ts) but where it says so.

/** Its middle and half its size: ten metres more to the north than on the map, for the hill Greg leans on is his. */
export const FIELD = { x: -8, z: -200, rx: 98, rz: 60 } as const

/** Greg: the middle of his belly, and the way he looks, over the round and the hut into the sun. The hill behind him reaches up to his rump. */
export const GREG = { at: [-14, -215], yaw: -1.38 } as const
/** The spur of the hill that ends at his rump: from, to, and how high it is there. */
export const SPUR = { from: [-21.6, -252, 88.6], to: [-17.2, -230.5, 92.3], flat: 3.4, wide: 14 } as const

/** The clearing of the clocks: its middle, half its length and width, and which way it runs: with the wind, into the sunrise. */
export const GLADE = { at: [-58, -158], half: [27, 11], way: [0.88, 0.475] } as const
/** The wind over the grass, as the painter has it (draw/alp/glsl.ts, `blown`). */
export const WIND: readonly [x: number, z: number] = [0.84, 0.54]
/** Where whoever has flown comes down, right before Greg's eyes: a haycock somebody has raked together. And the point he is drawn towards on the way: out over the slope with the wind, and round. */
export const COCK: readonly [x: number, z: number] = [11, -163]
export const OVER: readonly [x: number, z: number] = [-16, -131]

/** A rack hay hangs on to dry: the middle of its ridge, the way that runs, half its length, half its width at the ground, and how high it is over the land there. */
export interface Rack { id: string; at: readonly [x: number, z: number]; yaw: number; long: number; wide: number; high: number }
export const RACKS: readonly Rack[] = [
  { id: 'high', at: [35, -223], yaw: -0.785, long: 13, wide: 10.6, high: 17.4 },
  { id: 'near', at: [18.5, -203.5], yaw: -0.12, long: 8.5, wide: 7, high: 12.5 },
  { id: 'path', at: [60, -164], yaw: -0.2, long: 12, wide: 9.5, high: 17 },
  { id: 'low', at: [83, -156], yaw: 0.55, long: 10, wide: 8.5, high: 15.5 },
  { id: 'last', at: [52, -143], yaw: -0.05, long: 9.5, wide: 8, high: 14 },
]
/** The plank from the hill up to the ridge of the highest. */
export const PLANK = { from: [3.4, -251.2], wide: 1.62 } as const
/** The hay somebody has let slide down from its other end, and how he goes down it: x, metres over the land, z. The last of it lies on the round. */
export const CHUTE: readonly V3[] = [[42.6, 0, -215.4], [44.6, 0, -213.2], [47.6, 12.6, -209], [50.8, 6.4, -204], [54.6, 2.3, -198.8], [60.5, 0.55, -194], [68, 0.12, -191]]

/** The rake: where its teeth are, and the way its handle lies. */
export const RAKE = { at: [38, -180.6], yaw: -0.1, long: 31 } as const
/** The post with the scythe. */
export const POST = { at: [19.5, -176], yaw: 2.5 } as const
/** The spring and its trough. */
export const SPRING = { at: [-91, -213.5], yaw: -0.5 } as const
/** Where the mole is. The second hill is where the rake's handle comes down when it goes all the way over. */
export const MOLE: readonly (readonly [x: number, z: number])[] = [[1, -177.5], [7.3, -183.7], [-3, -170.5]]
