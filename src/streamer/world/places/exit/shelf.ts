import { WORLD, type Sink } from '../../../deadwatch/ending/mesh'
import { at } from '../../../roll/props/kit'
import type { MapDef, Site } from '../../types'
import { house, garage, kennel, PAINTWORK } from './house'
import { PACKED, THINGS, tier, type ThingId } from './luggage'
import { barrier, cactus, caravan, church, dustbin, gantry, letterbox, rock, skull, table, tumbleweed } from './roadside'
import { ASLEEP, gullet, storm, tongue } from './storm'
import { canopy, kiosk, loo, oddments, priceBoard, pump } from './station'
import { pole, wire, hang } from './wires'

// Everything the desert is made of on one flat floor, to look at: ?game=streamer&only=world-places-exit&look=<name>.

type Row = readonly [name: string, x: number, z: number, size: number, draw: (s: Sink, f: typeof WORLD) => void, yaw?: number]
const row = (z: number, list: readonly ThingId[]): Row[] => list.map((id, i) => [id, i * 5, z, 2.6, (s, f) => THINGS[id].draw(s, f)])
/** Name, where, how big a picture it needs, and what. */
export const SHELF: readonly Row[] = [
  ...row(0, [...new Set(PACKED)]), ...row(-6, ['piano', 'clock', 'armchair']),
  ['cake', 20, -6, 6, (s, f) => { for (let i = 0; i < 7; i++) tier(s, at(f, [0, i * 0.8, 0]), i) }],
  ['station', 0, 40, 22, (s, f) => {
    canopy(s, f)
    pump(s, at(f, [0, 0, 0]))
    oddments(s, at(f, [-2.4, 0, 0]))
    kiosk(s, at(f, [0, 0, -12], -Math.PI / 2))
    loo(s, at(f, [10, 0, -11], -Math.PI / 2), 0.5)
    priceBoard(s, at(f, [13, 0, 6.5]))
  }],
  ['pump', 30, 16, 3, pump, -1.2], ['kiosk', 40, 30, 10, kiosk, -1.2], ['loo', 60, 30, 6, (s, f) => loo(s, f, 1.1), -1.2],
  ['house', 80, 30, 16, (s, f) => house(s, f), -1.2], ['half', 110, 30, 16, (s, f) => house(s, f, PAINTWORK[0], 1, true), -1.2],
  ['garage', 130, 30, 8, garage, -1.2], ['kennel', 14, 16, 3, kennel, -1.2],
  ['street', 180, 40, 40, (s, f) => { for (let i = 0; i < 5; i++) house(s, at(f, [0, 0, i * 18 - 36]), PAINTWORK[i], i % 2) }],
  ['church', 80, 0, 14, (s, f) => church(s, f, 0.3), -1.2],
  ['gantry', 60, 60, 16, gantry], ['barrier', 100, 0, 7, barrier, 2], ['caravan', 115, 0, 6, caravan, 0], ['table', 122, 0, 2, table],
  ['wires', 100, 60, 18, (s, f) => {
    pole(s, at(f, [-10, 0, 0]))
    pole(s, at(f, [10, 0, 0], 0.1))
    wire(s, hang([-10, 9, 0], [10, 9, 0], 0.8).map((p) => [f.o[0] + p[0], f.o[1] + p[1], f.o[2] + p[2]]))
  }],
  ['storm', -80, 60, 36, (s, f) => { storm(s, f); gullet(s, f); tongue(s, f) }, -1.2],
  ['awake', -160, 60, 36, (s, f) => { storm(s, f, { ...ASLEEP, full: 1, open: [1, 0.3], brow: 0.6, bubble: 2.6 }); gullet(s, f); tongue(s, f) }, -1.2],
  ['cactus', 130, 0, 6, (s, f) => { for (const i of [0, 1, 2]) cactus(s, at(f, [i * 3 - 3, 0, 0]), i) }],
  ['rock', 142, 0, 6, (s, f) => { for (const i of [0, 1]) rock(s, at(f, [i * 5 - 2.5, 0, 0]), i) }],
  ['small', 154, 0, 5, (s, f) => {
    letterbox(s, at(f, [-3, 0, 0], -1))
    dustbin(s, at(f, [-1, 0, 0]))
    skull(s, at(f, [1, 0, 0], -0.8))
    tumbleweed(s, at(f, [3, 0.7, 0]))
  }],
]

export const shelf: MapDef = {
  id: 'exit-shelf', half: 260, land: () => 0, sea: null,
  paint: (x, z) => ({ floor: 'sand', tint: (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? [0.99, 0.66, 0.42] : [0.98, 0.63, 0.39] }),
  weather: { top: [0.34, 0.24, 0.54], low: [1, 0.54, 0.29], sun: [-0.55, 0.6, 0.58], glow: [1.1, 0.96, 0.8], shade: [0.62, 0.46, 0.78], haze: [90, 300], clouds: 0.4, rain: 0 },
  start: { at: [0, 0, 6], yaw: Math.PI / 2 },
  places: [{ id: 'shelf', file: 'shelf', x: 0, z: 0, rx: 260, rz: 260, build(site: Site) {
    for (const [name, x, z, , draw, yaw = 0] of SHELF) {
      site.draw((s) => draw(s, at(WORLD, [x, 0, z], yaw)))
      site.spot(name, x, z, Math.PI / 2, 0)
    }
  } }],
}

