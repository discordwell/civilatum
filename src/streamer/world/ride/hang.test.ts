import { expect, it } from 'vitest'
import { box, turned } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import type { Input, MapDef, State, V3, Wheel } from '../types'
import { stick } from '../isle/pocket/rules'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { beginFall } from './fall'
import { park } from './park'

// A run is its seed and its keys, also while he hangs by his paws; and nobody is left hanging there, whatever becomes of him.

/** `car`: how far along the edge somebody with luggage up to the roof has parked beside it. */
const roof = (car?: number): MapDef => ({
  ...park, id: 'roof', half: 40, sea: null, paint: () => ({ floor: 'road' }), roads: [], waters: [], build: undefined, land: () => 0, start: { at: [0, 6, 0], yaw: 0 },
  places: [{ id: 'roof', file: 'roof', x: 0, z: 0, rx: 40, rz: 40, build(site) {
    site.draw((s) => box(s, turned([0, 3, 0], 0), [20, 3, 5], [1, 1, 1]), { solid: true, floor: 'wood' })
    if (car) site.actor({ id: 'car', at: [car, 0, 7.4], begin: () => 0, step() {}, draw() {}, hides: () => [{ shape: 'box', f: turned([car, 4, 7.4], 0), half: [2, 4, 1.6], floor: 'metal' }] })
  } }],
})
const w = buildNow(roof())
/** He goes over to his right, beside the edge of a roof six metres high. */
function tips(w0 = w): State {
  const s = create(w0, { seed: 5, ride: 'wheel', at: { at: [0, 6, 4.4], yaw: 0 }, found: ['duck', 'crown'] })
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

it('hanging over an edge with a balloon in his cheese: his paws slip, and he floats down with it', () => {
  const s = tips()
  stick(s, w, s.ride as Wheel, { kind: 'balloon', home: 'here', n: 0, tick: s.tick })
  let [hung, air, fast] = [false, 0, 0]
  for (let i = 0; i < 600; i++) {
    step(w, s, { drive: 1 })
    hung ||= s.hang?.phase === 'hangs'
    expect(s.fall).toBeNull()
    if (!hung || s.hang) continue
    if (!s.ride.air) break
    air++
    fast = Math.max(fast, -(s.ride as Wheel).vy)
  }
  expect([hung, air > 90, fast < 3]).toEqual([true, true, true])
  expect(s.ride.at[1]).toBeCloseTo(0, 0)
})

// The eye had looked at him through the roof of the family's car (2026-12-30).
it('hanging over an edge: a car stands there, and one looks at him from its other side', () => {
  const seen = (car?: number): V3 => {
    const there = car ? buildNow(roof(car)) : w, s = tips(there)
    s.cast.car = 0
    for (let i = 0; i < 200 && !s.hang; i++) step(there, s, { drive: 1 })
    return s.hang!.seen
  }
  const [a, b] = [seen(), seen(seen()[0])]
  expect(Math.hypot(a[0] - b[0], a[2] - b[2])).toBeGreaterThan(3)
})

// Whoever fell and was hanging from an edge a moment later had stopped the picture (somebody who tried to break the eye of the alp, 2027-01-01).
it('hanging over an edge right after a fall: the eye goes to him, and nothing breaks', () => {
  const s = tips()
  beginFall(w, s, 'tip')
  for (let i = 0; i < 30; i++) { step(w, s, {}); eyeOf(w, s) }
  s.fall = null
  Object.assign(s.ride, tips().ride)
  let far = Infinity
  for (let i = 0; i < 200 && !(s.hang && far < 5); i++) { step(w, s, { drive: 1 }); const e = eyeOf(w, s); if (s.hang) far = Math.hypot(...e.at.map((v, k) => v - s.hang!.seen[k]!)) }
  expect(s.hang).toBeTruthy()
  expect(far).toBeLessThan(5)
})
