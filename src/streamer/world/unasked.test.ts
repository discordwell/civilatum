// Claude stands in every game (unasked.ts) and nobody who makes one has to know: he must never change how it is played.
import { expect, it } from 'vitest'
import { cones } from '../builds/worldGame.testkit'
import { buildNow } from './land/build'
import { create, step } from './ride/engine'

it('he gets out of the way of whatever is ridden, and does not slow it down', () => {
  const w = buildNow(cones.map)
  const ride = (n: number) => {
    const s = create(w, { seed: 1, bugs: [], ride: cones.ride })
    if (n > 0) s.unasked = { n }
    const flew = new Set<number>()
    for (let i = 0; i < 900; i++) {
      // Right through where they stand, round, and back.
      step(w, s, { drive: 1, lean: i % 300 > 230 ? 1 : 0 })
      s.unasked?.stand?.forEach((c, k) => c.since > 0 && flew.add(k))
      if (i === 5) for (const c of s.unasked?.stand ?? []) Object.assign(c, { at: [0, 0, 18 - 4 * s.unasked!.stand!.indexOf(c)], from: [0, 0, 18] })
    }
    return { at: s.ride.at, yaw: s.ride.yaw, dice: s.dice, flew: flew.size }
  }
  const [alone, among] = [ride(0), ride(3)]
  expect(among.flew).toBeGreaterThan(0)
  expect({ ...among, flew: 0 }).toEqual(alone)
})
