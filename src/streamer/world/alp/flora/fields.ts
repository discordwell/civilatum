import { blots, hash, mix, rise } from '../../land/noise'
import { edge } from '../height'
import type { World } from '../../types'
import type { Cover } from './grows'
import { KINDS } from './plants'
import { FLOWERS, keyOf, MOST, YARD, type Flora, type Flower, type Sown } from './sown'

// Where each flower stands. In fields: one colour, thick, as far as somebody has said (`field` in sown.ts), and between two of them short turf and nothing else. A field of one colour is one thing to look at and not two hundred: so a meadow is painted and filmed. First there had been a dozen kinds all over the land,
// and none of the dozen things to look at was he; then small drifts everywhere, and the alp was a golf course (an art director and the owner, 2027-01-01).

/** How dense the grass has to be for it, 0 to 255: nothing flowers on rock, in the water or on a floor. And how high it is at most, in metres: in high grass is grass. */
const TURF = 130, LOW = 1.9
/** Its colour from afar, where one sees no flower any more, and how much of the green that covers at the most: a breath of it, for from the roof more had been spilt milk with stalks in it, and gentians a puddle. */
const AFAR: Record<Flower, readonly [r: number, g: number, b: number, much: number]> = { daisy: [0.82, 0.83, 0.68, 0.5], clock: [0.66, 0.64, 0.58, 1], buttercup: [0.84, 0.78, 0.2, 0.55], bellflower: [0.47, 0.44, 0.7, 0.55], poppy: [0.74, 0.17, 0.1, 0.6], gentian: [0.24, 0.36, 0.5, 0.25], edelweiss: [0.78, 0.8, 0.7, 0.5] }

/** What grows.ts has worked out: the four numbers of each point; all that has been said, and how far each of it reaches; metres beside a path in which nothing tall stands. */
interface Ground { layers: Uint8Array; verge: number; /** So near to the edge nothing tall stands (grows.ts). */ brim: number; says: readonly Sown[]; covers: readonly (Cover | null)[] }

/** Gentians stand in groups, one in each square of so many metres: thick along its one side, thinner and thinner to the other, and then a gap. Strewn evenly over the slope they had been confetti (two art directors, 2027-01-02). How thick it is there, 0 to 1. */
const GROUP = 2.7
function grouped(x: number, z: number): number {
  let most = 0.02
  const [a, b] = [Math.floor(x / GROUP), Math.floor(z / GROUP)]
  for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) {
    const own = (n: number): number => hash(i, j, 340 + n), r = 0.95 + 0.8 * own(0), [dx, dz] = [(x / GROUP - i - 0.1 - 0.8 * own(1)) * GROUP, (z / GROUP - j - 0.1 - 0.8 * own(2)) * GROUP], far = Math.hypot(dx, dz) / r, turn = own(3) * 6.283
    if (far < 1) most = Math.max(most, (1 - rise(0.7, 1, far)) * mix(0.14, 1, rise(-0.5, 0.35, (dx * Math.cos(turn) + dz * Math.sin(turn)) / r)))
  }
  return most
}

export function* fields({ road, side, cell, half }: World['land'], { layers, verge, brim, says, covers }: Ground): Generator<void, Pick<Flora, 'flowers' | 'afar'>, void> {
  const flowers = new Map<number, number[][]>(), afar = new Uint8Array(side * side * 4), on = (v: number): number => Math.min(side - 2, Math.max(1, Math.round((v + half) / cell)))
  const put = (n: number, x: number, z: number, a: number, b: number): void => {
    const key = keyOf(Math.floor(x / YARD), Math.floor(z / YARD))
    let yard = flowers.get(key)
    if (!yard) flowers.set(key, (yard = FLOWERS.map(() => [])))
    yard[n]!.push(x, z, a, b)
  }
  /** Whether there is low turf at a point of the land: nothing flowers anywhere else. */
  const turfy = (k: number): boolean => layers[k * 4 + 1]! > TURF && layers[k * 4]! < (LOW / MOST) * 255
  /** Thicker here and thinner there. */
  const patchy = (x: number, z: number): number => 0.2 + 0.8 * rise(-0.25, 0.3, blots(x / 4.6, z / 4.6, 321))
  for (const [nth, said] of says.entries()) if (said.field) {
    const n = FLOWERS.indexOf(said.field), { apart, tall, ages } = KINDS[n]!, [red, green, blue, tinges] = AFAR[said.field], { i0, j0, wide, deep, u } = covers[nth]!, much = u.slice(), i1 = i0 + wide - 1, j1 = j0 + deep - 1
    // What has been said after it has the last word. How much of it holds is worked out at the points of the land and not between them.
    for (let q = nth + 1; q < says.length; q++) {
      const later = says[q]!, over = covers[q], left = later.field ? 0 : later.flowers
      if (over && left !== undefined) for (let j = Math.max(j0, over.j0); j <= Math.min(j1, over.j0 + over.deep - 1); j++) for (let i = Math.max(i0, over.i0); i <= Math.min(i1, over.i0 + over.wide - 1); i++) much[(j - j0) * wide + i - i0]! *= mix(1, left, over.u[(j - over.j0) * over.wide + i - over.i0]!)
    }
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const o = (j - j0) * wide + i - i0, k = j * side + i, x = i * cell - half, z = j * cell - half
      if (!much[o]) continue
      // Towards a path it thins out: whoever rides along it is before the field and not in it.
      const path = road?.[k] ?? 24
      much[o]! *= (said.flowers ?? 1) * rise(0.2, 1.6, path) * (said.field === 'clock' || tall[1] < 1.3 ? 1 : mix(0.2, 1, rise(verge, verge + 6, path)))
      const full = Math.min(1, much[o]! * patchy(x, z)) * tinges
      if (turfy(k) && full * 255 > afar[k * 4 + 3]! && (tall[0] < 2 || edge(x, z) > brim)) [red, green, blue, 1].forEach((v, m) => { afar[k * 4 + m] = v * full * 255 })
    }
    yield
    /** Beside a path stands only what is lower than half a wheel. The forty clocks stand where a film has them (film/reels/clocks.ts). */
    const free = (k: number): boolean => said.field === 'clock' || ((road?.[k] ?? 24) > (tall[1] < 1.3 ? 0.5 : verge) && turfy(k))
    for (let j = Math.floor((j0 * cell - half) / apart); j * apart < j1 * cell - half; j++) {
      for (let i = Math.floor((i0 * cell - half) / apart); i * apart < i1 * cell - half; i++) {
        const x = (i + 0.02 + 0.96 * hash(i, j, 321)) * apart, z = (j + 0.02 + 0.96 * hash(i, j, 322)) * apart, [u, v] = [(x + half) / cell, (z + half) / cell], [a, b] = [Math.floor(u), Math.floor(v)], o = (b - j0) * wide + a - i0
        if (a < i0 || b < j0 || a >= i1 || b >= j1) continue
        const many = mix(mix(much[o]!, much[o + 1]!, u - a), mix(much[o + wide]!, much[o + wide + 1]!, u - a), v - b)
        if (hash(i, j, 323) < many && hash(i, j, 323) < many * (ages ? grouped(x, z) : patchy(x, z)) && free(on(z) * side + on(x)) && (tall[0] < 2 || edge(x, z) > brim)) put(n, x, z, hash(i, j, 324), hash(i, j, 325))
      }
      if (j % 32 === 0) yield
    }
  }
  return { flowers, afar }
}
