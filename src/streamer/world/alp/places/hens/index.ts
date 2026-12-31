import { dice } from '../../../../deadwatch/ending/mesh'
import type { Place } from '../../../types'
import { bell } from '../../bells'
import { house } from './house'
import { GROUND, HATCH, HEAP, HOUSE, LADDER, ROOF, STREWN, TRUNK, WAY_IN } from './plan'
import { straw } from './straw'
import { FLORA, land, paint, within, yard } from './yard'

// The hen yard: the valley of the dinosaurs. plan.ts says where everything is. .drafts/streamer/units/finished/hens.md

const N = Math.PI / 2, W = Math.PI, E = 0
/** Where straw has been carried to: much of it round the heaps and before the ladder, some of it everywhere. */
function strewn(i: number): readonly [x: number, z: number] | null {
  const a = dice(i * 3 + 11) * 6.28, d = dice(i * 5 + 13), [x, z] = i % 5 === 0 ? [HEAP.x + Math.cos(a) * (6 + 9 * d), HEAP.z + Math.sin(a) * (6 + 8 * d)] : i % 5 === 1 ? [STREWN.x + Math.cos(a) * (4 + 9 * d), STREWN.z + Math.sin(a) * (3 + 7 * d)]
    : i % 5 === 2 ? [HATCH.x + Math.cos(a) * (2 + 6 * d), 113 + Math.sin(a) * (2 + 9 * d)] : [HOUSE.x + Math.cos(a) * 46 * Math.sqrt(d), 104 + Math.sin(a) * 38 * Math.sqrt(d)]
  return within(x, z) > 1.6 ? [x, z] : null
}
export const hens: Place = {
  id: 'hens', file: 'hens', x: -152, z: 100, rx: 56, rz: 46,
  land, paint, flora: FLORA,
  *build(site) {
    yield* house(site)
    yield* yard(site)
    yield* straw(site, strewn)
    site.spot('gate', -104, 158, N)
    site.spot('view', -104, 158, N)
    site.spot('hole', WAY_IN[0]![0], WAY_IN[0]![1], 2.4)
    site.spot('trough', -130, 88, 2.6)
    site.spot('ladder', LADDER[0][0], LADDER[0][2] + 5, N)
    site.spot('in', HATCH.x, HOUSE.z + 9, N, HOUSE.floor + 0.2)
    site.spot('ridge', ROOF.east - 2.5, HOUSE.z, W, ROOF.ridge + 1)
    site.spot('trunk', TRUNK[0][0] + 1, TRUNK[0][2] + 0.5, E - 0.5, TRUNK[0][1] + 1.6)
    bell(site, { id: 'hens', at: [ROOF.west - 1.6, ROOF.ridge + 7, HOUSE.z], note: 3 })
    void GROUND
  },
}
