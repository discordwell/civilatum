import { hills, rise } from '../../../land/noise'
import type { Place, Weather } from '../../../types'
import { band, high, mown, trodden } from '../../flora/sown'
import { bench } from './bench'
import { swallow } from './birds'
import { cans } from './cans'
import { HIS, store } from './cheeses'
import { blade, door, LOW } from './door'
import { wash } from './wash'
import { hangs } from './lamp'
import { leads } from './leads'
import { doorbell } from './doorbell'
import { comes } from './water'
import { cellar as vault, DOOR, FLOOR, ROOM, walls, yard as stones } from './stone'

// Where it begins: the cellar he wakes in, its door, and the flagstones before the hut. .drafts/streamer/units/finished/yard.md

const S = -Math.PI / 2
/** The light in the cellar: what comes in at the door, and next to nothing else. Over the last metres to the door it is already that of the morning outside, brighter than it is: his eyes are used to the dark. */
const DARK: Partial<Weather> = { sun: LOW, glow: [2.1, 1.78, 1.32], shade: [0.3, 0.33, 0.42] }
/** Under the house: its land is not there, and hut keeps its own. */
export const cellar: Place = {
  id: 'cellar', file: 'cellar', x: (ROOM.x0 + ROOM.x1) / 2, z: (ROOM.z0 + ROOM.z1) / 2, rx: (ROOM.x1 - ROOM.x0) / 2, rz: (ROOM.z1 - ROOM.z0) / 2,
  land: () => NaN,
  light: {}, timeless: 'day',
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
  // Short in the joints and where they walk; high on both sides of the way to the edge, but for the gap through which one sees from the door that there is nothing behind it.
  flora: [
    { ...mown(4, 80, 78, 34), damp: 0.55 },
    { ...trodden(4, 70, 52, 23), grass: 0.42, thick: 0.95, damp: 0.75, flowers: 0 }, band('poppy', [[17, 112], [34, 109], [50, 113], [64, 120], [76, 129]], 5.5, 1.6, 2.5),
    // Behind the sheets on the line stands no red: one head of it looks out between them.
    { at: [40, 73], size: 12, flowers: 0 },
    { ...high(-32, 130, [14, 24], 7), soft: 6 }, { ...high(42, 139, [13, 21], 6.4), soft: 5 }, { ...high(-52, 126, [12, 16], 5.6), soft: 6 }, { ...mown(3, 128, 15, 26), grass: 0.9, damp: 0.5, soft: 6 },
  ],
  *build(site) {
    yield* walls(site)
    yield* stones(site)
    site.actor(door)
    site.spot('gate', 14, 56, S)
    site.spot('view', 14, 56, S)
    // What the first minute asks for (games/alp/wake.ts): where he sleeps and to which side his cheese shows its face, where he stands then, and where he is out; and whoever only holds W finds the door.
    site.spot('bed', HIS.x + 0.1, HIS.z, 0, HIS.y)
    site.spot('aisle', 9, -28.5, S, FLOOR)
    site.spot('door', 14, DOOR.out + 4, S, FLOOR)
    site.way({ id: 'yard.out', pull: 7, points: [[9, FLOOR, -34], [9, FLOOR, -6], [10.5, FLOOR, 16], [13.4, FLOOR, 32], [14.2, FLOOR, 42], [14, 22.2, 51]] })
    doorbell(site)
  },
  // Nobody sees any of it before he is out: on the page of its own it comes while he wakes (cheese/alp/places.ts).
  *more(site) {
    yield* bench(site)
    site.actor(swallow)
    yield* comes(site)
    cans(site)
    leads(site)
    hangs(site)
    wash(site)
  },
}
