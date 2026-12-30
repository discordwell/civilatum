import { expect, it } from 'vitest'
import { steer } from '../../isle/steer'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { State, Wheel } from '../../types'
import { along, whereOn } from '../ring/road'
import { find, HALF, LONG } from './line'
import { LEAVES } from './ways'

// The road everybody comes over in the first minute, with nothing but W: what the ring, the ride and the land do to it is seen here first.

const w = buildNow(MAPS.island!)
/** On the last planks of the singing road, at the pace he comes over them. */
function comes(seed: number): State {
  const { x, z, yaw } = along(LEAVES - 10)
  const s = create(w, { seed, ride: 'wheel', at: { at: [x, w.solid.under(x, 30, z)!.y, z], yaw } })
  ;(s.ride as Wheel).v = 8
  return s
}

it('whoever only holds W is taken up on the belt, gets down without a fall, is thrown up twice, saves himself once, and is back on the ring', () => {
  for (const seed of [1, 2, 3]) {
    const s = comes(seed), seen = new Set<string>()
    let [saves, flights, air, furthest] = [0, 0, 0, 0]
    for (let i = 0; i < 60 * 60 && Math.hypot(s.ride.at[0], s.ride.at[2]) > 172.5 || i < 600; i++) {
      step(w, s, { drive: 1 })
      if (s.rail) seen.add(s.rail.id)
      if (s.fall) seen.add('fall')
      if (s.moments.some((m) => m.tick === s.tick && m.kind === 'save')) saves++
      if ((s.ride as Wheel).air === 20) flights++
      air = Math.max(air, (s.ride as Wheel).air)
      if (!s.rail) furthest = Math.max(furthest, find(s.ride.at[0], s.ride.at[2])?.s ?? 0)
    }
    expect([[...seen], saves, flights]).toEqual([['runner.belt'], 1, 2])
    expect(furthest).toBeGreaterThan(LONG - 3)
  }
})

it('whoever carries somebody, or steers, stays on the ring', () => {
  for (const keys of ['rider', 'steers'] as const) {
    const s = comes(4)
    if (keys === 'rider') s.rider = 'grandma'
    for (let i = 0; i < 60 * 6; i++) {
      const p = along(whereOn(s.ride.at[0], s.ride.at[2]).s + 9)
      step(w, s, keys === 'steers' ? steer(s, [p.x, 0, p.z]) : { drive: 1 })
    }
    expect([keys, s.rail, Math.abs(Math.hypot(s.ride.at[0], s.ride.at[2]) - 172) < 14]).toEqual([keys, null, true])
  }
})

it('whoever presses right for a moment where it ends is on the belt again', () => {
  const s = create(w, { seed: 5, ride: 'wheel', at: w.spots['runner.end']! })
  ;(s.ride as Wheel).v = 8
  for (let i = 0; i < 60 * 12 && !s.rail; i++) step(w, s, { drive: 1, lean: i > 5 && i < 30 ? 1 : 0 })
  expect(s.rail?.id).toBe('runner.belt')
})

it('nothing that grows on the island stands on it', () => {
  const on = w.copies.flatMap(({ prop, at, n }) => (prop.id.startsWith('runner.') ? [] : Array.from({ length: n }, (_, i) => [prop.id, at[i * 15]!, at[i * 15 + 2]!] as const)))
    .filter(([, x, z]) => Math.abs(find(x, z)?.u ?? 99) < HALF)
  expect(on).toEqual([])
})
