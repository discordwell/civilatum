import { hills, mix, rise } from '../../land/noise'
import { beyond, patch } from '../../land/patch'
import type { Paint, Place, RGB, Road } from '../../types'

const dirt: Paint = { floor: 'dirt' }
const gold: RGB = [0.98, 0.78, 0.35]
/** The hill with the daisies on it. */
const HILL = { x: -246, z: 120, r: 15, high: 6 }

const roads: readonly Road[] = [
  { id: 'trail.west', wide: 5, paint: dirt, points: [[-188, 97], [-214, 95], [-232, 87], [-262, 88], [-281, 102]] },
  { id: 'trail.herd', wide: 5, paint: dirt, steep: 13, bridge: false, points: [[-216, 81], [-222, 88], [-236, 97], [-246, 103], [-246, 118]] },
  { id: 'trail.north', wide: 3, paint: dirt, points: [[-232, 87], [-236, 74], [-236, 44], [-237, 34], [-256, 14], [-288, 8], [-312, 20]] },
]

/** How near a point is to the main street, which is level. */
const street = (x: number, z: number): number => Math.hypot(Math.max(0, Math.abs((x + 176) * 0.875 - (z - 90) * 0.485) - 18), (x + 176) * 0.485 + (z - 90) * 0.875)

/** trail_west_OLD: gold prairie in long waves, the river, a wooden town, and in the west the cape where the West is. */
export const trail: Place = {
  id: 'trail', file: 'trail_west_OLD', x: -236, z: 96, rx: 100, rz: 88, roads,
  land(x, z, y) {
    if (y < 2.5) return y
    const wave = 1.6 * Math.sin((0.8 * x + z) / 9) * rise(10, 22, street(x, z)) * rise(2.5, 4.6, y) * rise(60, 82, z)
    const hill = HILL.high * (1 - rise(3, HILL.r + 3, Math.hypot(x - HILL.x, z - HILL.z)))
    return mix(y, Math.max(y + wave, 6.2 + hill), beyond(x, z))
  },
  paint: (x, z, y, steep) => (patch(trail, x, z) > 0 && y > 2.2 && steep < 0.9 && z + x * 0.1 + hills(x / 14, z / 14, 51) * 5 > 26 ? { floor: 'grass', tint: gold } : null),
  build(site) {
    site.spot('view', -238, 76, (17 * Math.PI) / 180)
    site.spot('west', -300, 12, Math.PI * 0.94)
    site.spot('hill', HILL.x, HILL.z + 2, Math.PI / 2)
  },
}
