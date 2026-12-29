import { mix, rise } from '../../land/noise'
import type { Place } from '../../types'

/** From 0 in its middle to 1 at the foot of its rim. */
const out = (x: number, z: number): number => Math.hypot((x - 192) / 56, (z + 152) / 50)

/** fliplot final FINAL 2: the stunt park, a flat lot in a bowl. Its rim is a wave one can ride, and highest towards the sea. */
export const flips: Place = {
  id: 'flips', file: 'fliplot final FINAL 2', x: 192, z: -152, rx: 80, rz: 76,
  land(x, z, y) {
    if (y < 0) return y
    const r = out(x, z)
    const far = rise(-0.4, 0.9, ((x - 192) * 0.78 - (z + 152) * 0.63) / 56)
    const rim = 5 + mix(4, 10, far) * rise(0.86, 1.2, r)
    return r < 1.2 ? rim : mix(rim, y, rise(1.24, 1.5, r))
  },
  paint: (x, z) => (out(x, z) < 0.9 ? { floor: 'road', tint: [0.66, 0.55, 0.72] } : null),
  build() {},
}
