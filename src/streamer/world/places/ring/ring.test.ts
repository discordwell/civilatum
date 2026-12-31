import { expect, test } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { Spot, State } from '../../types'
import { RAINBOW } from './rainbow'

const w = buildNow(MAPS.island!)
/** Somebody who holds W, and nothing else, for so many ticks. */
function holdsW(at: Spot, ticks: number, each: (s: State) => void = () => {}): State {
  const s = create(w, { seed: 1, ride: 'wheel', at })
  for (let i = 0; i < ticks; i++) {
    step(w, s, { drive: 1 })
    each(s)
  }
  return s
}

// The first minutes on the island (isle/first/) and everybody who wants a lift to the mountain count on it.
test('whoever only holds W out of the plate comes to the mountain and not onto the rainbow', () => {
  let on = false, near = Infinity
  holdsW({ at: [0, 4, 176], yaw: Math.PI / 2 }, 900, (s) => {
    on ||= s.rail?.id === RAINBOW
    near = Math.min(near, Math.hypot(s.ride.at[0], s.ride.at[2]))
  })
  expect(on).toBe(false)
  expect(near).toBeLessThan(105)
})

test('the rainbow carries whoever comes to it over the meadow and sets him down on his cheese', () => {
  let high = 0, fell = false
  const s = holdsW(w.spots['ring.rainbow']!, 900, (s) => {
    high = Math.max(high, s.ride.at[1])
    fell ||= !!s.fall
  })
  expect(high).toBeGreaterThan(25)
  expect(fell).toBe(false)
  expect(s.rail).toBe(null)
  expect(s.ride.at[0]).toBeLessThan(-85)
})
