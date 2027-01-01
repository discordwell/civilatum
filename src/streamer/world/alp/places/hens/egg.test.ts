import { expect, it } from 'vitest'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { person } from '../../../ride/people'
import { eggsOf } from './egg'
import { HOUSE } from './plan'

it('an egg that he pushes in under the perch is not pressed down through the floor', () => {
  // The ride on which it was: round the room once, and with the egg before him against the perch.
  const w = buildNow(MAPS.alp!), s = create(w, { seed: 3, ride: 'wheel', at: { at: [-153, HOUSE.floor + 0.3, 77], yaw: 0.12 } })
  const hand = person('good', 3, { points: [[-146.6, 76.2], [-140, 78], [-138, 85], [-146, 89], [-154, 86], [-157, 79], [-150, 76]], leaps: [], loop: false })
  let least = Infinity
  for (let i = 0; i < 60 * 11; i++) {
    step(w, s, hand(s))
    const e = eggsOf(s)?.eggs.at(-1)
    if (e && Math.abs(e.at[0] - HOUSE.x) < HOUSE.hx - 1 && Math.abs(e.at[2] - HOUSE.z) < HOUSE.hz - 1) least = Math.min(least, e.at[1])
  }
  expect(least).toBeGreaterThan(HOUSE.floor)
})
