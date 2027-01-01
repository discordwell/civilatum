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
export const packedUp = (data: Float32Array): Pick<Block, 'n' | 'packed' | 'says'> => ({ n: data.length / FLOATS, packed: pack(data, data.length), says: writings(data, 0, data.length) })

/** Which square a triangle lies in, along x (0) or z (2). */
const squareOf = (d: Float32Array, i: number, a: 0 | 2): number => Math.floor((d[i + a]! + d[i + FLOATS + a]! + d[i + 2 * FLOATS + a]!) / 3 / BLOCK)
/** What has been put down in one square so far: as the Sink had it, or packed already. */
interface Pile { place: number; data: Float32Array | Uint8Array; n: number; low: [number, number, number]; high: [number, number, number]; seen: number; flat: boolean; there?: Still['there'] }
/** Puts these numbers on a pile, and makes its box as large as the corners `from` to `to` of a Sink want it. */
function put(pile: Pile, what: Float32Array | Uint8Array, d: Float32Array, from: number, to: number): void {
  const need = pile.n + what.length
  if (need > pile.data.length) {
    const was = pile.data, more = new (was.constructor as new (n: number) => typeof was)(Math.max(was.length * 2, need))
    more.set(was.subarray(0, pile.n))
    pile.data = more
  }
  pile.data.set(what, pile.n)
  pile.n = need
  const { low, high } = pile
  let [x0, y0, z0] = low, [x1, y1, z1] = high
  for (let i = from; i < to; i += FLOATS) {
    const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!
    if (x < x0) x0 = x
    if (x > x1) x1 = x
    if (y < y0) y0 = y
    if (y > y1) y1 = y
    if (z < z0) z0 = z
    if (z > z1) z1 = z
  }
  low[0] = x0; low[1] = y0; low[2] = z0
  high[0] = x1; high[1] = y1; high[2] = z1
}

/** What stands there once, triangle by triangle sorted into the squares it is in. */
export class Blocks {
  private readonly piles = new Map<string, Pile>()
  /** Whoever is not always there, each on a pile of his own. */
  private readonly comes: Still['there'][] = [undefined]

  /** `lays`: of a map that says itself how its corners lie. There each corner can be packed as soon as it comes, for it needs none of its neighbours for that; and nobody has written anything there (the numbers of some of
   * its stuffs are those of the island's letters). */
  constructor(private readonly lays?: MapDef['lays']) {}

  private at(key: string, place: number, seen: number, flat = false, there?: Still['there']): Pile {
    let pile = this.piles.get(key)
    if (!pile) this.piles.set(key, pile = { place, data: this.lays ? new Uint8Array(PACKED * 3 * 64) : new Float32Array(THREE * 64), n: 0, low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity], seen, flat, there })
    return pile
  }

  /** Takes a shape over; it yields every so often, for a big one takes a while. */
  *add(place: number, { data: d, n }: Pick<Sink, 'data' | 'n'>, how: Still): Generator<void, void, void> {
    const far = how.seen ?? seenBy(this.size(d, n))
    const seen = FAR.find(([asked]) => asked >= far)![1]
    if (!this.comes.includes(how.there)) this.comes.push(how.there)
    const comes = this.comes.indexOf(how.there)
    // Before it is cut up: a square knows nothing of the beam that runs through it.
    const lays = this.lays && (yield* this.lays(d, n)), squares = new Map<number, Pile>()
    for (let from = 0, to = 0; from < n; from = to) {
      if (from) yield
      const end = Math.min(n, from + THREE * 1500), packed = lays && pack(d.subarray(from, end), end - from, undefined, lays.subarray((from / FLOATS) * LAID, (end / FLOATS) * LAID))
      // Those that go into the same square one after the other go there together.
      while (to < end) {
        const begin = to, x = squareOf(d, to, 0), z = squareOf(d, to, 2)
        do to += THREE
        while (to < end && squareOf(d, to, 0) === x && squareOf(d, to, 2) === z)
        const key = x * 4096 + z
        let pile = squares.get(key)
        if (!pile) squares.set(key, (pile = this.at(`${place} ${seen} ${x} ${z} ${how.flat ? 1 : 0} ${comes}`, place, seen, how.flat, how.there)))
        put(pile, packed ? packed.subarray(((begin - from) / FLOATS) * PACKED, ((to - from) / FLOATS) * PACKED) : d.subarray(begin, to), d, begin, to)
      }
    }
  }

  /** `last`: nothing comes any more, and each pile goes as soon as it is a block. */
  *all(last: boolean): Generator<void, Block[], void> {
    const out: Block[] = []
    for (const [key, { place, low, high, data, n, seen, flat, there }] of this.piles) {
      if (last) this.piles.delete(key)
      out.push({ place, low, high, ...(data instanceof Uint8Array ? { n: n / PACKED, packed: data.slice(0, n), says: [] } : packedUp(data.subarray(0, n))), seen, flat, there })
      yield
    }
    return out
  }

  /** Half of its longest line through space. */
  private size(d: Float32Array, n: number): number {
    if (!n) return 0
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity
    for (let i = 0; i < n; i += FLOATS) {
      const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
      if (z < z0) z0 = z
      if (z > z1) z1 = z
    }
    return Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2
  }
}
