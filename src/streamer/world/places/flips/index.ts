import { mix, rise } from '../../land/noise'
import { beyond } from '../../land/patch'
import type { Place } from '../../types'

/** How far outside the lot a point is, in metres: 120 by 108, its corners round. */
export function outside(x: number, z: number): number {
  const [dx, dz] = [Math.abs(x - 194) - 30, Math.abs(z + 152) - 24]
  return Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz)) - 30
}

/** fliplot final FINAL 2: the stunt park, a flat lot over the sea. Its rim, a quarter pipe, stands on the last metres. */
export const flips: Place = {
  id: 'flips', file: 'fliplot final FINAL 2', x: 194, z: -152, rx: 72, rz: 64,
  land: (x, z, y) => mix(y, 8, beyond(x, z) * (1 - rise(4, 10, outside(x, z))) * rise(0, 5, y)),
  paint: (x, z) => (outside(x, z) < 0 ? { floor: 'road', tint: [0.6, 0.45, 0.66] } : null),
  build(site) {
    site.spot('view', 146, -114, 0.67)
  },
}
