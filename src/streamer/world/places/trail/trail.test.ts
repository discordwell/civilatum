import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, eyeOf, step } from '../../ride'
import { person } from '../../ride/people'
import type { Input, State } from '../../types'
import { down } from './ground'
import { TOWN, type TownMe } from './rise'

const island = MAPS.island!
const w = buildNow({ ...island, places: island.places.filter((p) => p.id === 'trail' || !p.rx) })
const start = (x: number, y: number, z: number, yaw: number, seed = 1): State => create(w, { seed, ride: 'wheel', at: { at: [x, y, z], yaw } })
const wet = (s: State): number => (s.ride.kind === 'wheel' ? s.ride.wet : 0)

// No Way ran over it, its ropes held nobody, and a bend at its head threw out who came down to it: it is the only road to THE WEST.
it('whoever holds W is led over the footbridge to THE WEST and back, and a beginner gets over it dry', () => {
  for (const [x, y, z, yaw, there] of [[-232, 5, 87, 2.03, (s: State) => s.ride.at[0] < -290], [-296, 7.3, 11, 0.5, (s: State) => s.ride.at[2] > 82]] as const) for (const seed of [1, 2, 3]) {
    const s = start(x + (seed - 2) * 0.6, y, z, yaw, seed)
    let most = 0
    for (let t = 0; t < 1500 && !there(s); t++) {
      step(w, s, { drive: 1 })
      most = Math.max(most, wet(s))
    }
    expect([there(s), most]).toEqual([true, 0])
  }
  for (let seed = 1; seed <= 6; seed++) {
    const s = start(-236, 3.4, 79, Math.PI / 2, seed)
    const keys = person('beginner', seed, { points: [[-236, 76], [-236, 66], [-236, 56], [-236, 46], [-236, 38], [-236, 30]], leaps: [], loop: false })
    let most = 0
    for (let t = 0; t < 1800 && s.ride.at[2] > 40; t++) {
      step(w, s, keys(s))
      most = Math.max(most, wet(s))
    }
    expect([s.ride.at[2] <= 40, most]).toEqual([true, 0])
  }
})

// The planks came between the two, and the eye jumped into his face. (Before he falls it comes to three or four metres by itself: ride/eye.ts, 2026-12-31.)
it('the eye keeps its distance while the current carries him under the footbridge', () => {
  for (const [z, yaw, keys] of [[62, -2.36, { jump: true }], [62, 0, { drive: 1, lean: 1 }], [50, 3.14, { jump: true }], [48, 2.8, { drive: 1 }]] as readonly [number, number, Input][]) {
    const s = start(-230, -0.4, z, yaw)
    let near = 99
    for (let t = 0; t < 420; t++) {
      step(w, s, keys)
      const { at } = eyeOf(w, s), him = s.fall?.him.at ?? s.ride.at
      near = Math.min(near, Math.hypot(at[0] - him[0], at[2] - him[2]))
    }
    expect(near).toBeGreaterThan(3)
  }
})

// Half out of the water he was turned along the rock, and swam past it out to sea.
it('whoever has fallen off the footbridge and holds W gets up on the other side', () => {
  for (const x of [-232, -240]) for (const z of [46, 50, 54]) for (const yaw of [Math.PI / 2, Math.PI / 2 + 0.3]) {
    const s = start(x, -0.4, z, yaw, 5)
    let t = 0
    for (; t < 1500 && (s.fall || s.ride.air || s.ride.at[1] < 4.8); t++) step(w, s, { drive: 1 })
    expect(t).toBeLessThan(1500)
  }
})

const houses = (s: State): number[] => ['bank', 'saloon', 'undertaker', 'hotel'].map((id) => (s.cast[TOWN] as TownMe).leaves[id]!.b)
const LIES = Math.PI / 2

// The bank's door, the tour and everybody who rolls down the street rely on it.
it('the town stands before whoever comes in is half way down the street, lies down when he has gone, and stands again when he comes back', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: w.spots.trail! })
  step(w, s, {})
  expect(houses(s)).toEqual([LIES, LIES, LIES, LIES])
  for (let t = 0; t < 600 && s.ride.at[0] > down(24).x; t++) step(w, s, { drive: 1 })
  expect(houses(s)).toEqual([0, 0, 0, 0])
  const gone = create(w, { seed: 1, ride: 'wheel', at: { at: [-100, 8, 110], yaw: 0 } })
  gone.cast = s.cast
  for (let t = 0; t < 600; t++) step(w, gone, {})
  expect(houses(gone)).toEqual([LIES, LIES, LIES, LIES])
  const back = create(w, { seed: 2, ride: 'wheel', at: w.spots.trail! })
  back.cast = gone.cast
  for (let t = 0; t < 600 && back.ride.at[0] > down(24).x; t++) step(w, back, { drive: 1 })
  expect(houses(back)).toEqual([0, 0, 0, 0])
})

it('no house gets up under whoever stands on it, and through the door of the bank it is 1985', () => {
  const under = down(6.6, 14), out = start(-100, 8, 110, 0), s = start(under.x, 6.6, under.z, under.yaw)
  step(w, out, {})
  s.cast = out.cast
  for (let t = 0; t < 400; t++) step(w, s, {})
  expect([houses(s)[0], s.fall]).toEqual([LIES, null])
  // Who begins in the street finds it standing.
  const door = down(6.6, 1), in_ = start(door.x, 6.5, door.z, door.yaw + Math.PI / 2)
  step(w, in_, {})
  expect(houses(in_)).toEqual([0, 0, 0, 0])
  for (let t = 0; t < 240 && in_.style !== '1985'; t++) step(w, in_, { drive: 1 })
  expect(in_.style).toBe('1985')
})

// The street is a part of a circle, and on the hill the angle began again at nothing: it lay down behind whoever went up there (2026-12-30).
it('the town stands for whoever is on the hill, at the bridge or on the shore; the mountains lie down before whoever comes near them', () => {
  for (const [x, y, z, far] of [[-246, 9, 112, 0], [-236, 5, 80, 0], [-275, 5, 120, LIES], [-210, 7, 140, 0]] as const) {
    const s = start(x, y, z, 0)
    for (let t = 0; t < 60; t++) step(w, s, {})
    expect([x, z, (s.cast[TOWN] as TownMe).up, ...Object.values((s.cast[TOWN] as TownMe).leaves).map((l) => l.b)]).toEqual([x, z, true, 0, 0, 0, 0, far, far, far, far])
  }
})
