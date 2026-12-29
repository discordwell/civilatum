import { mix, rise } from '../../land/noise'
import { beyond } from '../../land/patch'
import type { Place, Water } from '../../types'
import { TRACK } from './track'

/** 1 in the middle of an ellipse, 0 from `soft` beyond its edge on. */
const blob = (x: number, z: number, rx: number, rz: number, soft: number): number => 1 - rise(1, 1 + soft / Math.min(rx, rz), Math.hypot(x / rx, z / rz))
const POND = { x: 270, z: 143 }
const pond: Water = { id: 'rally.pond', y: 2.9, box: [250, 112, 290, 174], inside: (x, z) => Math.hypot((x - POND.x) / 15, (z - POND.z) / 27) < 1.06 }

/** cone rally: the race track on its cape. A hill for the giant cone to lie on, a low infield so that one sees all of it. */
export const rally: Place = {
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 102, rz: 108,
  land(x, z, y) {
    let own = 5
    own = Math.max(own, 5 + 9 * blob(x - 249, z - 62, 14, 30, 24), 5 + 5 * blob(x - 222, z - 56, 9, 16, 14))
    own = mix(own, 12, blob(x - 285, z - 43, 18, 22, 12))
    own = mix(own, 1.3, blob(x - POND.x, z - POND.z, 11, 23, 4))
    return mix(y, own, beyond(x, z) * rise(0, 4, y))
  },
  roads: [...TRACK, { id: 'rally.infield', wide: 5, points: [[177, 89], [196, 101], [215, 110]], paint: { floor: 'dirt' } }],
  build(site) {
    site.water(pond)
    site.spot('view', 216, 105, (-6 * Math.PI) / 180)
  },
}
