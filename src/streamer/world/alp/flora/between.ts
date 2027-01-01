import { besides } from '../path'
import { ROUND, SHORT, TO_WALL } from '../ways'
import { edge } from '../height'
import { band, few, field, type Flower, type Sown } from './sown'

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
const open = (from: number, to: number, side: -1 | 1, deep = 26, grass = 0.55, off = 3): Sown => { const along = line(from, to, side * (off + deep / 2)); return { at: along[0]!, size: deep / 2, along, soft: 3, grass, thick: 1 } }
/** A field along it, from so many metres beside it on, so deep. */
const along = (flower: Flower, from: number, to: number, right: number, deep: number, flowers?: number): Sown => band(flower, line(from, to, right + Math.sign(right) * (deep / 2)), deep / 2, flowers)
/** Three of them right at the edge of the path: now and then, where a field is beside it, large soft ones pass the lens in a lower corner (draw/alp/bloom.ts keeps them low there). */
const passes = (flower: Flower, side: -1 | 1, ...at: readonly number[]): Sown[] => at.flatMap((s) => { const { x, z } = besides(ROUND, s, side * 5.9); return few(flower, x, z, 3) })
/** A field along the rim of the alp, before the clouds, from one direction to the other: degrees from the east over the south. So deep, and its middle so far from the edge. */
const rim = (flower: Flower, from: number, to: number, deep: number, inland = deep / 2 + 1): Sown => band(flower, Array.from({ length: Math.ceil((to - from) / 2) + 1 }, (_, i) => {
  const a = (Math.min(to, from + i * 2) * Math.PI) / 180
  let r = 260
  for (let k = 0; k < 9; k++) r += edge(Math.cos(a) * r, Math.sin(a) * r) - inland
  return [Math.cos(a) * r, Math.sin(a) * r] as const
}), deep / 2, 1.7)

/** Where feet and hooves go nothing stands: a strip down its middle, here wider and there narrower. The other paths are narrower, and so is that. */
const bare = (points: Line, size: number): Sown[] => Array.from({ length: Math.ceil((points.length - 1) / 6) }, (_, i): Sown => { const along = points.slice(i * 6, i * 6 + 7); return { at: along[0]!, size, along, soft: 1.2, thick: 0, flowers: 0 } })
const PATHS: readonly Sown[] = [...bare(SHORT.points.filter((_, i) => i % 4 === 0).map(([x, , z]) => [x, z] as const), 2.7), ...bare(TO_WALL, 2.3)]
const TRODDEN: readonly Sown[] = Array.from({ length: Math.ceil(ROUND.long / 44) }, (_, i): Sown => { const along = line(i * 44 - 4, i * 44 + 48, 0.35 * Math.sin(i * 2.1)); return { at: along[0]!, size: 3.75 + 0.5 * Math.sin(i * 1.7), along, soft: 1.5, thick: 0, flowers: 0 } })

