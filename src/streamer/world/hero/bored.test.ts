import { expect, it } from 'vitest'
import { buildNow } from '../land/build'
import { create, step } from '../ride/engine'
import { park } from '../ride/park'
import type { Wheel } from '../types'
import { FIRSTS } from './bored'

// Somebody who had never seen him let him stand in two places and saw the same things at the same moments (2026-12-31).
it('wherever he stops he begins with another idea than the last time', () => {
  const field = buildNow({ ...park, id: 'field', half: 400, sea: null, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build: undefined, start: { at: [-300, 0, 0], yaw: 0 } })
  const s = create(field, { seed: 1, ride: 'wheel', at: field.map.start }), first: string[] = []
  for (let stop = 0; stop < 6; stop++) {
    for (let i = 0; i < 70; i++) step(field, s, { drive: 1 })
    for (let i = 0; i < 600 && ((s.ride as Wheel).body?.still ?? 0) < 30; i++) step(field, s, Math.abs((s.ride as Wheel).v) > 0.5 ? { drive: -1 } : {})
    expect((s.ride as Wheel).body?.still, 'he stands').toBe(30)
    first.push(FIRSTS[(s.ride as Wheel).body!.idea! % FIRSTS.length]!)
  }
  first.slice(1).forEach((k, i) => expect(k, first.join()).not.toBe(first[i]))
})
