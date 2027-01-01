import { FLOATS, type Sink } from '../../deadwatch/ending/mesh'
import { pack, PACKED } from '../draw/gpu'
import { writings } from '../draw/reading'
import type { Block, MapDef, Still, V3 } from '../types'

/** Metres that boxes have taken off their edges where one sees them near by. */
export const BEVEL = 0.045
/** Still shapes are cut into squares of this size, to be drawn only where one looks (40 until 2026-12-31, when each was still a call of its own). */
const BLOCK = 24
/** Four classes of how far away one still sees a thing are enough: each is a list of its own to draw. Whoever asks for up to so many
 * metres is seen so far. At 420 the haze has all but swallowed what was to be seen at 500, and the other shore stays out of it. */
const FAR: readonly (readonly [asked: number, seen: number])[] = [[120, 120], [260, 260], [500, 420], [Infinity, 900]]
/** Metres after which something is not drawn any more, by how big it is. */
const seenBy = (size: number): number => Math.min(900, 60 + size * 70)
const THREE = FLOATS * 3
/** Numbers a corner in what MapDef.lays says. */
const LAID = 5

interface Pile { place: number; data: Float32Array; n: number; low: [number, number, number]; high: [number, number, number]; seen: number; flat: boolean; there?: Still['there']; lays?: Int16Array }

/** So many numbers from one corner of a block to the next, where one asks only where they lie. */
export const STRIDE = PACKED / 4
/** Where the corners of a block lie: the first three numbers of every STRIDE. The others are none. */
export const cornersOf = ({ packed }: Pick<Block, 'packed'>): Float32Array => new Float32Array(packed.buffer, packed.byteOffset, packed.byteLength / 4)
/** Its corners as a Sink has them, near enough: for the checks that draw a picture without a card. */
export function unpacked(b: Pick<Block, 'n' | 'packed'>): Float32Array {
  const out = new Float32Array(b.n * FLOATS), at = cornersOf(b), side = new Int8Array(b.packed.buffer), paint = new Uint8Array(b.packed.buffer)
  for (let i = 0; i < b.n; i++) for (let k = 0; k < 3; k++) {
    out[i * FLOATS + k] = at[i * STRIDE + k]!
    out[i * FLOATS + 3 + k] = side[i * PACKED + 12 + k]! / 127
    out[i * FLOATS + 6 + k] = paint[i * PACKED + 16 + k]! / 255
    out[i * FLOATS + 9] = paint[i * PACKED + 19]!
  }
  return out
}
/** What a block keeps of the corners of a Sink. */
export const packedUp = (data: Float32Array, lays?: Int16Array): Pick<Block, 'n' | 'packed' | 'says'> => ({ n: data.length / FLOATS, packed: pack(data, data.length, undefined, lays), says: writings(data, 0, data.length) })

/** What stands there once, triangle by triangle sorted into the squares it is in. */
export class Blocks {
  private readonly piles = new Map<string, Pile>()
  /** Whoever is not always there, each on a pile of his own. */
  private readonly comes: Still['there'][] = [undefined]

  constructor(private readonly lays?: MapDef['lays']) {}

  private at(key: string, place: number, seen: number, flat = false, there?: Still['there']): Pile {
    let pile = this.piles.get(key)
    if (!pile) this.piles.set(key, pile = { place, data: new Float32Array(THREE * 64), n: 0, low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], seen, flat, there, lays: this.lays && new Int16Array(64 * 3 * LAID) })
    return pile
  }

  /** Takes a shape over; it yields every so often, for a big one takes a while. */
  *add(place: number, { data: d, n }: Pick<Sink, 'data' | 'n'>, how: Still): Generator<void, void, void> {
    const far = how.seen ?? seenBy(this.size(d, n))
    const seen = FAR.find(([asked]) => asked >= far)![1]
    if (!this.comes.includes(how.there)) this.comes.push(how.there)
    const comes = this.comes.indexOf(how.there)
    // Before it is cut up: a square knows nothing of the beam that runs through it.
    const lays = this.lays?.(d, n)
    let [ix, iz] = [NaN, NaN]
    let pile: Pile | undefined
    for (let i = 0; i < n; i += THREE) {
      if (i && i % (THREE * 1500) === 0) yield
      const x = Math.floor((d[i] + d[i + FLOATS] + d[i + 2 * FLOATS]) / 3 / BLOCK)
      const z = Math.floor((d[i + 2] + d[i + FLOATS + 2] + d[i + 2 * FLOATS + 2]) / 3 / BLOCK)
      if (!pile || x !== ix || z !== iz) {
        ;[ix, iz] = [x, z]
        pile = this.at(`${place} ${seen} ${x} ${z} ${how.flat ? 1 : 0} ${comes}`, place, seen, how.flat, how.there)
      }
      if (pile.n + THREE > pile.data.length) {
        const more = new Float32Array(pile.data.length * 2)
        more.set(pile.data)
        pile.data = more
        if (pile.lays) {
          const wider = new Int16Array((more.length / FLOATS) * LAID)
          wider.set(pile.lays)
          pile.lays = wider
        }
      }
      if (lays) pile.lays!.set(lays.subarray((i / FLOATS) * LAID, (i / FLOATS + 3) * LAID), (pile.n / FLOATS) * LAID)
      for (let k = 0; k < THREE; k++) pile.data[pile.n + k] = d[i + k]
      pile.n += THREE
      for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) {
        const v = d[i + c * FLOATS + a]
        if (v < pile.low[a]) pile.low[a] = v
        if (v > pile.high[a]) pile.high[a] = v
      }
    }
  }

  /** `last`: nothing comes any more, and each pile goes as soon as it is a block. */
  *all(last: boolean): Generator<void, Block[], void> {
    const out: Block[] = []
    for (const [key, { place, low, high, data, n, seen, flat, there, lays }] of this.piles) {
      if (last) this.piles.delete(key)
      out.push({ place, low, high, ...packedUp(data.subarray(0, n), lays), seen, flat, there })
      yield
    }
    return out
  }

  /** Half of its longest line through space. */
  private size(d: Float32Array, n: number): number {
    const [low, high] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]
    for (let i = 0; i < n; i += FLOATS) for (let a = 0; a < 3; a++) {
      low[a] = Math.min(low[a], d[i + a])
      high[a] = Math.max(high[a], d[i + a])
    }
    return n ? Math.hypot(...([0, 1, 2] as const).map((a) => high[a] - low[a]) as unknown as V3) / 2 : 0
  }
}
