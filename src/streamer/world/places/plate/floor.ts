import { dice, hex, mul, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF, type Site } from '../../types'
import { DEEP, PLATE, TOP } from './ground'

// The plate of the island. Somebody has laid it of real bricks, two by four and two by eight, with whatever grey was in the box and now and then with what was not; and then used it for
// years. Every stud belongs to the floor's own paint (STUFF.studs has one in the middle of each square metre), so whatever is spilt or drawn here in that paint lies on the studs and
// between them. What was left lying on it: marks.ts.

const { x0, x1, z0, z1 } = PLATE
export const greys: readonly RGB[] = [0xd6cfc0, 0xb3aea3, 0xebe3d2, 0x9c988f].map(hex)
const wrong: readonly RGB[] = [0xc8402f, 0xe0a52c, 0x74bd9c, 0x3f78b8, 0xe0a52c].map(hex)
/** One in so many bricks is of another colour; and how wide the joint is, and how deep its edge goes down. */
const ODD = 0.05, JOINT = 0.05, EDGE = 0.07

interface Brick { x0: number; x1: number; z0: number; z1: number; c: RGB }
/** Tiles of eight metres, each in rows of two, along or across, with the joints shifted. */
function* laid(): Generator<Brick> {
  let n = 0
  for (let x = x0; x < x1; x += 8) for (let z = z0; z < z1; z += 8) {
    const t = Math.round((x - x0) / 8) * 31 + Math.round((z - z0) / 8), across = dice(t * 3 + 1) < 0.5
    for (let row = 0; row < 4; row++) {
      const way = dice(t * 7 + row * 13)
      const cuts = way < 0.3 ? [0, 8] : way < 0.72 ? [0, 4, 8] : [0, 2, 6, 8]
      for (let i = 1; i < cuts.length; i++) {
        const [a, b, c, d] = [cuts[i - 1]!, cuts[i]!, row * 2, row * 2 + 2], u = dice(n * 5 + 3)
        const tone = greys[Math.floor(dice(n * 3 + 7) * 4)]!, tint = u < ODD ? wrong[Math.floor((u / ODD) * wrong.length)]! : tone
        n++
        yield { ...(across ? { x0: x + c, x1: x + d, z0: z + a, z1: z + b } : { x0: x + a, x1: x + b, z0: z + c, z1: z + d }), c: mul(tint, 0.96 + 0.08 * dice(n)) }
      }
    }
  }
}
const up: V3 = [0, 1, 0]
function tops(s: Sink, all: readonly Brick[]): void {
  for (const b of all) s.quad([b.x0 + EDGE, TOP, b.z0 + EDGE], [b.x0 + EDGE, TOP, b.z1 - EDGE], [b.x1 - EDGE, TOP, b.z1 - EDGE], [b.x1 - EDGE, TOP, b.z0 + EDGE], up, b.c, STUFF.studs)
}
/** The bevel that runs down into the joint, and the dust in it. */
function edges(s: Sink, all: readonly Brick[]): void {
  const low = TOP - 0.11
  for (const b of all) {
    const [a, c, d, e] = [b.x0 + JOINT * 0.4, b.x1 - JOINT * 0.4, b.z0 + JOINT * 0.4, b.z1 - JOINT * 0.4]
    const [ax, cx, dz, ez] = [b.x0 + EDGE, b.x1 - EDGE, b.z0 + EDGE, b.z1 - EDGE], dark = mul(b.c, 0.72)
    s.quad([a, low, d], [ax, TOP, dz], [cx, TOP, dz], [c, low, d], [0, 0.6, -0.8], dark, STUFF.matt)
    s.quad([a, low, e], [c, low, e], [cx, TOP, ez], [ax, TOP, ez], [0, 0.6, 0.8], dark, STUFF.matt)
    s.quad([a, low, d], [a, low, e], [ax, TOP, ez], [ax, TOP, dz], [-0.8, 0.6, 0], dark, STUFF.matt)
    s.quad([c, low, d], [cx, TOP, dz], [cx, TOP, ez], [c, low, e], [0.8, 0.6, 0], dark, STUFF.matt)
  }
}
const dust = hex(0x5a5148)

export function floor(site: Site): void {
  const all = [...laid()]
  site.draw((s) => s.quad([x0, TOP - 0.12, z0], [x0, TOP - 0.12, z1], [x1, TOP - 0.12, z1], [x1, TOP - 0.12, z0], up, dust, STUFF.matt), { seen: 900, flat: true })
  // In pieces, so that what is behind one's back is not drawn; far away nobody sees the joints.
  for (let x = x0; x < x1; x += 32) for (let z = z0; z < z1; z += 44) {
    const here = all.filter((b) => b.x0 >= x && b.x0 < x + 32 && b.z0 >= z && b.z0 < z + 44)
    site.draw((s) => tops(s, here), { seen: 900, flat: true })
    site.draw((s) => edges(s, here), { seen: 110, flat: true })
  }
  const side = (s: Sink): void => {
    const low = TOP - DEEP
    const wall = (ax: number, az: number, bx: number, bz: number, n: V3): void => {
      const long = Math.hypot(bx - ax, bz - az), k = Math.round(long / 4)
      for (let i = 0; i < k; i++) {
        const [u, v] = [i / k + 0.006, (i + 1) / k - 0.006], p = (t: number, y: number): V3 => [ax + (bx - ax) * t, y, az + (bz - az) * t]
        s.quad(p(u, low), p(v, low), p(v, TOP - 0.02), p(u, TOP - 0.02), n, mul(greys[Math.floor(dice(i * 3 + ax + bz) * 4)]!, 0.82), STUFF.gloss)
      }
      s.quad([ax, low, az], [bx, low, bz], [bx, TOP - 0.03, bz], [ax, TOP - 0.03, az], n, dust, STUFF.matt)
    }
    wall(x0, z1, x1, z1, [0, 0, 1])
    wall(x1, z0, x0, z0, [0, 0, -1])
    wall(x1, z1, x1, z0, [1, 0, 0])
    wall(x0, z0, x0, z1, [-1, 0, 0])
  }
  site.draw(side, { seen: 500 })
  site.draw((s) => {
    const low = TOP - DEEP
    for (const [ax, az, bx, bz, n] of [[x0, z1, x1, z1, [0, 0, 1]], [x1, z0, x0, z0, [0, 0, -1]], [x1, z1, x1, z0, [1, 0, 0]], [x0, z0, x0, z1, [-1, 0, 0]]] as const)
      s.quad([ax, low, az], [bx, low, bz], [bx, TOP, bz], [ax, TOP, az], n as unknown as V3, dust, 0)
    s.quad([x0, low, z0], [x1, low, z0], [x1, low, z1], [x0, low, z1], [0, -1, 0], dust, 0)
    s.quad([x0, TOP, z0], [x0, TOP, z1], [x1, TOP, z1], [x1, TOP, z0], up, greys[0]!, 0)
  }, { solid: 'only', floor: 'plate' })
}
