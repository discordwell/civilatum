import { besides } from '../path'
import { ROUND, SHORT, TO_WALL } from '../ways'
import { drift, type Flower, type Sown } from './sown'

// What somebody has composed along the round, between the places. Grass is what opens a view here and closes it again: for a while it stands like a wood on one side, then on the other, once it closes over one's head, and then there is nothing but short turf and the sky. Whatever is not in here grows as
// the land has it (grows.ts), and a place has the last word over both. All of it goes by metres along the round, as one goes out of the yard past the garden: right is outside, where the abyss is, left where the hut stands.

type Line = readonly (readonly [x: number, z: number])[]
const line = (from: number, to: number, right: number): Line => {
  const many = Math.max(1, Math.round((to - from) / 7))
  return Array.from({ length: many + 1 }, (_, i) => { const { x, z } = besides(ROUND, from + (i / many) * (to - from), right); return [x, z] as const })
}
const RIGHT = 1, LEFT = -1
/** High grass from the edge of the path on, so deep and so high. */
const stand = (from: number, to: number, side: -1 | 1, grass: number, deep = 9, off = 5.4): Sown => { const along = line(from, to, side * (off + deep / 2)); return { at: along[0]!, size: deep / 2, along, soft: 1.6, grass, thick: 1 } }
/** Short turf, and nothing that one could not look over. */
const open = (from: number, to: number, side: -1 | 1, deep = 26, grass = 0.55, flowers?: Sown['flowers'], off = 3): Sown => { const along = line(from, to, side * (off + deep / 2)); return { at: along[0]!, size: deep / 2, along, soft: 3, grass, thick: 1, flowers } }
/** A drift so far beside it. */
const by = (flower: Flower, s: number, right: number): Sown => { const { x, z } = besides(ROUND, s, right); return drift(flower, x, z) }

/** Where feet and hooves go nothing stands: a strip down its middle, here wider and there narrower. The other paths are narrower, and so is that. */
const bare = (points: Line, size: number): Sown[] => Array.from({ length: Math.ceil((points.length - 1) / 6) }, (_, i): Sown => { const along = points.slice(i * 6, i * 6 + 7); return { at: along[0]!, size, along, soft: 1.2, thick: 0, flowers: 0 } })
const PATHS: readonly Sown[] = [...bare(SHORT.points.filter((_, i) => i % 4 === 0).map(([x, , z]) => [x, z] as const), 2.7), ...bare(TO_WALL, 2.3)]
const TRODDEN: readonly Sown[] = Array.from({ length: Math.ceil(ROUND.long / 44) }, (_, i): Sown => { const along = line(i * 44 - 4, i * 44 + 48, 0.35 * Math.sin(i * 2.1)); return { at: along[0]!, size: 3.75 + 0.5 * Math.sin(i * 1.7), along, soft: 1.5, thick: 0, flowers: 0 } })

export const BETWEEN: readonly Sown[] = [
  // Out of the yard: a wall of grass on the outside, the gate in it, and round the corner the garden.
  stand(62, 96, RIGHT, 5.4, 10), open(66, 140, LEFT, 12, 0.6), stand(114, 148, RIGHT, 7, 11),
  // Up to the crest between two walls, so that nobody sees what is behind it.
  stand(152, 172, LEFT, 6.4, 10), stand(150, 170, RIGHT, 5.8, 9),
  // Into the sun: on one side it shines through a meadow as high as he is, on the other there is nothing any more.
  open(176, 296, RIGHT, 24, 0.5), stand(178, 244, LEFT, 2.6, 13, 4.8),
  open(246, 312, LEFT, 22, 0.6, 0.5), by('bellflower', 250, 15),
  // Where the rain stays.
  { ...stand(312, 344, LEFT, 4.6, 12), damp: 1 }, { ...open(306, 352, RIGHT, 14, 0.8), damp: 1 },
  stand(358, 398, RIGHT, 6.6, 10), open(352, 412, LEFT, 12, 0.7),
  // Up beside the brook one looks out over the water and leans against a green slope.
  stand(404, 470, LEFT, 7.6, 14), by('buttercup', 438, 13),
  { ...open(492, 540, LEFT, 16, 0.6), damp: 1 }, by('buttercup', 493, -13),
  open(540, 586, RIGHT, 14, 0.6), stand(546, 584, LEFT, 5.2, 9), open(588, 606, LEFT, 20, 0.6),
  // Here it closes over him; from the right, where the sun comes up, the light falls in through it.
  { ...stand(604, 668, LEFT, 11.8, 14, 2.6), closes: true }, { ...stand(604, 668, RIGHT, 9.6, 5, 2.6), closes: true }, open(600, 672, RIGHT, 16, 0.7, undefined, 8.4),
  // And lets him out: the hut below, the clouds behind it, and before him the high meadow.
  open(674, 742, LEFT, 30, 0.6, 0.7), open(676, 730, RIGHT, 14, 0.7),
  // Between ox and wood one sees how far down it goes.
  open(924, 1030, LEFT, 26, 0.6, 0.7), stand(926, 950, RIGHT, 6, 9),
  // Down. On the outside of every bend it is free, or nobody would dare.
  open(1036, 1116, RIGHT, 26, 0.55), stand(1040, 1072, LEFT, 3.4, 9, 4.9), open(1078, 1130, LEFT, 16, 0.6),
  stand(1126, 1146, LEFT, 5.4, 8), open(1118, 1190, RIGHT, 13, 0.7), stand(1158, 1184, LEFT, 6.2, 8, 5.8),
  open(1262, 1334, RIGHT, 22, 0.5), stand(1272, 1296, LEFT, 7.2, 12), stand(1304, 1336, LEFT, 5.6, 9),
  open(1338, 1378, LEFT, 16, 0.7),
  // Nothing but grass and wind.
  { ...stand(1384, 1452, LEFT, 3.2, 22, 4.6), flowers: 0.12 }, { ...open(1380, 1456, RIGHT, 22, 0.9), flowers: 0.12 },
  open(1456, 1522, LEFT, 15, 0.6), open(1462, 1530, RIGHT, 24, 0.7),
  // And between two walls again, back to where people live.
  stand(1532, 1562, RIGHT, 6, 9), stand(1540, 1570, LEFT, 5, 8),
  // Before the spring nothing stands that one could not look over: people and cows come there to drink.
  { ...open(494, 518, LEFT, 10, 0.5), flowers: 0 },
  ...TRODDEN, ...PATHS,
]
