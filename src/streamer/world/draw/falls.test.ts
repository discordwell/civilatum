import { expect, it } from 'vitest'
import { unit, type V3 } from '../../deadwatch/ending/mesh'
import { misses, planes, viewOf, type Falls } from './eye'

/** The eye stands two metres over a flat land and looks along x. */
const see = planes(viewOf({ at: [0, 2, 0], aim: [10, 2, 0], up: [0, 1, 0], wide: 0.7 }, 16 / 9).vp)
/** What the light does that comes from there. */
const from = (sun: V3): Falls => ({ sees: [see], by: unit([-sun[0], -sun[1], -sun[2]]), low: -1 })
/** A post of ten metres at a place, as a ball round it. */
const post = (falls: Falls, x: number, z: number): boolean => misses(falls, x, 5, z, 5, 5)

// Whoever is not in the picture may still throw his shadow into it: a picture without that shadow looks right, and only who has seen the one before knows that something is missing.
it('keeps what stands behind the eye when the sun is behind it too', () => {
  expect(post(from([-1, 0.4, 0]), -12, 0)).toBe(false)
  expect(post(from([1, 0.4, 0]), -12, 0)).toBe(true)
})
it('keeps what stands beside the picture as long as the light comes from there', () => {
  expect(post(from([0, 0.4, 1]), 20, 32)).toBe(false)
  expect(post(from([0, 0.4, -1]), 20, 32)).toBe(true)
  // At noon its shadow lies at its foot.
  expect(post(from([0, 1, 0.01]), 20, 32)).toBe(true)
})
it('keeps whatever is seen in the picture or in a puddle', () => {
  expect(post(from([0, 0.4, -1]), 20, 0)).toBe(false)
  const back = planes(viewOf({ at: [0, 2, 0], aim: [-10, 2, 0], up: [0, 1, 0], wide: 0.7 }, 16 / 9).vp)
  expect(post({ ...from([1, 0.4, 0]), sees: [see, back] }, -12, 0)).toBe(false)
})
