import { describe, expect, it } from 'vitest'
import { buildNow } from '../land/build'
import type { State, Wheel } from '../types'
import { create, step } from './engine'
import { COURSE, LEAPS, park } from './park'
import { person } from './people'

// What the stream relies on: a run is its seed and its keys, it can be put away and taken out again at any tick, and who
// lets go of the keys is safe.

const w = buildNow(park)
const route = { points: COURSE, leaps: LEAPS, loop: true }
const begin = (seed: number): State => create(w, { seed, ride: 'wheel', at: w.spots['park.kerbs']! })

describe('the ride', () => {
  it('goes on the same after it was saved, also in the middle of a fall, in the air and in the water', () => {
    let [one, other] = [begin(3), begin(3)]
    const [a, b] = [person('beginner', 3, route), person('beginner', 3, route)]
    const seen = new Set<string>()
    for (let i = 0; i < 60 * 150; i++) {
      step(w, one, a(one))
      if (i % 7 === 0) other = JSON.parse(JSON.stringify(other)) as State
      step(w, other, b(other))
      if (one.fall) seen.add('fall')
      if ((one.ride as Wheel).air) seen.add('air')
      if (one.rail) seen.add('rail')
      if (i % 500 === 0) expect(other).toEqual(JSON.parse(JSON.stringify(one)))
    }
    expect(seen.size).toBe(3)
  })
  it('never lets anybody fall who has let go of the keys, wherever he stands in the park', () => {
    for (const [name, at] of Object.entries(w.spots)) for (let seed = 1; seed <= 3; seed++) {
      const s = create(w, { seed, ride: 'wheel', at })
      for (let i = 0; i < 1200; i++) step(w, s, {})
      expect(s.moments.filter((m) => m.kind === 'fall'), `${name}, seed ${seed}`).toEqual([])
    }
  })
})
