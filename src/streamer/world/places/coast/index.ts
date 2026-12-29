import { hills, mix, rise } from '../../land/noise'
import { patch } from '../../land/patch'
import { rocks } from '../../land/shore'
import type { Place } from '../../types'

/** How far a point is inland of the bay's waterline. */
const dry = (x: number, z: number): number => z + 264 + 18 * (x / 85) ** 2
/** Grandma's hill, with its cliff to the sea. */
const HILL = { x: -80, z: -286, high: 8.5 }

/** flamingos (made by ai): a bay, firm wet sand along the water, and dunes the road is cut through. */
export const coast: Place = {
  id: 'coast', file: 'flamingos (made by ai)', x: 0, z: -255, rx: 100, rz: 72,
  land(x, z, y) {
    const d = dry(x, z)
    const beach = d < 0 ? Math.max(-6, d * 0.1) : Math.min(2.2, d * 0.045)
    const dune = Math.max(0, 1.1 + 2.6 * hills(x / 13, z / 11, 31)) * rise(-222, -211, z) * (1 - rise(-203, -190, z)) * rise(7, 15, Math.abs(x))
    const flat = Math.max(mix(beach, y, rise(-216, -190, z)) + dune, d < -30 ? rocks(x, z) : -7)
    return mix(flat, HILL.high, (1 - rise(4, 21, Math.hypot(x - HILL.x, z - HILL.z))) * rise(-299, -294, z))
  },
  paint(x, z, y, steep) {
    if (patch(coast, x, z, 2) < 0) return null
    if (steep > 0.9) return { floor: 'stone', tint: [0.93, 0.8, 0.68] }
    const d = dry(x, z)
    return d < 10 && y < 1 ? { floor: 'wet' } : Math.hypot(x - HILL.x, z - HILL.z) < 13 && y > 5 ? null : { floor: 'sand', tint: [1, 0.91, 0.73] }
  },
  roads: [{ id: 'coast.hill', wide: 2.4, steep: 14, dish: 0.05, paint: { floor: 'sand', tint: [0.95, 0.8, 0.58] },
    points: [[-66, 1.2, -265], [-80, 3.4, -267], [-92, 6, -276], [-91, 8, -286], [-83, 8.5, -289]] }],
  build(site) {
    site.spot('view', 0, -192, Math.PI / 2)
    site.spot('water', -40, -263, Math.PI)
    site.spot('grandma', -79, -288, Math.PI * 0.4)
  },
}