export const BETWEEN: readonly Sown[] = [
  // The slope between tree and hut is white from the hens up to the sky line.
  field('daisy', -124, -28, [44, 66], 0.8, 10), field('daisy', -190, 30, [46, 24], 1, 8),
  // And where the tunnel lets him out, down towards the hut; and once more below the wood, before it goes down.
  field('daisy', 90, -154, [40, 22], 1.3, 8), along('daisy', 1078, 1126, 9, 15, 1.3),
  // White too on the sunny side of the hut, where the short way goes down.
  field('daisy', 84, 28, [13, 27], 1.2, 5),
  // And some of the yellow of the brook has come over the path.
  along('buttercup', 496, 548, 4, 13, 1.3),
  // Up the climb it had been path and grass and nothing else for eight seconds: three loose drifts, one after the other, now on this side and now on that (an art director, 2027-01-01).
  along('daisy', 514, 530, -3, 14, 1.5), along('daisy', 549, 571, 3, 14, 1.4), along('daisy', 584, 604, -3, 13, 1.5),
  // All along the rim it is blue.
  rim('bellflower', 28, 62, 15), rim('bellflower', 112, 200, 12),
  // Out of the yard: a wall of grass on the outside, the gate in it, and round the corner the garden.
  stand(62, 96, RIGHT, 5.4, 10), open(66, 140, LEFT, 12, 0.6), stand(114, 148, RIGHT, 7, 11),
  // Up to the crest between two walls, so that nobody sees what is behind it.
  stand(152, 172, LEFT, 6.4, 10), stand(150, 170, RIGHT, 5.8, 9),
  // Into the sun: on one side it shines through a meadow as high as he is, on the other there is nothing any more.
  open(176, 296, RIGHT, 24, 0.5), stand(178, 244, LEFT, 2.6, 13, 4.8),
  open(246, 312, LEFT, 22, 0.6),
  // Where the rain stays.
  { ...stand(312, 344, LEFT, 4.6, 12), damp: 1 }, { ...open(306, 352, RIGHT, 14, 0.8), damp: 1 },
  stand(358, 398, RIGHT, 6.6, 10), open(352, 412, LEFT, 12, 0.7),
  // Up beside the brook one looks out over the water and leans against a green slope.
  stand(404, 470, LEFT, 7.6, 14),
  { ...open(492, 540, LEFT, 16, 0.6), damp: 1 },
  open(540, 586, RIGHT, 14, 0.6), stand(546, 584, LEFT, 5.2, 9), open(588, 606, LEFT, 20, 0.6),
  // Here it closes over him; from the right, where the sun comes up, the light falls in through it. Beside the path it is lower than the stalks that bow over it (places/alp/bower.ts), or one sees no arch for grass.
  { ...stand(604, 668, LEFT, 9, 14, 2.6), closes: true }, { ...stand(604, 668, LEFT, 4.6, 4.6, 2.6), closes: true }, { ...stand(604, 668, RIGHT, 4.2, 5, 2.6), closes: true }, open(600, 672, RIGHT, 16, 0.7, 8.4),
  // And lets him out: the hut below, the clouds behind it, and before him the high meadow.
  open(674, 742, LEFT, 30, 0.6), open(676, 730, RIGHT, 14, 0.7),
  // Between ox and wood one sees how far down it goes.
  open(924, 1030, LEFT, 26, 0.6), stand(926, 950, RIGHT, 6, 9),
  // Down. On the outside of every bend it is free, or nobody would dare.
  open(1036, 1116, RIGHT, 26, 0.55), stand(1040, 1072, LEFT, 3.4, 9, 4.9), open(1078, 1130, LEFT, 16, 0.6),
  stand(1126, 1146, LEFT, 5.4, 8), open(1118, 1190, RIGHT, 13, 0.7), stand(1158, 1184, LEFT, 6.2, 8, 5.8),
  open(1262, 1334, RIGHT, 22, 0.5), stand(1272, 1296, LEFT, 7.2, 12), stand(1304, 1336, LEFT, 5.6, 9),
  open(1338, 1378, LEFT, 16, 0.7),
  // Nothing but grass and wind.
  stand(1384, 1452, LEFT, 3.2, 22, 4.6), { ...open(1380, 1456, RIGHT, 22, 0.9), flowers: 0 },
  open(1456, 1522, LEFT, 15, 0.6), open(1462, 1530, RIGHT, 24, 0.7),
  // And between two walls again, back to where people live.
  stand(1532, 1562, RIGHT, 6, 9), stand(1540, 1570, LEFT, 5, 8),
  // Before the spring nothing stands that one could not look over: people and cows come there to drink.
  { ...open(494, 518, LEFT, 10, 0.5), flowers: 0 },
  ...TRODDEN, ...PATHS,
  // White comes down to the path under the tree.
  along('daisy', 1188, 1268, -4, 17, 1.6),
  ...passes('bellflower', RIGHT, 236, 806), ...passes('buttercup', RIGHT, 478), ...passes('daisy', LEFT, 726, 1246), ...passes('daisy', RIGHT, 1096),
]
