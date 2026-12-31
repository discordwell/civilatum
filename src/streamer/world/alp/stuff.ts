import { STUFF } from '../types'

/**
 * What things on the alp are made of: the last number of a corner, as STUFF is on the island (types.ts). The names stand; how each of them looks is the painter's affair (draw/surface.ts under AS_ALP), and until it has a look of its own it has the
 * island's nearest one (LIKE). They begin at 50, where the island has what keeps its colour in a grey plan (draw/kept.ts): there are no plans here, so nothing of the alp calls `kept`, `uncut` or `boards`, and nothing of the island uses these.
 */
export const ALP = {
  /** Timber that has stood in the sun for a hundred years: silver grey, cracks along it, honey under the eaves. Sawn boards. And where it was cut: rings, light. */
  beam: 50, board: 51, cut: 52,
  /** Split larch shingles of a roof, one over the other, grey, moss in the shade. */
  shingle: 53,
  bark: 54,
  /** Living rock with lichen on it; stones laid on one another; flagstones, worn smooth where people walk. */
  rock: 55, wall: 56, flag: 57,
  soil: 58, moss: 59,
  /** Hay and straw. */
  straw: 60,
  /** Thin, and the sun comes through: petals; leaves, with their veins. Stalks are round and full of juice. */
  petal: 61, leaf: 62, stalk: 63,
  /** The skin of a mushroom, of a fruit, of a pumpkin: smooth, with a little wax on it. */
  skin: 64,
  brass: 65, iron: 66,
  /** Milk cans and buckets: grey, dented, rubbed bright. */
  tin: 67,
  rope: 68,
  /** Fleece, felt, whatever is knitted. */
  wool: 69,
  feather: 70,
  /** Short hair that lies flat, as an ox has it; and long soft fur, as a cat has it. */
  hide: 71, fur: 72,
  /** Horn, hoof, beak and claw. */
  horn: 73,
  /** An eye: wet, and the sky is in it. */
  eye: 74,
  snow: 75, ice: 76,
  /** The house of a snail, an egg. */
  shell: 77,
  /** Flower pots and tiles. */
  clay: 78,
  glass: 79,
  /** A drop: one sees through it, upside down. */
  dew: 80,
  /** A flame, and what is lit from inside. */
  glow: 81,
  /** The scales of a spruce, and the moss on them: only on what alp/places/wood/bark.ts makes, for where a corner lies stands in its paint. */
  spruce: 82,
  /** The flesh and the skin of a mushroom; the leaves under its cap (blue in their paint is how near the rim they are); and the inside of a log that has been lying there for forty years (alp/places/wood/log.ts). */
  fungus: 83, gill: 84, rot: 85,
  /** The wood cutter's (alp/places/wood/cutter.ts): the end of a trunk with its rings (in the paint: where on it, and how large it is), wood that was split or planed along its grain, sawdust, and a drop of resin with the sun in it. */
  sawn: 86, split: 87, dust: 88, resin: 89,
  /** The soft needles of a larch. */
  tuft: 90,
} as const
export type AlpStuff = keyof typeof ALP

/** What each is painted as as long as nobody has given it a look of its own. */
export const LIKE: Readonly<Record<AlpStuff, number>> = {
  beam: STUFF.wood, board: STUFF.wood, cut: STUFF.wood, shingle: STUFF.wood, bark: STUFF.wood, rock: STUFF.stone, wall: STUFF.stone, flag: STUFF.stone, soil: STUFF.dirt, moss: STUFF.leaves, straw: STUFF.cloth,
  petal: STUFF.leaves, leaf: STUFF.leaves, stalk: STUFF.leaves, skin: STUFF.gloss, brass: STUFF.metal, iron: STUFF.metal, tin: STUFF.metal, rope: STUFF.cloth, wool: STUFF.fur, feather: STUFF.fur, hide: STUFF.fur, fur: STUFF.fur,
  horn: STUFF.gloss, eye: STUFF.gloss, snow: STUFF.matt, ice: STUFF.gloss, shell: STUFF.gloss, clay: STUFF.matt, glass: STUFF.glass, dew: STUFF.gloss, glow: STUFF.glow, spruce: STUFF.wood, fungus: STUFF.gloss, gill: STUFF.leaves, rot: STUFF.wood, sawn: STUFF.wood, split: STUFF.wood, dust: STUFF.sand, resin: STUFF.gloss, tuft: STUFF.leaves,
}
