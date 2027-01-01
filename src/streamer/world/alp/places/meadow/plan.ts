import type { V3 } from '../../../types'
import { land } from '../../height'

// Where everything on the high meadow is. x east, z south, metres; heights are the land's (alp/height.ts) but where it says so.

/** Its middle and half its size: ten metres more to the north than on the map, for the hill Greg leans on. */
export const FIELD = { x: -8, z: -200, rx: 98, rz: 60 } as const

/** Greg: the middle of his belly, and the way he looks, over the round and the hut into the sun. From the round one has him from the side, his back in one line with the peaks behind him; the hill he leans on is as high as his rump. */
const [GX, GZ] = [-14, -215]
export const GREG: { at: V3; yaw: number } = { at: [GX, land(GX, GZ), GZ], yaw: -1.38 }

/** The clearing of the clocks: its middle, half its length and width, and which way it runs: with the wind, into the sunrise. */
export const GLADE = { at: [-58, -158], half: [27, 11], way: [0.88, 0.475] } as const
/** The wind over the grass, as the painter has it (draw/alp/glsl.ts, `blown`). */
export const WIND: readonly [x: number, z: number] = [0.84, 0.54]
/** Where whoever has flown comes down, right before Greg's eyes: a haycock somebody has raked together. And the point he is drawn towards on the way: out over the slope with the wind, and round. */
export const COCK: readonly [x: number, z: number] = [11, -163]
export const OVER: readonly [x: number, z: number] = [-16, -131]

/** A rack hay hangs on to dry: the middle of its ridge, the way that runs, half its length, half its width at the ground, and how high it is over the land there. */
export interface Rack { id: string; at: readonly [x: number, z: number]; yaw: number; long: number; wide: number; high: number; /** He rides along its ridge: no pole sticks out of it there. */ ridden?: true; /** So much of its length is empty, at its far end: one sees its poles. */ bare?: number }
export const RACKS: readonly Rack[] = [
  { id: 'high', at: [35, -223], yaw: -0.785, long: 13, wide: 10.6, high: 17.4, ridden: true },
  { id: 'near', at: [16, -207.6], yaw: -0.12, long: 8, wide: 6.2, high: 12 },
  { id: 'path', at: [60, -164], yaw: -0.2, long: 12, wide: 9.5, high: 17 },
  { id: 'low', at: [83, -156], yaw: 0.55, long: 10, wide: 8.5, high: 15.5, bare: 0.12 },
  { id: 'last', at: [52, -143], yaw: -0.05, long: 9.5, wide: 8, high: 14, bare: 0.42 },
]
/** The plank from the hill up to the ridge of the highest. */
export const PLANK = { from: [3.4, -251.2], wide: 1.62 } as const
/** The hay somebody has let slide down from its other end, and how he goes down it: x, metres over the land, z. The last of it lies on the round. */
export const CHUTE: readonly V3[] = [[42.6, 0, -215.4], [44.6, 0, -213.2], [47.6, 12.6, -209], [50.8, 6.4, -204], [54.6, 2.3, -198.8], [60.5, 0.55, -194], [68, 0.12, -191]]

/** The rake: where its teeth are, and the way its handle lies. */
export const RAKE = { at: [46.5, -180.2], yaw: -0.1, long: 31 } as const
/** The post with the scythe. */
export const POST = { at: [19.5, -176], yaw: 2.5 } as const
/** The spring and its trough. */
export const SPRING = { at: [-99.5, -211.5], yaw: -0.35 } as const
/** Where the mole is. The second hill is where the rake's handle comes down when it goes all the way over. */
export const MOLE: readonly (readonly [x: number, z: number])[] = [[2.6, -177.5], [15.7, -183.4], [12.5, -174.5]]
