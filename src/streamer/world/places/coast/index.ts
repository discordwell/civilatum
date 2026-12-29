import { hills, rise } from '../../land/noise'
import { patch } from '../../land/patch'
import type { Place } from '../../types'

/** flamingos (made by ai): a beach, low dunes, and then the sea. */
export const coast: Place = {
  id: 'coast', file: 'flamingos (made by ai)', x: 0, z: -255, rx: 82, rz: 72,
  land: (x, z, y) => (y < 0.8 ? y : 0.8 + (y - 0.8) * 0.36 + Math.max(0, hills(x / 15, z / 9, 31)) * 1.6 * rise(0.8, 3, y)),
  paint: (x, z) => (patch(coast, x, z, 2) > 0 ? { floor: 'sand', tint: [1, 0.9, 0.7] } : null),
  build() {},
}
