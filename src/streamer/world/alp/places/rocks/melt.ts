import { unit, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { RILL } from './plan'
import { skin } from './skin'

// What comes out from under the old snow: a thread of water, no wider than his hand, that runs down the path as water does, until the ground has drunk it. That the path is dark and wet there says the painter (`thawed`, draw/alp/glsl.ts).

const CLEAR: RGB = [0.5, 0.57, 0.58]
/** `aside`: metres to the left of its line, and where along that it begins and ends, in points. */
function thread(site: Site, aside: number, from: number, to: number, wide: number, seed: number): void {
  const many = to - from + 1, points: V3[] = []
  const line = RILL.slice(from, to + 1).map(([x, z], i): [number, number, number, number] => {
    const [a, b] = [RILL[Math.max(0, from + i - 1)]!, RILL[Math.min(RILL.length - 1, from + i + 1)]!], way = unit([b[0] - a[0], 0, b[1] - a[1]]), u = i / (many - 1)
    // It looks for its way round every stone; the two threads come together lower down.
    const off = aside * (1 - rise(0.3, 1, u)) + 1.3 * hills((from + i) / 8, seed, 31) + 0.55 * hills((from + i) / 2.9, seed, 32)
    return [x + way[2] * off, z - way[0] * off, way[0], way[2]]
  })
  for (const k of [-1, 0, 1]) line.forEach(([x, z, wx, wz], i) => {
    const u = i / (many - 1), half = wide * (0.55 + 0.45 * Math.abs(hills((from + i) / 3.3, seed, 33)) * 2) * (1 - rise(0.72, 1, u)) + 0.004, px = x - wz * half * k, pz = z + wx * half * k
    points.push([px, site.land(px, pz) + (k ? 0.01 : 0.03 + 0.022 * hills((from + i) * 0.83, seed, 34)), pz])
  })
  site.draw((s) => skin(s, points, many, CLEAR, ALP.ice, { turn: true }), { seen: 90, flat: true })
}
export function melt(site: Site): void {
  thread(site, 0, 0, RILL.length - 1, 0.1, 3)
  thread(site, 1.5, 4, Math.floor(RILL.length * 0.45), 0.055, 7)
}
