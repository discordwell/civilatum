import { add, dice, sub } from '../../../../deadwatch/ending/mesh'
import { narrow } from '../../../ride/narrow'
import type { Place, V3 } from '../../../types'
import { bell } from '../../bells'
import { chicks } from '../../folk'
import { sixth } from './brood'
import { cock } from './cock'
import { eggs } from './egg'
import { lost } from './feather'
import { film } from './film'
import { flock, perch } from './flock'
import { house } from './house'
import { dim, haze, shafts } from './light'
import { BELL, BELL_SIZE, CLIMB, EAST, GROUND, HATCH, HEAP, HOUSE, LADDER, PLANKS, RIDGE, ROOF, ROOST, SOUTH, STREWN, TO_GATE, TRUNK, WAY_IN, WINDOW } from './plan'
import { CHICKS, straw } from './straw'
import { FLORA, land, paint, within, yard } from './yard'

// The hen yard: the valley of the dinosaurs. plan.ts says where everything is. .drafts/streamer/units/finished/hens.md

const N = Math.PI / 2, W = Math.PI
/** Where straw has been carried to: much of it round the heaps and before the ladder, some of it everywhere. */
function strewn(i: number): readonly [x: number, z: number] | null {
  const a = dice(i * 3 + 11) * 6.28, d = dice(i * 5 + 13), [x, z] = i % 5 === 0 ? [HEAP.x + Math.cos(a) * (6 + 9 * d), HEAP.z + Math.sin(a) * (6 + 8 * d)] : i % 5 === 1 ? [STREWN.x + Math.cos(a) * (4 + 9 * d), STREWN.z + Math.sin(a) * (3 + 7 * d)]
    : i % 5 === 2 ? [HATCH.x + Math.cos(a) * (2 + 6 * d), 113 + Math.sin(a) * (2 + 9 * d)] : [HOUSE.x + Math.cos(a) * 46 * Math.sqrt(d), 104 + Math.sin(a) * 38 * Math.sqrt(d)]
  return within(x, z) > 1.6 ? [x, z] : null
}
export const hens: Place = {
  id: 'hens', file: 'hens', x: -152, z: 100, rx: 56, rz: 46,
  land, paint, flora: FLORA,
  roads: [{ id: 'in', wide: 6, main: true, paint: { floor: 'dirt', tint: [0.52, 0.4, 0.27] }, points: WAY_IN }, { id: 'by', wide: 5, paint: { floor: 'dirt', tint: [0.5, 0.39, 0.27] }, points: TO_GATE }],
  // Only in the house it has a light of its own.
  light: {},
  now: dim,
  *build(site) {
    yield* house(site)
    yield* yard(site)
    yield* straw(site, strewn)
    yield
    lost(site, strewn)
    site.actor(flock)
    site.actor(cock)
    // At night they are under the white one.
    site.actor(chicks({ at: [-124, site.land(-124, 128), 128], home: [ROOST[0]![0], site.land(...ROOST[0]!), ROOST[0]![1]], range: 44 }))
    site.actor(eggs)
    sixth(site)
    site.actor(shafts)
    site.actor(haze)
    film(site)
    site.spot('gate', -103, 155, 2.2)
    site.spot('view', -103, 155, 2.2)
    // Coming down from the tree one has the sun behind all of it.
    site.spot('gold', -224, 88, -0.35)
    site.spot('hole', WAY_IN[0]![0], WAY_IN[0]![1], 2.4)
    site.spot('door', TO_GATE[1]![0], TO_GATE[1]![1], 2.0)
    // Whoever looks in at the gate or at the hole means to go in, and out again.
    for (const [id, all, k] of [['gate', TO_GATE, 2], ['hole', WAY_IN, 2]] as const) for (const back of [false, true]) { const [a, b] = back ? [all[k + 1]!, all[k - 1]!] : [all[k - 1]!, all[k + 1]!], [x, z] = all[k]!; site.lure({ id: `hens.${id}${back ? '.out' : '.in'}`, at: [x, site.land(x, z), z], way: Math.atan2(a[1] - b[1], b[0] - a[0]), gate: true }) }
    site.spot('trough', -130, 88, 2.6)
    site.spot('ladder', LADDER[0][0], LADDER[0][2] + 5, N)
    site.spot('in', HATCH.x, HOUSE.z + 9, N, HOUSE.floor + 0.2)
    site.spot('ridge', ROOF.east - 2.5, HOUSE.z, W, ROOF.ridge + 1)
    // Before the sixth nest (brood.ts).
    site.spot('chicks', CHICKS[0] - 6.4, CHICKS[2] + 3.9, 0.5, CHICKS[1] + 0.1)
    site.spot('nests', -152.8, 77.6, 1.5, HOUSE.floor + 0.3)
    site.spot('planks', -104.8, 118.8, 2.25)
    site.spot('trunk', TRUNK[0][0] + 1, TRUNK[0][2] + 0.5, -0.48, TRUNK[0][1] + 1.6)
    // Whoever does not steer is led: up the ladder and in, along the perch and out, up the trunk, along the ridge.
    const up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]], y = ROOF.ridge + RIDGE
    site.way({ id: 'up', points: [up([LADDER[0][0], GROUND, LADDER[0][2] + 4], 0.2), up(LADDER[0], 0.1), up(LADDER[1], 0.1), [HATCH.x, HOUSE.floor + 0.1, SOUTH - 4]], pull: 4 })
    site.rail(perch)
    site.way({ id: 'trunk', points: [up(TRUNK[0], 0.8), up(TRUNK[1], 0.8)], pull: 2.4 })
    const [low, high] = PLANKS as readonly [readonly [V3, V3], readonly [V3, V3]]
    site.way({ id: 'planks', points: [up(add(low[0], sub(low[1], low[0]), 0.13), 0.1), up(low[1], 0.1), up(high[0], 0.1), up(high[1], 0.1), ...CLIMB.slice(4)], pull: 2.6 })
    site.way({ id: 'ridge', points: [[ROOF.east + 0.5, y, HOUSE.z], [-152, y, HOUSE.z]], pull: 2.6 })
    narrow({ x: HATCH.x, z: SOUTH, yaw: N, wide: 6.2, long: 2, low: 5 })
    narrow({ x: EAST, z: WINDOW.z, yaw: 0, wide: 5.8, long: 2, low: 5 })
    bell(site, { id: 'hens', at: BELL, note: 3, size: BELL_SIZE, yaw: 0 })
  },
}
