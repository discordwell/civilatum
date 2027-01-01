// Triangles as the crew wants them that lays the world into blocks (rust/). In a file of its own, for it is asked of every prop as it is made, long before any light comes back (shapes.ts).
import { FLOATS, type RGB } from '../../../../deadwatch/ending/mesh'
import { ALP } from '../../../alp/stuff'

/** What is not laid as it is painted: nothing of it, or so much; of leaves only a part of the blocks is there, for one sees through them, and light comes through snow. And one colour for a stuff whose paint says something else. */
const MUCH: Partial<Record<number, number>> = {
  [ALP.glass]: 0, [ALP.dew]: 0, [ALP.shade]: 0, [ALP.ice]: 0.5, [ALP.snow]: 0.85, [ALP.grown]: 0.35, [ALP.leaf]: 0.35, [ALP.petal]: 0.35, [ALP.stalk]: 0.35, [ALP.tuft]: 0.35,
}
const PAINT: Partial<Record<number, RGB>> = { [ALP.sawn]: [184, 143, 92], [ALP.rot]: [102, 66, 38] }
const much = Uint8Array.from({ length: 256 }, (_, i) => Math.round((MUCH[i] ?? 1) * 255))
/** Triangles as the crew wants them, ten numbers each (rust/src/lib.rs): three corners that go round to the left for whoever sees the front, and the paint with how much of it there is. One after the other: `next` is told where one lies and
 * which way it looks (as long as you like), its paint (0 to 255) and its stuff. */
export function list(n: number) {
  const out = new Float32Array(n * 10), paint = new Uint32Array(out.buffer)
  let o = 0
  return {
    next(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, nx: number, ny: number, nz: number, r: number, g: number, b: number, stuff: number): void {
      const some = much[stuff]!
      if (!some) return
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, back = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0
      out[o] = ax
      out[o + 1] = ay
      out[o + 2] = az
      out[o + 3] = back ? cx : bx
      out[o + 4] = back ? cy : by
      out[o + 5] = back ? cz : bz
      out[o + 6] = back ? bx : cx
      out[o + 7] = back ? by : cy
      out[o + 8] = back ? bz : cz
      const own = PAINT[stuff]
      // Of a spruce the paint says where on it one is, and its third part how much moss grows there (alp/places/wood/bark.ts).
      if (stuff === ALP.spruce) [r, g, b] = [97 - 0.08 * b, 79 + 0.09 * b, 66 - 0.14 * b]
      else if (own) [r, g, b] = own
      paint[o + 9] = ((some << 24) | (Math.min(255, Math.max(0, b)) << 16) | (Math.min(255, Math.max(0, g)) << 8) | Math.min(255, Math.max(0, r))) >>> 0
      o += 10
    },
    all: (): Float32Array => (o === out.length ? out : out.slice(0, o)),
  }
}
/** Those of a Sink. */
export function triangles(d: Float32Array, n = d.length): Float32Array {
  const to = list(n / (3 * FLOATS)), B = FLOATS, C = 2 * FLOATS
  for (let i = 0; i < n; i += 3 * FLOATS) {
    const stuff = d[i + 9]!, grown = stuff === ALP.grown, r = d[i + 6]!, g = d[i + 7]!, b = d[i + 8]!
    // What has grown has its colour behind the comma (alp/grown.ts).
    to.next(d[i]!, d[i + 1]!, d[i + 2]!, d[i + B]!, d[i + B + 1]!, d[i + B + 2]!, d[i + C]!, d[i + C + 1]!, d[i + C + 2]!, d[i + 3]! + d[i + B + 3]! + d[i + C + 3]!, d[i + 4]! + d[i + B + 4]! + d[i + C + 4]!, d[i + 5]! + d[i + B + 5]! + d[i + C + 5]!,
      (grown ? r - Math.floor(r) : r) * 255, (grown ? g - Math.floor(g) : g) * 255, (grown ? b - Math.floor(b) : b) * 255, stuff)
  }
  return to.all()
}
