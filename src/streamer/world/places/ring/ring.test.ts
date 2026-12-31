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
// "Stem after stem goes through the picture" (a stranger among the poppies, 2026-12-31): what is out of his way is known by its number, and the meadow gave the same number to another flower with every step.
test('a flower of the meadow has the same name wherever he rolls', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [0, w.solid.under(0, 60, 130)!.y, 130], yaw: 1.4 } }), meadow = w.actors.find((a) => a.id === 'meadow')!, where = new Map<string, string>()
  let [numbers, was] = [0, '']
  for (let i = 0; i < 240; i++) {
    step(w, s, { drive: 1 })
    if (i % 12) continue
    const all = meadow.copies!(s.cast.meadow)
    all.forEach(({ prop, at, n, who }) => {
      for (let k = 0; k < n; k++) {
        const name = `${prop.id} ${who![k]}`, place = `${at[k * 12]!.toFixed(2)} ${at[k * 12 + 2]!.toFixed(2)}`
        expect(where.get(name) ?? place).toBe(place)
        where.set(name, place)
      }
    })
    // And by its number it is not: that is why it needs one.
    const now = all.map(({ at, n }) => (n > 40 ? at[40 * 12]!.toFixed(2) : '')).join()
    if (was && now !== was) numbers++
    was = now
  }
  expect(numbers).toBeGreaterThan(0)
})
