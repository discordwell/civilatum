// What grows on the alp, and how somebody who builds a place says it: `flora` in the place, a list of these. Whatever nobody says is worked out from the land (grows.ts).

/** All that flowers up here. */
export const FLOWERS = ['daisy', 'clock', 'buttercup', 'bellflower', 'poppy', 'gentian', 'edelweiss'] as const
export type Flower = (typeof FLOWERS)[number]

/**
 * One piece of the land and what grows there. The later one in the list has the last word, and a place's list the last word over the land's own; what it does not name stays as it was.
 *   flora: [mown(0, 100, 70, 40), high(158, 60, 14, 7), field('poppy', 120, 90, [30, 8]), nothing(10, 96, 6)]
 */
export interface Sown {
  /** Only this: one of them, exactly at `at`, also where nothing else grows. */
  one?: Flower
  /** Its middle, and half its size: one number is round, two are a rectangle, turned by `yaw`. */
  at: readonly [x: number, z: number]
  size: number | readonly [x: number, z: number]
  yaw?: number
  /** Two numbers are an oval, and not a rectangle. */
  oval?: true
  /** Or a strip: a line of points, as wide to each side as `size` says. */
  along?: readonly (readonly [x: number, z: number])[]
  /** Within that, as much of it at each point as this says, 0 to 1: along the edge of the snow (places/rocks). */
  by?: (ground: (x: number, z: number) => number) => (x: number, z: number) => number
  /** It has the last word over every place: somebody stands there and has to be seen (alp/game.ts). */
  last?: true
  /** Metres over which it begins, inwards. 3 left out. */
  soft?: number
  /** How high the grass stands, in metres: 0 none, 0.6 mown, 1.2 let go for a week, 4 to 9 high. */
  grass?: number
  /** It stands as high as that right up to the path, and over it: one rides through. Everywhere else the path is open (grows.ts, `VERGE`). */
  closes?: true
  /** How dense it is, 0 bare earth to 1. */
  thick?: number
  /** 0 parched to 1 wet: how green it is, how much moss. */
  damp?: number
  /** All of it full of this one: a field. How far it goes `soft` says, and how thick it is `flowers`: 1 as thick as they can stand, here thicker and there thinner; 1.6 and there are no gaps. A later field takes the place of an earlier one. */
  field?: Flower
  /** Without `field`: how much of the fields said before this stands here, 0 nothing of them. What is in no field does not flower. */
  flowers?: number
}

type Size = Sown['size']
const sized = (rx: number, rz?: number): Size => (rz === undefined ? rx : [rx, rz])
/** Here somebody has mown. */
export const mown = (x: number, z: number, rx: number, rz?: number): Sown => ({ at: [x, z], size: sized(rx, rz), grass: 0.6, thick: 1 })
/** Here nobody has. */
export const high = (x: number, z: number, r: Size, grass = 6): Sown => ({ at: [x, z], size: r, grass, thick: 1 })
/** Here feet go: earth, and what stands that. */
export const trodden = (x: number, z: number, rx: number, rz?: number): Sown => ({ at: [x, z], size: sized(rx, rz), grass: 0.4, thick: 0.3, flowers: 0 })
/** Here nothing grows at all: a floor, a bed somebody has dug. */
export const nothing = (x: number, z: number, rx: number, rz?: number): Sown => ({ at: [x, z], size: sized(rx, rz), grass: 0, thick: 0, flowers: 0, soft: 1 })
/** What is tall does not stand on a lawn: among its stalks the turf is let go; and where the snow has pressed it down it is lower than a gentian. */
const AMONG: Partial<Record<Flower, Partial<Sown>>> = { bellflower: { grass: 1.15 }, buttercup: { grass: 1.2 }, poppy: { grass: 1.2 }, gentian: { grass: 0.3 } }
/** Here boards lie, along a line and so wide to each side: no blade comes up through them, nor right beside them. */
export const boards = (along: readonly (readonly [x: number, z: number])[], half: number): Sown => ({ at: along[0]!, along, size: half + 0.9, soft: 0.9, grass: 0, thick: 0, flowers: 0 })
/** Here this one flowers as far as one sees, and nothing else. */
export const field = (flower: Flower, x: number, z: number, size: Size, flowers = 1.3, soft = 6): Sown => ({ field: flower, at: [x, z], size, oval: true, flowers, soft, ...AMONG[flower] })
/** And here along a line, so wide to each side. */
export const band = (flower: Flower, along: readonly (readonly [x: number, z: number])[], size: number, flowers = 1.3, soft = 5): Sown => ({ field: flower, at: along[0]!, along, size, flowers, soft, ...AMONG[flower] })

/** A handful of them round a point, each exactly where it is: for a lower corner of a picture somebody has composed. */
export const few = (flower: Flower, x: number, z: number, many = 4): Sown[] => Array.from({ length: many }, (_, i) => one(flower, x + 0.62 * Math.sqrt(i) * Math.cos(i * 2.4 + x), z + 0.62 * Math.sqrt(i) * Math.sin(i * 2.4 + x)))

/** Here stands one, and whoever comes this way comes past it: a clock in the middle of a path. */
export const one = (flower: Flower, x: number, z: number): Sown => ({ one: flower, at: [x, z], size: 0 })

/** Four numbers for each point of the land: how high the grass is (of MOST metres), how dense, how damp, how far beside the nearest path (NEAR metres on it to FAR beside it). */
export const MOST = 12, NEAR = 3, FAR = 13
/** Metres on a side of a square of the map: so much of what stands there is looked for, and drawn, at once. */
export const YARD = 16
export const keyOf = (i: number, j: number): number => (i + 512) * 1024 + j + 512
/** What grows on a map: those four for each point of its land (Land.side by Land.side); what colour its fields have from afar there, times how full of it it is, and that; and where each flower stands, by square (`keyOf`) and by kind, as stands.ts has its plants. */
export interface Flora { layers: Uint8Array; afar: Uint8Array; flowers: ReadonlyMap<number, readonly (readonly number[])[]> }
