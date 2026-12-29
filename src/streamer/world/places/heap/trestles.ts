import { add, cross, unit } from '../../../deadwatch/ending/mesh'
import type { Rail, Site, V3 } from '../../types'
import { lineOf, onLine } from '../../ride/rails'
import { pencil } from './screen'

// Three pairs of crossed pencils between the mountain and the plate, with nothing on them. What are they for?

/** Where the paper lies on them, in x and z; and how far apart their feet are. */
const FORKS = [[15.2, 110, 10], [17.6, 132, 10], [24, 157, 11]] as const

export function trestles(site: Site, receipt: Rail): void {
  const l = lineOf(receipt)
  for (const [x, z, apart] of FORKS) {
    let best = { far: Infinity, d: 0 }
    for (let d = 0; d < l.long; d += 1) {
      const { at } = onLine(l, d)
      const far = Math.hypot(at[0] - x, at[2] - z)
      if (far < best.far) best = { far, d }
    }
    const { at, go } = onLine(l, best.d)
    const side = unit([-go[2], 0, go[0]])
    // They cross two metres below the paper, and it lies on their points.
    const cross_: V3 = add(at, [0, 1, 0], -2.2)
    site.draw((s) => {
      for (const k of [-1, 1]) {
        const foot = add(add(at, side, (apart / 2) * k), [go[0], 0, go[2]], 0.75 * k)
        const low: V3 = [foot[0], site.land(foot[0], foot[2]) - 0.6, foot[2]]
        const way = unit([cross_[0] - low[0], cross_[1] - low[1], cross_[2] - low[2]])
        const long = Math.hypot(cross_[0] - low[0], cross_[1] - low[1], cross_[2] - low[2]) + 1.9
        const z3 = unit(cross(way, [go[0], 0, go[2]]))
        pencil(s, { o: add(low, way, long / 2), x: way, y: cross(z3, way), z: z3 }, long / 2, 0.55)
      }
    }, { solid: true, floor: 'wood', seen: 600 })
  }
}
