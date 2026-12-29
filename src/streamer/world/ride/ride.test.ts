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

describe('the ride', () => {
  it('goes on the same after it was saved: in a fall, in the air, on a rail, in the water', () => {
    const seen = new Set<string>()
    for (const [spot, ticks] of [['park.kerbs', 6000], ['park.loop', 400], ['park.pond', 900]] as const) {
      const start = (): State => create(w, { seed: 3, ride: 'wheel', at: w.spots[spot]! })
      let [one, other] = [start(), start()]
      const [a, b] = [person('beginner', 3, route), person('beginner', 3, route)]
      for (let i = 0; i < ticks; i++) {
        step(w, one, spot === 'park.kerbs' ? a(one) : { drive: 1, lean: i > 150 && spot === 'park.pond' ? 1 : 0 })
        if (i % 7 === 0) other = JSON.parse(JSON.stringify(other)) as State
        step(w, other, spot === 'park.kerbs' ? b(other) : { drive: 1, lean: i > 150 && spot === 'park.pond' ? 1 : 0 })
        const r = one.ride as Wheel
        if (one.fall) seen.add('fall')
        if (r.air) seen.add('air')
        if (one.rail) seen.add('rail')
        if (r.wet) seen.add('water')
        if (i % 200 === 0) expect(JSON.parse(JSON.stringify(other))).toEqual(JSON.parse(JSON.stringify(one)))
      }
    }
    expect([...seen].sort()).toEqual(['air', 'fall', 'rail', 'water'])
  })
  it('never lets anybody fall who has let go of the keys, wherever he stands in the park', () => {
    for (const [name, at] of Object.entries(w.spots)) for (let seed = 1; seed <= 3; seed++) {
      const s = create(w, { seed, ride: 'wheel', at })
      for (let i = 0; i < 1200; i++) step(w, s, {})
      expect(s.moments.filter((m) => m.kind === 'fall'), `${name}, seed ${seed}`).toEqual([])
    }
  })
})
