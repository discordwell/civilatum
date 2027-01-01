import { expect, test } from 'vitest'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import { create, step } from '../../../ride'
import { waterAt } from '../../../ride/water'
import type { Wheel } from '../../../types'
import { onLedge } from './rocks'

// What somebody who changes the land, the round or the ride could take away here without seeing it. All else says brook.check.ts.

const w = buildNow(MAPS.alp!)

test('behind the fall one stands on a ledge, and the brook that runs over it is not water one is in', () => {
  const [x, y, z] = onLedge(269), s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, y, z], yaw: 0 } })
  expect(waterAt(w, x, z)).toBeGreaterThan(98)
  for (let i = 0; i < 90; i++) step(w, s, {})
  expect((s.ride as Wheel).wet).toBe(0)
  expect(Math.abs(s.ride.at[1] - y)).toBeLessThan(0.3)
})

test('W and nothing else takes him from the path down the channel, up in the wheel and onto the roof of the mill', () => {
  const s = create(w, { seed: 3, ride: 'wheel', at: w.spots['brook.pool']! }), was: string[] = []
  let high = 0
  for (let i = 0; i < 40 * 60; i++) {
    step(w, s, { drive: 1 })
    const on = s.held ?? s.rail?.id
    if (on && was.at(-1) !== on) was.push(on)
    if (was.length === 2 && !s.held && !s.rail) high = Math.max(high, s.ride.at[1])
  }
  expect(was.slice(0, 2)).toEqual(['brook.channel', 'brook.wheel'])
  expect(high).toBeGreaterThan(71)
})
