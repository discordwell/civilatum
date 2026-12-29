import type { Place } from '../../types'

/** trail_west_OLD: gold prairie in long waves, the river, a wooden town. */
export const trail: Place = {
  id: 'trail', file: 'trail_west_OLD', x: -215, z: 110, rx: 80, rz: 74,
  land: (x, z, y) => y * 0.75 + 1.2 + Math.sin((x * 0.8 + z) / 11) * 1.5 * Math.min(1, Math.max(0, (y - 2) / 3)),
  paint: (_x, _z, y, steep) => (y > 2.4 && steep < 0.8 ? { floor: 'grass', tint: [0.96, 0.76, 0.34] } : null),
  build() {},
}
