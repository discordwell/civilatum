import { describe, expect, it } from 'vitest'
import { buildNow } from '../land/build'
import { find } from '../isle/finds'
import type { MapDef, Site, State, V3, Wheel } from '../types'
import { create, step } from './engine'
import { beginFall } from './fall'
import { COURSE, LEAPS, park } from './park'
import { person } from './people'

// What the stream relies on: a run is its seed and its keys, it can be put away and taken out again at any tick, and who
// lets go of the keys is safe.

const w = buildNow(park)
const route = { points: COURSE, leaps: LEAPS, loop: true }

/** 80 m of grass, in the park's air. */
const small = (how: Partial<MapDef>): MapDef =>
  ({ ...park, id: 'small', half: 40, sea: null, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], start: { at: [0, 0, 0], yaw: 0 }, ...how })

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
  it('gives him a prize when it is won, and never for rolling past where it hangs', () => {
    const at: V3 = [0, 0, 0]
    let won = false
    const field = buildNow(small({ land: () => 0, build: (site) => find(site, 'duck', 0, 0, { given: () => (won ? at : null) }) }))
    const s = create(field, { seed: 1, ride: 'wheel', at: { at: [-8, 0, 0], yaw: 0 } })
    for (let i = 0; i < 240; i++) step(field, s, { drive: 1 })
    expect((s.ride as Wheel).at[0]).toBeGreaterThan(3)
    expect(s.hats).toEqual([])
    won = true
    step(field, s, {})
    expect(s.hats).toEqual(['duck'])
  })
  it('brings him his cheese when it has rolled off to where he cannot get, also under a roof', () => {
    const roof = (site: Site) => site.draw((o) => o.quad([-20, 7, -20], [20, 7, -20], [20, 7, 20], [-20, 7, 20], [0, -1, 0], [1, 1, 1], 0), { solid: true })
    for (const build of [undefined, roof]) {
      const field = buildNow(small({ land: (x) => (x > 12 ? -30 : 0), build }))
      const s = create(field, { seed: 1, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } })
      beginFall(field, s, 'tip')
      s.fall!.thing.at = [16, 1, 0]
      let ticks = 0
      while (s.fall && ticks < 900) {
        step(field, s, {})
        ticks++
      }
      expect(ticks / 60).toBeLessThan(5)
    }
  })
  it('gets whoever pushes against a steep bank out of the sea', () => {
    // As steep as the cape of the race track, and as high.
    const coast = buildNow(small({ land: (x) => Math.max(-7, Math.min(6, -x * 1.25)), sea: -0.5 }))
    const s = create(coast, { seed: 1, ride: 'wheel', at: { at: [4, 0, 0], yaw: Math.PI } })
    let ticks = 0
    while (((s.ride as Wheel).at[1] < 5.5 || (s.ride as Wheel).air) && ticks < 1800) {
      step(coast, s, { drive: 1 })
      ticks++
    }
    expect(ticks / 60).toBeLessThan(15)
  })
})
