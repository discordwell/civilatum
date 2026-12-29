import { mix, rise } from '../../land/noise'
import { beyond, patch } from '../../land/patch'
import type { Place, Road } from '../../types'

const roads: readonly Road[] = [
  { id: 'exit.main', wide: 10, bridge: false, points: [[-142, -112], [-165, 12, -130.3], [-200, 12, -158], [-247, 12, -195]] },
  { id: 'exit.side', wide: 7, points: [[-165, -130], [-178, -123], [-197, -115], [-218, -118], [-228, -137], [-225, -160], [-223, -176]] },
]

/** last exit DO NOT DELETE: flat desert high over the sea, and a road that ends in the air. */
export const exit: Place = {
  id: 'exit', file: 'last exit DO NOT DELETE', x: -196, z: -150, rx: 94, rz: 78, roads,
  land: (x, z, y) => mix(y, 12, beyond(x, z) * rise(0, 6, y)),
  paint: (x, z, y, steep) => (patch(exit, x, z, 0, 5) < 0 || y < 0.75 ? null
    : steep > 0.7 ? { floor: 'stone', tint: [0.9, 0.46, 0.35] } : { floor: 'sand', tint: [1, 0.68, 0.43] }),
  build(site) {
    site.spot('view', -168, -149, 2.47)
    site.spot('end', -238, -188, 2.47)
  },
}
