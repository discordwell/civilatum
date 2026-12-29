import { rise } from '../../land/noise'
import type { Place } from '../../types'

/** fliplot final FINAL 2: the stunt park, a flat lot with a rim round it. */
export const flips: Place = {
  id: 'flips', file: 'fliplot final FINAL 2', x: 190, z: -150, rx: 78, rz: 74,
  land(x, z, y) {
    const r = Math.hypot((x - 190) / 62, (z + 150) / 56)
    return y < 0 ? y : 5 + 5.5 * rise(0.8, 1, r) * (1 - rise(1, 1.25, r)) + (y - 5) * rise(1, 1.3, r)
  },
  paint: (x, z) => (Math.hypot((x - 190) / 62, (z + 150) / 56) < 0.84 ? { floor: 'road', tint: [0.6, 0.52, 0.68] } : null),
  build() {},
}
