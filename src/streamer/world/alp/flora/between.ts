import { besides } from '../path'
import { ROUND, SHORT, TO_WALL } from '../ways'
import { drift, high, mown, one, trodden, type Flower, type Sown } from './sown'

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
/** Flowers so far beside it. */
const by = (flower: Flower, s: number, right: number, r: number, many = 0.8): Sown => { const { x, z } = besides(ROUND, s, right); return drift(flower, x, z, r, many) }

/** A clock that he cannot miss: it stands right at the edge of the path. */
const clock = (s: number, right: number): Sown => { const { x, z } = besides(ROUND, s, right); return one('clock', x, z) }

/** Where feet and hooves go nothing stands: a strip down its middle, here wider and there narrower. The other paths are narrower, and so is that. */
const bare = (points: Line, size: number): Sown[] => Array.from({ length: Math.ceil((points.length - 1) / 6) }, (_, i): Sown => { const along = points.slice(i * 6, i * 6 + 7); return { at: along[0]!, size, along, soft: 1.2, thick: 0 } })
const PATHS: readonly Sown[] = [...bare(SHORT.points.filter((_, i) => i % 4 === 0).map(([x, , z]) => [x, z] as const), 2.7), ...bare(TO_WALL, 2.3)]
const TRODDEN: readonly Sown[] = Array.from({ length: Math.ceil(ROUND.long / 44) }, (_, i): Sown => { const along = line(i * 44 - 4, i * 44 + 48, 0.35 * Math.sin(i * 2.1)); return { at: along[0]!, size: 3.75 + 0.5 * Math.sin(i * 1.7), along, soft: 1.5, thick: 0 } })

