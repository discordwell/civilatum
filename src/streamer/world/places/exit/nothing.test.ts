import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'

const w = buildNow(MAPS.island!)

// Somebody who only held W had fallen through the same hole for eight minutes, in the check of who wants to come along (2026-12-31).
it('whoever falls into nothing with W held comes down beside it, and rolls away from it', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [-232, 14, -100], yaw: -2.88 } })
  Object.assign(s, { ride: { ...s.ride, at: [-248, 2, -92] } })
  let skies = 0
  for (let i = 0; i < 60 * 40; i++) {
    const was = s.held
    step(w, s, { drive: 1 })
    if (s.held === 'sky' && was !== 'sky') skies++
  }
  expect(skies).toBeGreaterThan(0)
  expect(skies).toBeLessThan(3)
})
