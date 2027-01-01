import { expect, test } from 'vitest'
import { buildNow } from '../../world/land/build'
import { create } from '../../world/ride/engine'
import type { V3 } from '../../world/types'
import { launch, tooLate } from '../timing'
import { REVEALS } from './Reveal'

const w = buildNow(await REVEALS.map()), shows = REVEALS.director(w, create)
const SHAPES = { broad: 16 / 9, 'the page that comes back': 880 / 560, 'the shop': 360 / 420, 'a phone': 0.46 }
const between = (a: V3, b: V3) => w.solid.ray(a, b)
const pictures = [[launch.over, launch.rides], [launch.rides, launch.both], [launch.both, launch.release]] as const

// Many build on the alp at once, and its first pictures stand in the middle of what they build: on 2026-12-31 a bench had been put up between the eye and him, and nobody had seen it from where the bench was made.
test.each(Object.entries(SHAPES))('the lens goes through nothing, and nothing solid stands before him: %s', (_, shape) => {
  for (const [from, to] of pictures) {
    let was: V3 | null = null
    for (let t = from; t < to - 0.01; t += 0.05) {
      const { eye, s } = shows(t, t, shape), [x, y, z] = s.ride.at
      if (was) expect(between(was, eye.at), `it goes through something at ${t.toFixed(2)} s`).toBeNull()
      was = eye.at
      // (In the first he comes and goes, and is before the lens for a second of it.)
      if (from > launch.over || Math.abs(t - launch.passes) < 0.4) for (const up of [0.6, 2, 3]) expect(between(eye.at, [x, y + up, z]), `something stands before him at ${t.toFixed(2)} s, ${up} m over the ground`).toBeNull()
    }
  }
}, 60_000)

test('he rolls on what is under him, and not in the air or in it', () => {
  for (const t of [18.8, launch.passes, 19.5, launch.rides, 21, launch.both - 0.1, launch.both, launch.title]) {
    const [x, y, z] = shows(t, t, 16 / 9).s.ride.at, under = w.solid.under(x, y + 1.5, z)?.y ?? NaN
    expect(Math.abs(under - y), `at ${t} s`).toBeLessThan(0.45)
  }
})

test('he does not leap from one place on Greg to another while the page comes back round the picture, in no window', () => {
  for (const window of [0.46, 1, 16 / 9, 2.35]) {
    const before = shows(launch.back - 0.05, 0, window, window).s.ride.at
    for (const u of [0.25, 0.5, 0.75, 1]) {
      const at = shows(launch.back - 0.05, 0, window + (880 / 560 - window) * u, window).s.ride.at
      expect(Math.hypot(...at.map((v, i) => v - before[i]!)), `in a window ${window} wide`).toBeLessThan(0.01)
    }
  }
})

test('who wants less motion gets the finished game as it is painted, too, though the show stands at a second far behind its beginning', () => {
  expect(tooLate(launch.title + 1, launch.over, launch.opens, true)).toBe(false)
  expect(tooLate(launch.title + 1, launch.over, launch.opens, false)).toBe(true)
})
