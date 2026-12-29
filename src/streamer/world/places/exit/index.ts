import { hills, rise } from '../../land/noise'
import { patch } from '../../land/patch'
import type { Place } from '../../types'

/** last exit DO NOT DELETE: a desert road under a storm that never left. */
export const exit: Place = {
  id: 'exit', file: 'last exit DO NOT DELETE', x: -190, z: -150, rx: 82, rz: 78,
  // Flat shelves of rock, and a dry valley between them from the ring to the sea.
  land(x, z, y) {
    if (y < 0) return y
    const shelf = hills(x / 34, z / 34, 21) + hills(x / 12, z / 12, 22) * 0.16
    const high = y + 5 * rise(0, 0.07, shelf) + 6.5 * rise(0.36, 0.43, shelf)
    const valley = Math.abs((x + 190) * 0.62 - (z + 150) * 0.78 + Math.sin(x / 17) * 6)
    return 5 + (high - 5) * rise(9, 26, valley)
  },
  paint: (x, z, y, steep) => (patch(exit, x, z, 2) < 0 || y < 0.5 ? null
    : steep > 0.6 ? { floor: 'stone', tint: [0.88, 0.45, 0.34] } : { floor: 'sand', tint: [1, 0.67, 0.42] }),
  build() {},
}