export const BETWEEN: readonly Sown[] = [
  // What grows in each place until somebody builds it and says it better.
  mown(-6, 100, 58, 38), trodden(0, 96, 46, 14),
  high(-8, -214, [92, 30], 7), high(-20, -170, [70, 16], 5.6), drift('sorrel', -40, -206, 26, 0.6), drift('yarrow', 30, -212, 22, 0.55), drift('buttercup', -8, -176, 24, 0.6), drift('clock', -36, -187, 12, 0.6), drift('bellflower', 48, -180, 16, 0.5),
  mown(-190, -26, 44), trodden(-152, 100, 40, 32), mown(158, 98, 46, 34), drift('poppy', 118, 128, 16, 0.6), drift('cornflower', 134, 142, 15, 0.55), drift('daisy', 150, 120, 26, 0.6),
  { at: [0, 200], size: [70, 34], grass: 0.6, thick: 0.9 }, drift('aster', -22, 206, 18, 0.7), drift('aster', 30, 212, 14, 0.7), drift('bellflower', 6, 214, 12, 0.6),
  { at: [-204, -216], size: 80, soft: 20, grass: 0.45, thick: 0.45, damp: 0.9, flowers: 0.1 },
  // Out of the yard: a wall of grass on the outside, the gate in it, and round the corner the garden.
  stand(62, 96, RIGHT, 5.4, 10), open(66, 140, LEFT, 12, 0.6), stand(114, 148, RIGHT, 7, 11), by('yarrow', 120, 7, 6, 0.6), by('daisy', 88, -8, 7), by('buttercup', 82, 7, 5, 0.75), clock(90, -5), clock(93, -5.7), clock(129, 5.2),
  // Up to the crest between two walls, so that nobody sees what is behind it.
  stand(152, 172, LEFT, 6.4, 10), stand(150, 170, RIGHT, 5.8, 9), by('sorrel', 160, 8, 7, 0.7),
  // Into the sun: on one side it shines through a meadow as high as he is, on the other there is nothing any more.
  open(176, 296, RIGHT, 24, 0.5, { aster: 0.5, daisy: 0.12, clover: 0.2 }), { ...stand(178, 244, LEFT, 2.6, 13, 4.8), flowers: { clock: 0.5, buttercup: 0.3, sorrel: 0.25 } },
  by('clock', 196, -7, 6, 1), by('clock', 226, -8, 7, 1), by('bellflower', 214, 7, 5, 0.7), by('aster', 238, 9, 6, 0.9), by('poppy', 206, -13, 6, 0.6), clock(186, -5), clock(189, -5.8), clock(217, -5.1),
  open(246, 312, LEFT, 22, 0.6, 0.5), by('daisy', 268, -9, 9, 0.9),
  // Where the rain stays.
  { ...stand(312, 344, LEFT, 4.6, 12), damp: 1 }, { ...open(306, 352, RIGHT, 14, 0.8), damp: 1 }, by('buttercup', 318, 8, 9, 1), by('buttercup', 340, -7, 8, 0.9), by('sorrel', 332, -13, 7, 0.6),
  stand(358, 398, RIGHT, 6.6, 10), open(352, 412, LEFT, 12, 0.7), by('cornflower', 380, 8, 7, 0.7), by('poppy', 392, 7, 6, 0.8),
  // Up beside the brook one looks out over the water and leans against a green slope.
  stand(404, 470, LEFT, 7.6, 14), by('bellflower', 440, -8, 8, 0.6), by('yarrow', 458, -8, 6, 0.6),
  { ...open(492, 540, LEFT, 16, 0.6), damp: 1 }, by('buttercup', 520, -9, 7, 0.9), by('clover', 536, -7, 6, 0.8),
  open(540, 586, RIGHT, 14, 0.6), stand(546, 584, LEFT, 5.2, 9), by('poppy', 566, -9, 8, 0.9), by('cornflower', 556, -8, 7, 0.7), by('daisy', 574, 9, 8, 0.9), open(588, 606, LEFT, 20, 0.6),
  // Here it closes over him; from the right, where the sun comes up, the light falls in through it.
  stand(604, 668, LEFT, 11.8, 14, 2.6), stand(604, 668, RIGHT, 9.6, 5, 2.6), open(600, 672, RIGHT, 16, 0.7, undefined, 8.4),
  // And lets him out: the hut below, the clouds behind it, and before him the high meadow.
  open(674, 742, LEFT, 30, 0.6, 0.7), open(676, 730, RIGHT, 14, 0.7), by('daisy', 690, -9, 9), by('clover', 706, 8, 7), by('aster', 722, -10, 8, 0.7),
  // Between ox and wood one sees how far down it goes.
  open(924, 1030, LEFT, 26, 0.6, 0.7), stand(926, 950, RIGHT, 6, 9), by('yarrow', 936, 8, 6, 0.7), by('bellflower', 948, -8, 6, 0.6),
  // Down. On the outside of every bend it is free, or nobody would dare.
  open(1036, 1116, RIGHT, 26, 0.55, { aster: 0.5, bellflower: 0.3, daisy: 0.3 }), stand(1040, 1072, LEFT, 3.4, 9, 4.9), by('aster', 1064, 9, 8, 0.9), open(1078, 1130, LEFT, 16, 0.6), by('daisy', 1100, -9, 7, 0.9),
  stand(1126, 1146, LEFT, 5.4, 8), open(1118, 1190, RIGHT, 13, 0.7), stand(1158, 1184, LEFT, 6.2, 8, 5.8), by('poppy', 1168, 9, 8, 0.8), by('sorrel', 1140, -8, 7, 0.7),
  open(1262, 1334, RIGHT, 22, 0.5, { aster: 0.4, clover: 0.3 }), stand(1272, 1296, LEFT, 7.2, 12), stand(1304, 1336, LEFT, 5.6, 9), by('cornflower', 1286, -8, 8, 0.8), by('poppy', 1318, -8, 7, 0.9),
  open(1338, 1378, LEFT, 16, 0.7), by('clock', 1352, 8, 7, 1), by('buttercup', 1364, -8, 8, 0.7),
  // Nothing but grass and wind.
  { ...stand(1384, 1452, LEFT, 3.2, 22, 4.6), flowers: 0.12 }, { ...open(1380, 1456, RIGHT, 22, 0.9), flowers: 0.12 },
  open(1456, 1522, LEFT, 15, 0.6), open(1462, 1520, RIGHT, 24, 0.7), by('clover', 1476, -8, 8), by('yarrow', 1494, 9, 7, 0.7), by('plantain', 1508, 8, 6, 0.8),
  // And between two walls again, back to where people live.
  stand(1532, 1562, RIGHT, 6, 9), stand(1540, 1570, LEFT, 5, 8), by('poppy', 1548, 8, 7, 0.8), by('daisy', 1574, -8, 8, 0.9),
  ...TRODDEN, ...PATHS,
]
