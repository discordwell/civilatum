import { patch } from '../../land/patch'
import { rise } from '../../land/noise'
import type { Place } from '../../types'

/** trail_west_OLD: gold prairie in long waves, the river, a wooden town. */
export const trail: Place = {
  id: 'trail', file: 'trail_west_OLD', x: -215, z: 110, rx: 80, rz: 74,
  land: (x, z, y) => y + (6.4 + Math.sin((x * 0.8 + z) / 11) * 1.7 - y) * rise(2, 5.5, y),
  paint: (x, z, y, steep) => (patch(trail, x, z) > 0 && y > 2.2 && steep < 0.85 ? { floor: 'grass', tint: [0.98, 0.78, 0.35] } : null),
  build() {},
}
