// What the island is here before anything has been set down on it: places/first.ts.
import { hills } from '../../land/noise'
import { river } from '../../land/river'
import type { Bare } from '../../types'
import { gully, hollow, land, layerAt, outAt, tea, TERRACE, wide } from './shape'

export const bareHeap: Bare = {
  id: 'heap', file: 'Trash', x: 0, z: 0, rx: 112, rz: 112, land,
  // What missed lies on it, the thicker the higher; between it one sees the layers.
  paint(x, z, y) {
    const r = outAt(x, z)
    if (r > 94 || river(x, z).d < 14) return null
    if (r < TERRACE.r + 1) return { floor: 'paper', tint: [0.65, 0.62, 0.59] }
    // The hole, from where the ground breaks off: another floor than the layers, so that a line runs round it. Of one floor their colours ran down its walls in stripes. It has to stay
    // stone: that shakes whoever falls in, and card does not.
    if (hollow(x, z)) return { floor: 'stone', tint: [0.33, 0.27, 0.28] }
    const snow = hills(x / 8, z / 8, 43) * 0.62 + hills(x / 3.4, z / 3.4, 44) * 0.38
    if (snow > 0.6 - (y - 9) * 0.034) return { floor: 'paper', tint: [0.5, 0.46, 0.45] }
    const [cr, cg, cb] = layerAt(y + hills(x / 12, z / 12, 45) * 0.7).tint
    return { floor: 'card', tint: [cr * 0.68, cg * 0.62, cb * 0.7] }
  },
  // One sees far from up here.
  // And in the dust over all of it the light is that of the end of an afternoon.
  light: { low: [1, 0.89, 0.71], glow: [1.17, 1.01, 0.83], shade: [0.62, 0.56, 0.84], haze: [160, 740] },
  layer: (x, z, y) => (outAt(x, z) > 92 || y > TERRACE.y - 0.4 ? null : layerAt(y).id),
  roads: [wide, gully, tea],
}
