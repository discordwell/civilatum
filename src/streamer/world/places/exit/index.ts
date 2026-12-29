import { hills, rise } from '../../land/noise'
import type { Place } from '../../types'

/** last exit DO NOT DELETE: a desert road under a storm that never left. */
export const exit: Place = {
  id: 'exit', file: 'last exit DO NOT DELETE', x: -190, z: -150, rx: 80, rz: 76,
  // Flat shelves of rock, and a dry valley through them from the north-east to the south-west.
  land(x, z, y) {
    const shelf = hills(x / 30, z / 30, 21)
    const high = y + 4.5 * rise(0.05, 0.16, shelf) + 6 * rise(0.42, 0.52, shelf)
    const valley = Math.abs((x + 190) * 0.62 + (z + 150) * 0.78 + Math.sin(x / 17) * 6)
    return y < 0 ? y : 3 + (high - 3) * rise(7, 24, valley)
  },
  paint: (_x, _z, y, steep) => (y < 0.5 ? null : steep > 0.7 ? { floor: 'stone', tint: [0.79, 0.38, 0.3] } : { floor: 'sand', tint: [0.95, 0.62, 0.38] }),
  build() {},
}
