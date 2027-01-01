// What grows on the alp, and how somebody who builds a place says it: `flora` in the place, a list of these. Whatever nobody says is worked out from the land (grows.ts).

/** The twelve that everybody knows, in the order in which the painter keeps them (four to a layer); and the four that grow only where it is highest, and only where a place says so (places/rocks). */
export const FLOWERS = ['daisy', 'clover', 'dandelion', 'clock', 'buttercup', 'bellflower', 'yarrow', 'plantain', 'poppy', 'cornflower', 'sorrel', 'aster', 'gentian', 'edelweiss', 'campion', 'houseleek'] as const
export type Flower = (typeof FLOWERS)[number]

/**
 * One piece of the land and what grows there. The later one in the list has the last word, and a place's list the last word over the land's own; what it does not name stays as it was.
 *   flora: [mown(0, 100, 70, 40), high(158, 60, 14, 7), drift('poppy', 120, 90, 12), nothing(10, 96, 6)]
 */
export interface Sown {
  /** Only this: one of them, exactly at `at`, also where nothing else grows. */
  one?: Flower
  /** Its middle, and half its size: one number is round, two are a rectangle, turned by `yaw`. */
  at: readonly [x: number, z: number]
  size: number | readonly [x: number, z: number]
  yaw?: number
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
  /** How dense it is, 0 bare earth to 1. */
  thick?: number
  /** 0 parched to 1 wet: how green it is, how much moss. */
  damp?: number
  /** How many of each, 0 none to 1 as many as there can be. A number alone is all of them, times so much. */
  flowers?: number | Partial<Record<Flower, number>>
}

type Size = Sown['size']
const sized = (rx: number, rz?: number): Size => (rz === undefined ? rx : [rx, rz])
/** Here somebody has mown: only what keeps its head down, or grows again in a week, stands in it. */
export const mown = (x: number, z: number, rx: number, rz?: number): Sown => ({ at: [x, z], size: sized(rx, rz), grass: 0.6, thick: 1, flowers: { buttercup: 0, bellflower: 0, yarrow: 0, poppy: 0, cornflower: 0, sorrel: 0 } })
/** Here nobody has. */
export const high = (x: number, z: number, r: Size, grass = 6): Sown => ({ at: [x, z], size: r, grass, thick: 1 })
/** Here feet go: earth, and what stands that. */
export const trodden = (x: number, z: number, rx: number, rz?: number): Sown => ({ at: [x, z], size: sized(rx, rz), grass: 0.4, thick: 0.3, flowers: 0.3 })
/** Here nothing grows at all: a floor, a bed somebody has dug. */
export const nothing = (x: number, z: number, rx: number, rz?: number): Sown => ({ at: [x, z], size: sized(rx, rz), grass: 0, thick: 0, flowers: 0, soft: 1 })
/** Here grow these: densest in the middle, and thinning out. */
export const drift = (flower: Flower, x: number, z: number, r: number, many = 1): Sown => ({ at: [x, z], size: r, soft: r * 0.8, flowers: { [flower]: many } })

/** Here stands one, and whoever comes this way comes past it: a clock in the middle of a path. */
export const one = (flower: Flower, x: number, z: number): Sown => ({ one: flower, at: [x, z], size: 0 })

/** Layers of four numbers for each point of the land. The first: how high the grass is (of MOST metres), how dense, how damp, how far beside the nearest path (NEAR metres on it to FAR beside it). The others: FLOWERS, four to each. */
export const LAYERS = 1 + FLOWERS.length / 4
export const MOST = 12, NEAR = 3, FAR = 13
/** What grows on a map, for each point of its land (Land.side by Land.side), layer after layer. */
export interface Flora { layers: Uint8Array }
