import { expect, it } from 'vitest'
import { Sink, unit } from '../../deadwatch/ending/mesh'
import { fx } from '../fx'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, step } from '../ride/engine'
import { eyeOf } from '../ride/eye'
import { park } from '../ride/park'
import type { Input, State, Wheel } from '../types'
import { cheeseOf } from './bones'
import { hero } from './index'

const w = buildNow({ ...park, id: 'small', half: 60, sea: null, level: { grass: () => 0 }, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], start: { at: [0, 0, 0], yaw: 0 } })
const round = buildNow({ ...w.map, round: true })
const keys = (t: number): Input => ({ drive: 1, lean: Math.sin(t / 40) * 0.6, jump: t % 200 > 150 })

it('what his cheese weighs is for the eye alone: whoever draws it in every tick rides the very same ride as whoever never looks', () => {
  const ride = (draws: boolean): State => {
    const s = create(w, { seed: 3, ride: 'wheel' }), m = new Sink()
    for (let t = 0; t < 900; t++) {
      step(w, s, keys(t))
      if (!draws) continue
      const e = eyeOf(w, s, 1.6)
      m.clear()
      hero(m, s, w, lens(e, 1600, 1000))
      fx(m, s, w, e.at, 'alp')
    }
    return s
  }
  expect(JSON.stringify(ride(true).ride)).toBe(JSON.stringify(ride(false).ride))
})

// With a piece missing one waited for it to stop each time that came round (user, 2027-01-02).
it('on the alp it goes as round as it looks: at a walk its axle stays where it is for a whole turn, and its tab is down when the beat is', () => {
  const s = create(round, { seed: 1, ride: 'wheel' }), r = s.ride as Wheel, m = new Sink(), beats: number[] = []
  const drawn = () => { m.clear(); hero(m, s, round, lens(eyeOf(round, s, 1.6), 1600, 1000)); return cheeseOf(m)! }
  for (let t = 0; t < 900 && beats.length < 3; t++) {
    step(round, s, { drive: r.v < 1.5 ? 1 : 0 })
    // Its tab is where its own y points down from (Wheel.turn).
    if (s.moments.some((e) => e.kind === 'thunk' && e.tick === s.tick)) beats.push(unit(drawn().y)[1])
  }
  expect(beats.length).toBe(3)
  for (const up of beats) expect(up, 'the beat comes and the tab is not down').toBeGreaterThan(0.98)
  // Upright, for as he balances it goes up and down with his lean.
  Object.assign(r, { lean: 0, leanV: 0, v: 1.5 })
  const high = Array.from({ length: 60 }, (_, i) => { r.turn = (i / 60) * 2 * Math.PI; return drawn().o[1] })
  expect(Math.max(...high) - Math.min(...high)).toBeLessThan(0.01)
})
