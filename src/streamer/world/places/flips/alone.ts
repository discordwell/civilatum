import { island } from '../../land/island'
import { mix, rise } from '../../land/noise'
import type { MapDef } from '../../types'
import { flips, flipsThen } from './index'

/** The stunt park alone: the same place at the same point of the map, and round it nothing but the sea. */
export const flipsAlone: MapDef = {
  id: 'flips', half: 344, sea: 0, places: [flips],
  land(x, z) {
    const out = Math.max(Math.abs(x - flips.x) - flips.rx, Math.abs(z - flips.z) - flips.rz)
    return out > 24 ? -7 : mix(island.land(x, z), -7, rise(2, 22, out))
  },
  paint: island.paint,
  weather: { ...island.weather, ...flipsThen.light },
  start: { at: [139.8, 17, -150], yaw: 0 },
}
