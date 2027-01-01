import { unit, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { RILL } from './plan'
import { skin } from './skin'

// What comes out from under the old snow: it runs down the path as water does, until the ground has drunk it. From above one sees hardly more than that the earth is dark there, and a thread that shines; towards the light it is a line of sky.
// That all of the path is wet next to the snow says the painter (`thawed`, draw/alp/glsl.ts).

const CLEAR: RGB = [0.5, 0.57, 0.58], WET: RGB = [0.92, 0.78, 0.63]
/** Metres from one point of RILL to the next. */
const EACH = 0.18
/** `aside`: metres to the left of its line, and where along that it begins and ends, in points. */
function thread(site: Site, aside: number, from: number, to: number, much: number, seed: number): void {
  const many = to - from + 1, line = RILL.slice(from, to + 1).map(([x, z], i) => {
    const [a, b] = [RILL[Math.max(0, from + i - 1)]!, RILL[Math.min(RILL.length - 1, from + i + 1)]!], way = unit([b[0] - a[0], 0, b[1] - a[1]]), u = i / (many - 1), at = (from + i) * EACH
    // It looks for its way round every stone; the two threads come together lower down.
    const off = aside * (1 - rise(0.3, 1, u)) + 1.2 * hills(at / 4, seed, 31) + 0.5 * hills(at / 1.4, seed, 32) + 0.1 * hills(at / 0.4, seed, 35)
    return { x: x + way[2] * off, z: z - way[0] * off, way, at, left: 1 - rise(0.55, 1, u) }
  })
  /** A strip along it, so wide to each side of its middle and so high over the ground. */
  const strip = (half: (at: number, side: number) => number, high: (at: number) => number, c: RGB, stuff: number): void => {
    const points = [-1, 0, 1].flatMap((k) => line.map(({ x, z, way, at, left }): V3 => {
      const w = Math.max(0, half(at, k)) * left * k + 0.003 * k, px = x - way[2] * w, pz = z + way[0] * w
      return [px, site.land(px, pz) + (k ? 0.008 : high(at)), pz]
    }))
    site.draw((s) => skin(s, points, many, c, stuff, { turn: true }), { seen: 90, flat: true })
  }
  strip((at, k) => much * (0.17 + 0.09 * hills(at / 1.3, seed + k, 36) + 0.07 * hills(at / 0.33, seed + k, 37)), () => 0.01, WET, ALP.shade)
  strip((at) => much * (0.018 + 0.05 * rise(0.15, 0.8, hills(at / 0.9, seed, 33))), (at) => 0.026 + 0.008 * hills(at / 0.4, seed, 34), CLEAR, ALP.ice)
}
export function melt(site: Site): void {
  thread(site, 0, 0, RILL.length - 1, 1, 3)
  thread(site, 1.5, 12, Math.floor(RILL.length * 0.45), 0.7, 7)
}
