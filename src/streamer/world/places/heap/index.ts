import { hills, mix, rise } from '../../land/noise'
import { river } from '../../land/river'
import type { Paint, Place, RGB, Road } from '../../types'

/**
 * The bare mountain: from 8 m at its foot in a straight line to the terrace at 40, too steep to climb but for its roads. The basket's
 * foot stands on the terrace.
 */
function cone(x: number, z: number): number {
  const r = Math.hypot(x, z)
  const bearing = ((Math.atan2(x, z) * 180) / Math.PI + 360) % 360
  const edge = 33 + 3 * rise(228, 242, bearing) * (1 - rise(303, 317, bearing))
  if (r < edge) return 40
  return Math.min(40, 40 - (32 * (r - edge)) / (88 - edge)) + hills(x / 9, z / 9, 41) * 1.1 * rise(edge, edge + 10, r) * (1 - rise(78, 92, r))
}

/** The six layers, oldest at the bottom: which place each is from, and its colour. */
const LAYERS: readonly (readonly [top: number, tint: RGB])[] = [
  [12, [0.66, 0.71, 0.8]], [18, [0.86, 0.66, 0.38]], [24, [0.44, 0.46, 0.58]], [29, [0.96, 0.75, 0.7]], [35, [0.45, 0.62, 0.86]], [99, [0.74, 0.67, 0.85]]]
const layer = (x: number, z: number, y: number): RGB => LAYERS.find(([top]) => y + hills(x / 12, z / 12, 43) * 1.2 < top)![1]
const FLOORS: readonly (readonly [top: number, paint: Paint])[] = [[12, { floor: 'plate' }], [18, { floor: 'wood' }], [24, { floor: 'road' }], [29, { floor: 'sand' }],
  [35, { floor: 'rubber', tint: [0.3, 0.5, 0.82] }], [99, { floor: 'road', tint: [0.34, 0.33, 0.44] }]]

/** The wide way: three quarters of a turn to the left, from the spoke in the south to the terrace. */
const wide: Road = {
  id: 'heap.wide', wide: 8, steep: 9,
  points: [[-4, 112], [7, 97], [21, 8, 85], [47, 13, 65], [61, 17, 39], [65, 21, 12], [58, 25, -12], [45, 28, -30], [28, 31, -40], [10, 33, -43], [-6, 36, -40], [-19, 38, -31],
    [-26, 40, -20]],
  // Its floor is that of the layer it goes through.
  paint: (x, z) => FLOORS.find(([top]) => cone(x, z) < top)![1],
}
/** What the paper balls have worn into the west side. */
const gully: Road = { id: 'heap.gully', wide: 7, dish: 1.3, steep: 40, paint: { floor: 'paper' }, points: [[-40, 36, -8], [-66, 21.5, -12], [-91, 7.4, -16], [-97, -18]] }

/** The trash: the mountain in the middle. */
export const heap: Place = {
  id: 'heap', file: 'Trash', x: 0, z: 0, rx: 112, rz: 112,
  land(x, z, y) {
    const r = Math.hypot(x, z)
    if (r > 97) return y
    // The river comes out of its west side.
    return mix(cone(x, z), y, Math.max(rise(86, 96, r), 1 - rise(12, 19, river(x, z).d)))
  },
  paint(x, z, y, steep) {
    if (Math.hypot(x, z) > 90 || river(x, z).d < 14) return null
    if (y > 39) return { floor: 'paper' }
    const paper = hills(x / 5, z / 5, 44) > mix(0.75, 0.05, rise(10, 38, y))
    return paper && steep > 0.3 ? { floor: 'paper', tint: [0.96, 0.95, 0.94] } : { floor: 'card', tint: layer(x, z, y) }
  },
  roads: [wide, gully],
  build(site) {
    site.spot('foot', 0, 98, Math.PI / 2)
    site.spot('view', -12, 30, (-70 * Math.PI) / 180)
  },
}
