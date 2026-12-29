import { rise } from '../../land/noise'
import type { Place } from '../../types'

/** CAR GAME (1): the grey plate with its studs, on a hill. Everything begins here, and the first way is down. */
export const plate: Place = {
  id: 'plate', file: 'CAR GAME (1)', x: 0, z: 235, rx: 80, rz: 66,
  land: (_x, z, y) => (y < 2 ? y : y + (13 - y) * rise(178, 216, z)),
  paint: (x, z) => (Math.abs(x) < 52 && z > 216 && z < 284 ? { floor: 'plate', tint: [0.72, 0.76, 0.83] } : null),
  build() {},
}
