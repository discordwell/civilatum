import { blots, hash, mix, rise } from '../../land/noise'
import type { World } from '../../types'
import { KINDS } from './plants'
import { FLOWERS, keyOf, MOST, YARD, type Flora, type Flower, type Sown } from './sown'

// Where each flower stands. In drifts, ten to twenty of one kind, and between two drifts is grass: a dozen kinds all over the land had been a dozen things to look at in every picture, and none of them was he (an art director, 2027-01-01).

/** `grass`: metres of it between two drifts, two wheels; `many`: how many stand in one; `calm`: for how much of the land none is meant at all, in pieces as large as a yard; `own`: how much of the rest is of the place's own kind, and not white. */
const DRIFT = { grass: 5.2, many: [10, 20], calm: 0.1, own: 0.8 } as const
/** What stands white beside the one that a place has of its own; up in the rocks no daisy does. */
const WHITE: Partial<Record<Flower, Flower>> = { gentian: 'edelweiss' }
/** Metres between the points at which one is tried; and on a side of the boxes in which its neighbours are looked for: no two are farther apart than that and too near to each other. */
const TRIES = 3.5, BOX = 16
/** How dense the grass has to be for it, 0 to 255: nothing flowers on rock, in the water or on a floor. */
const TURF = 130

/** What grows.ts has worked out for each point of the land: what flowers there (of FLOWERS), how much of the room for it is taken (0 to 255); soft hills of a width, by number; and how much of a say holds at a point. */
interface Ground { layers: Uint8Array; owns: Uint8Array; blooms: Uint8Array; verge: number; hills: (x: number, z: number, wide: number, nth: number) => number; holds: (said: Sown, x: number, z: number) => number; /** Drifts somebody has set down himself. */ set: readonly Sown[]; fields: readonly { said: Sown; /** What has been said after it, for that has the last word. */ later: readonly Sown[]; from: readonly [x: number, z: number]; to: readonly [x: number, z: number] }[] }

export function* drifts({ road, side, cell, half }: World['land'], { layers, owns, blooms, verge, hills, holds, set, fields }: Ground): Generator<void, Flora['flowers'], void> {
  const flowers = new Map<number, number[][]>(), on = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell))), at = (x: number, z: number): number => on(z) * side + on(x)
  const put = (n: number, x: number, z: number, a: number, b: number): void => {
    const key = keyOf(Math.floor(x / YARD), Math.floor(z / YARD))
    let yard = flowers.get(key)
    if (!yard) flowers.set(key, (yard = FLOWERS.map(() => [])))
    yard[n]!.push(x, z, a, b)
  }
  /** Whether a kind may stand there: on turf, and beside a path only what is lower than half a wheel. */
  const free = (k: number, n: number): boolean => (road?.[k] ?? 24) > (KINDS[n]!.tall[1] < 1.3 ? 0.5 : verge) && layers[k * 4 + 1]! > TURF
  // Where the middle of one may lie: on short turf, all of it, for in high grass is grass and nothing else. In what order they are asked is chance, so they stand in no rows.
  const may: { x: number; z: number; id: number; first: number; n?: number }[] = [], across = Math.ceil((2 * half) / TRIES)
  for (let id = 0; id < across * across; id++) {
    const [i, j] = [id % across, Math.floor(id / across)], x = (i + hash(i, j, 41)) * TRIES - half, z = (j + hash(i, j, 42)) * TRIES - half
    if ([[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => { const k = at(x + a!, z + b!); return free(k, owns[k]!) && layers[k * 4]! < (1.7 / MOST) * 255 })) may.push({ x, z, id, first: hash(i, j, 40) })
    if (id % 4000 === 0) yield
  }
  may.sort((a, b) => a.first - b.first)
  may.unshift(...set.map(({ drift, at: [x, z] }, i) => ({ x, z, id: across * across + i, first: 0, n: FLOWERS.indexOf(drift!) })))
  const boxes = new Map<number, { x: number; z: number; r: number }[]>(), box = (v: number): number => Math.floor(v / BOX), [few, most] = DRIFT.many
  for (const { x, z, id, n: said } of may) {
    // What is tall keeps away from a path by more than it is high: a poppy beside the lens is as large as he is, and red. There it is white.
    const k = at(x, z), own = FLOWERS[owns[k]!]!, near_ = (road?.[k] ?? 24) < verge + KINDS[FLOWERS.indexOf(own)]!.tall[1] * 0.9, n = said ?? FLOWERS.indexOf(hills(x, z, 23, 13) < DRIFT.own && !near_ ? own : WHITE[own] ?? 'daisy'), many = few + Math.floor(hash(id, 1, 44) * (most - few + 1))
    const wide = (0.55 + 0.7 * KINDS[n]!.apart) * Math.sqrt(many / Math.PI), r = wide * 1.25, near = [-1, 0, 1].flatMap((b) => [-1, 0, 1].flatMap((a) => boxes.get(keyOf(box(x) + a, box(z) + b)) ?? []))
    if (near.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + DRIFT.grass)) continue
    const here = keyOf(box(x), box(z))
    boxes.set(here, [...(boxes.get(here) ?? []), { x, z, r }])
    // Here is room for one, and it stays room.
    if (said === undefined && (hash(id, 0, 43) * 255 >= blooms[k]! || hills(x, z, 74, 11) < DRIFT.calm)) continue
    // Closer in the middle, longer than it is broad, and a few have got a little farther.
    const long = 1.08 + 0.2 * hash(id, 2, 44), turn = hash(id, 3, 44) * Math.PI, [c, s] = [Math.cos(turn), Math.sin(turn)]
    for (let q = 0; q < many; q++) {
      const a = q * 2.39996 + 0.9 * (hash(id, q, 47) - 0.5), d = wide * ((q + 0.4) / many) ** 0.62 * (0.86 + 0.28 * hash(id, q, 48)) * (q > many - 3 ? 1.2 : 1), [u, v] = [Math.cos(a) * d * long, (Math.sin(a) * d) / long], [px, pz] = [x + u * c - v * s, z + u * s + v * c]
      if (free(at(px, pz), n)) put(n, px, pz, hash(id, q, 49), hash(id, q, 50))
    }
  }
  yield
  // A field has no drifts, but it is thicker here and thinner there. How much of it holds is asked at the points of the land and not between them: the forty clocks stand where a film has them (film/reels/clocks.ts).
  for (const { said, later, from, to } of fields) {
    const n = FLOWERS.indexOf(said.field!), { apart } = KINDS[n]!, much = (i: number, j: number): number => later.reduce((much, l) => much * mix(1, l.flowers!, holds(l, i * cell - half, j * cell - half)), (said.flowers ?? 1) * holds(said, i * cell - half, j * cell - half) * rise(0.2, 1.6, road?.[j * side + i] ?? 24))
    for (let j = Math.floor(from[1] / apart); j * apart < to[1]; j++) for (let i = Math.floor(from[0] / apart); i * apart < to[0]; i++) {
      const x = (i + 0.02 + 0.96 * hash(i, j, 321)) * apart, z = (j + 0.02 + 0.96 * hash(i, j, 322)) * apart, [u, v] = [(x + half) / cell, (z + half) / cell], [a, b] = [Math.floor(u), Math.floor(v)]
      const many = mix(mix(much(a, b), much(a + 1, b), u - a), mix(much(a, b + 1), much(a + 1, b + 1), u - a), v - b) * (0.2 + 0.8 * rise(-0.25, 0.3, blots(x / 4.6, z / 4.6, 321)))
      if (hash(i, j, 323) < many) put(n, x, z, hash(i, j, 324), hash(i, j, 325))
    }
  }
  return flowers
}
