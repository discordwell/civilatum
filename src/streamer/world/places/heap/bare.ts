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
    // The hole, from where the ground breaks off: another floor than the layers, so that a line runs round it. Of one floor their colours ran down its walls in stripes.
    if (hollow(x, z)) return { floor: 'stone', tint: [0.3, 0.24, 0.36] }
    const snow = hills(x / 8, z / 8, 43) * 0.62 + hills(x / 3.4, z / 3.4, 44) * 0.38
    if (snow > 0.6 - (y - 9) * 0.034) return { floor: 'paper', tint: [0.62, 0.59, 0.56] }
    return { floor: 'card', tint: layerAt(y + hills(x / 12, z / 12, 45) * 0.7).tint }
  },
  // One sees far from up here.
  light: { haze: [170, 760] },
  layer: (x, z, y) => (outAt(x, z) > 92 || y > TERRACE.y - 0.4 ? null : layerAt(y).id),
  roads: [wide, gully, tea],
}
