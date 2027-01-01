import type { Place, Site } from '../../../types'
import { drift, nothing, type Sown } from '../../flora/sown'
import { lies } from '../../../draw/alp/worn'
import { mix, rise } from '../../../land/noise'
import { eagle } from './eagle'
import { rings } from './rings'
import { station } from './cable'
import { CAIRN, cairn } from './cairn'
import { HOMES, marmots } from './marmots'
import { eyes } from './eyes'
import { needle } from './needle'
import { melt } from './melt'
import { besideSnow, DRIFT, MOUND, PATH, RILL, ROOF, snowOver } from './plan'
import { sledge } from './sledge'
import { snow } from './snow'
import { snowball } from './roll'
import { stones } from './stone'

// The highest and the barest of the alp: stone, light, air, the last snow, and the wire that goes out over the clouds.

/** All that has to do with the snow: where it lies nothing grows; beside it the ground is bare and wet, then comes grass that still lies as it was pressed, brown, and a few metres on it stands and is green. */
const SNOW = { at: [167, -312], size: [112, 58], flowers: 0 } as const, beside = (to: (off: number) => number): Sown['by'] => (ground) => { const off = besideSnow(ground); return (x, z) => to(off(x, z)) }
/** The same round a heap of earth: on it nothing, and what has rolled down from it lies in the grass. */
const dug = (x: number, z: number, r: number): readonly Sown[] => [{ at: [x, z], size: r + 3.4, soft: 1.6, grass: 0.24, damp: 1, flowers: 0 }, { at: [x, z], size: r + 1.6, soft: 3, thick: 0 }]
const FLORA: readonly Sown[] = [
  // Turf like fur: nobody lets anything grow high up here, neither the wind nor the marmots.
  { at: [158, -298], size: [126, 72], soft: 9, grass: 0.5, thick: 1, damp: 0.42, flowers: { daisy: 0, clover: 0.1, dandelion: 0, clock: 0, buttercup: 0.05, bellflower: 0.12, yarrow: 0, plantain: 0, poppy: 0, cornflower: 0, sorrel: 0, aster: 0.1 } },
  { at: [158, -298], size: [124, 70], flowers: { gentian: 0.1, edelweiss: 0.05, campion: 0.12, houseleek: 0.02 } },
  drift('gentian', 92, -266, 11, 0.9), drift('gentian', 131, -284, 9, 0.8), drift('gentian', 216, -309, 9, 0.8), drift('gentian', 246, -285, 8, 0.7), drift('gentian', 160, -302, 8, 0.6),
  drift('edelweiss', 129, -272, 8, 0.8), drift('edelweiss', 250, -262, 9, 0.8), drift('edelweiss', 101, -292, 5, 0.6), drift('edelweiss', 232, -314, 7, 0.6),
  drift('campion', 118, -279, 8, 0.6), drift('campion', 222, -302, 9, 0.6), drift('campion', 262, -262, 7, 0.7), drift('houseleek', 152, -280, 7, 0.4), drift('houseleek', 240, -270, 8, 0.4),
  { ...SNOW, grass: 0.24, damp: 1, by: beside((off) => 1 - rise(3.4, 5.4, off)) }, { ...SNOW, thick: 0, by: beside((off) => 1 - rise(0.4, 4, off)) },
  { at: [0, 0], along: RILL.filter((_, i) => i % 15 === 0), size: 2.4, soft: 1.8, grass: 0.24, damp: 1 },
  // Under the roof over the path it is as dark as in a cellar.
  { at: [0, 0], along: Array.from({ length: 9 }, (_, i) => { const { x, z } = PATH.at(ROOF.from + ((ROOF.to - ROOF.from) * i) / 8); return [x, z] as const }), size: 8.4, soft: 2, grass: 0, thick: 0, flowers: 0 },
  nothing(CAIRN.x, CAIRN.z, 7.5), ...HOMES.flatMap(([x, z, size]) => dug(x, z + 0.8, 3.7 * size)), ...dug(MOUND.x, MOUND.z, 5),
]

export const rocks: Place = {
  id: 'rocks', file: 'rocks', x: 156, z: -304, rx: 128, rz: 76,
  flora: FLORA,
  land(x, z, y) {
    // Where the cairn stands the rock comes through.
    const c = Math.hypot(x - CAIRN.x, z - CAIRN.z)
    // And where the milk is loaded somebody has made the ground level, a long time ago.
    const level = 1 - rise(10, 19, Math.hypot((x - 251) * 0.9, (z + 254) * 0.62))
    return mix(y + (CAIRN.y - y) * (1 - rise(8, 17, c)), 91.6, level)
  },
  // Under the roof lies what the water has washed there: gravel, wet and grey.
  paint(x, z) {
    const p = PATH.near(x, z), up = -p.aside
    if (p.s > ROOF.from - 2 && p.s < ROOF.to + 2 && up > -7.4 && up < 9 && Math.abs(up) > 3.2) return { floor: 'stone', tint: [0.5, 0.5, 0.49] }
    return Math.hypot(x - CAIRN.x, z - CAIRN.z) < 8.5 ? { floor: 'stone', tint: [0.52, 0.5, 0.46] } : null
  },
  roads: [{ id: 'rocks.station', wide: 7, steep: 14, main: true, paint: { floor: 'dirt', tint: [0.6, 0.5, 0.4] }, points: [[247.4, -284.9], [248.4, -275], [248.2, -265], [249, -257.5], [252, -251], [257.2, -246]] },
    { id: 'rocks.up', wide: 4.6, steep: 16, paint: { floor: 'dirt', tint: [0.56, 0.48, 0.4] }, points: [[228.8, -310.3], [238, -313.2], [246.5, -318.5], [251.5, -327], [250.5, -336.5], [243.5, -343], [237, -345.2]] },
    { id: 'rocks.to-cairn', wide: 3.6, steep: 14, paint: { floor: 'dirt', tint: [0.56, 0.48, 0.4] }, points: [[116, -289], [125, -286], [133, -282.2]] }],
  *build(site: Site) {
    const top = snowOver(site.land)
    const ice = yield* snow(site, top)
    rings(site, ice)
    melt(site)
    eagle(site, top)
    yield* stones(site, top)
    cairn(site)
    const run = sledge(site, top)
    site.way({ id: 'drift', pull: 5, points: Array.from({ length: 12 }, (_, i) => { const { x, z } = DRIFT.at((i / 11) * (DRIFT.long + 2)); return [x, Math.max(top(x, z), site.land(x, z)), z] as const }) })
    snowball(site)
    marmots(site)
    yield
    yield* station(site)
    yield* needle(site)
    eyes(site, run)
    const spot = (name: string, s: number, back = false): void => { const { x, z, way } = PATH.at(s); site.spot(name, x, z, Math.atan2(-way[1], way[0]) + (back ? Math.PI : 0)) }
    site.spot('gate', 84, -272, 0)
    site.spot('view', 84, -272, 0)
    // Whoever falls there has it on his coat.
    for (const [x, z, k] of [[150, -340, 20], [184, -345, 22], [112, -305, 11], [108, -285, 8]] as const) lies('snow', x, z, k)
    spot('ice', 27)
    spot('mouth', 12)
    site.spot('up', 236.5, -312.6, 0.35)
    site.spot('sledge', 206, -351.4, Math.PI, top(206, -351.4))
    // There the young one wants to be (alp/folk/settle.ts).
    site.spot('marmot.home', 119, -274.5, 0.6)
    site.spot('deck', 252.4, -250.6, -0.75)
    site.spot('wire', 248.5, -268, -1.55)
    site.spot('cairn', 121, -287.6, -0.3)
  },
}
