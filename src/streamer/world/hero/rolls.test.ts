import { expect, it } from 'vitest'
import { Sink } from '../../deadwatch/ending/mesh'
import { fx } from '../fx'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, step } from '../ride/engine'
import { eyeOf } from '../ride/eye'
import { park } from '../ride/park'
import type { Input, State, Wheel } from '../types'
import { cheeseOf } from './bones'
import { gives, highSeen, standsOn, turnSeen } from './rolls'
import { hero } from './index'

const w = buildNow({ ...park, id: 'small', half: 60, sea: null, level: { grass: () => 0 }, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], start: { at: [0, 0, 0], yaw: 0 } })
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

it('over the gap it always stands on something, and never goes round backwards', () => {
  const s = create(w, { seed: 1, ride: 'wheel' }), r = s.ride as Wheel
  Object.assign(r, { v: 7, air: 0 })
  let was = -Infinity
  for (let a = -Math.PI; a < Math.PI; a += 0.02) {
    r.turn = a
    expect(turnSeen(r), `at ${a}`).toBeGreaterThan(was)
    was = turnSeen(r)
    expect(Math.max(...standsOn(s, r).map((o) => o.much)), `at ${a} it hangs in the air`).toBeGreaterThan(0.99)
    // Never lower than its own two ends let it, but for what they give.
    expect(highSeen(r) - gives(s, r)).toBeGreaterThan(0.76)
  }
  // And as it is drawn: with the gap down its axle is lower than on its round.
  const axleAt = (turn: number): number => { const m = new Sink(); r.turn = turn; hero(m, s, w, lens(eyeOf(w, s, 1.6), 1600, 1000)); return cheeseOf(m)!.o[1] - r.at[1] }
  expect(axleAt(Math.PI) - axleAt(0)).toBeGreaterThan(0.14)
})
