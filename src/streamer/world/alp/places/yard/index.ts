import { hills, rise } from '../../../land/noise'
import type { Place, Weather } from '../../../types'
import { layCat } from '../../folk'
import { bench, BENCH } from './bench'
import { cans } from './cans'
import { store } from './cheeses'
import { blade, door, LOW } from './door'
import { wash } from './wash'
import { comes } from './water'
import { cellar as vault, DOOR, FLOOR, ROOM, walls, yard as stones } from './stone'

// Where it begins: the cellar he wakes in, its door, and the flagstones before the hut. .drafts/streamer/units/finished/yard.md

const S = -Math.PI / 2
/** The light in the cellar: what comes in at the door, and next to nothing else. Over the last metres to the door it is already that of the morning outside, brighter than it is: his eyes are used to the dark. */
const DARK: Partial<Weather> = { sun: LOW, glow: [1.6, 1.3, 0.9], shade: [0.27, 0.28, 0.34] }
/** Under the house: its land is not there, and hut keeps its own. */
export const cellar: Place = {
  id: 'cellar', file: 'cellar', x: (ROOM.x0 + ROOM.x1) / 2, z: (ROOM.z0 + ROOM.z1) / 2, rx: (ROOM.x1 - ROOM.x0) / 2, rz: (ROOM.z1 - ROOM.z0) / 2,
  land: () => NaN,
  light: {},
  now(s) {
    const [x, y, z] = s.ride.at
    return x > ROOM.x0 && x < ROOM.x1 && y < ROOM.crown && z < DOOR.in + 3 ? DARK : null
  },
  *build(site) {
    yield* vault(site)
    yield* store(site)
    site.actor(blade)
    site.spot('begin', 8, ROOM.z0 + 9, S, FLOOR)
    site.spot('gate', 14, 20, S, FLOOR)
    site.spot('view', 8, ROOM.z0 + 9, S, FLOOR)
  },
}
export const yard: Place = {
  id: 'yard', file: 'yard', x: 0, z: 100, rx: 80, rz: 44,
  // Back up beside the house to where the water comes out of the slope.
  roads: [{ id: 'yard.up', wide: 5.5, steep: 14, paint: { floor: 'dirt', tint: [0.62, 0.5, 0.38] }, points: [[-40, 101], [-58, 88], [-70, 70], [-80, 46], [-84, 20], [-82, -4], [-79, -26], [-72, -44], [-63, -47], [-60, -38]] }],
  // Between the stones it is turf and moss; round them trodden earth.
  paint(x, z) {
    const by = Math.max(Math.abs(x - 4) - 50, z - 88) + 5 * hills(x / 9, z / 9, 21)
    if (z < 52 || (Math.abs(x - 14) < 4.5 && z < 62)) return { floor: 'dirt', tint: [0.4, 0.34, 0.26] }
    if (by > 5) return null
    const k = rise(-0.4, 0.5, hills(x / 7, z / 7, 22))
    return { floor: 'grass', tint: [0.26 + 0.12 * k, 0.4 + 0.08 * k, 0.16 + 0.03 * k] }
  },
  *build(site) {
    yield* walls(site)
    yield* stones(site)
    site.actor(door)
    yield* bench(site)
    layCat(site, { at: [-26.5, BENCH.seat, BENCH.z1 - 1.95], yaw: 0 })
    yield* comes(site)
    cans(site)
    wash(site)
    site.spot('gate', 14, 56, S)
    site.spot('view', 14, 56, S)
  },
}
