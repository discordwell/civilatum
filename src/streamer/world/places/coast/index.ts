import { hills } from '../../land/noise'
import type { Place } from '../../types'

/** flamingos (made by ai): a beach. */
export const coast: Place = {
  id: 'coast', file: 'flamingos (made by ai)', x: 0, z: -255, rx: 80, rz: 72,
  land: (x, z, y) => (y < 1 ? y : 1 + (y - 1) * 0.42 + Math.max(0, hills(x / 15, z / 9, 31)) * 1.4),
  paint: (_x, _z, y) => (y < 5 ? { floor: 'sand', tint: [1, 0.89, 0.7] } : null),
  build() {},
}
