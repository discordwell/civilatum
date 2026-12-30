import { expect, it } from 'vitest'
import { box, turned } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import type { Input, MapDef, State, Wheel } from '../types'
import { create, step } from './engine'
import { park } from './park'

// A run is its seed and its keys, also while he hangs by his paws; and nobody is left hanging there, whatever becomes of him.

const roof: MapDef = {
  ...park, id: 'roof', half: 40, sea: null, paint: () => ({ floor: 'road' }), roads: [], waters: [], build: undefined, land: () => 0, start: { at: [0, 6, 0], yaw: 0 },
  places: [{ id: 'roof', file: 'roof', x: 0, z: 0, rx: 40, rz: 40, build: (site) => site.draw((s) => box(s, turned([0, 3, 0], 0), [20, 3, 5], [1, 1, 1]), { solid: true, floor: 'wood' }) }],
}
const w = buildNow(roof)
/** He goes over to his right, beside the edge of a roof six metres high. */
function tips(): State {
  const s = create(w, { seed: 5, ride: 'wheel', at: { at: [0, 6, 4.4], yaw: 0 }, found: ['duck', 'crown'] })
  Object.assign(s.ride, { v: 5, lean: 1.2, leanV: 2 })
  return s
}

it.each<[string, (s: State) => Input, boolean]>([
  ['the first key he presses pulls him up, and he has lost nothing', (s) => ({ drive: 1, squeak: s.tick === 70 }), true],
  ['with none he slips, falls, and is up again', () => ({ drive: 1 }), false],
])('hanging over an edge: %s; saved at any tick it goes on the same', (_name, key, saved) => {
  const one = tips()
  let other = tips(), fell = false, hung = false
  for (let i = 0; i < 600; i++) {
    step(w, one, key(one))
    if (i % 7 === 0) other = JSON.parse(JSON.stringify(other)) as State
    step(w, other, key(other))
    hung ||= one.hang?.phase === 'hangs'
    fell ||= !!one.fall
    if (i % 60 === 0) expect(JSON.parse(JSON.stringify(other))).toEqual(JSON.parse(JSON.stringify(one)))
    if (hung && !one.hang && !one.fall) break
  }
  expect([hung, fell]).toEqual([true, !saved])
  expect([one.hang ?? null, one.held ?? null, one.fall]).toEqual([null, null, null])
  expect([...one.hats].sort()).toEqual(['crown', 'duck'])
  if (saved) expect((one.ride as Wheel).at[1]).toBeCloseTo(6, 1)
})
