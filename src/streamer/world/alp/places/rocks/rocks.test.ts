import { expect, it } from 'vitest'
import { buildNow } from '../../../land/build'
import { create, step } from '../../../ride'
import { putBack } from '../../../ride/safe'
import type { State, Wheel } from '../../../types'
import { alp } from '../../map'
import { PATH, snowOver } from './plan'

const w = buildNow(alp), begins = (spot: string | { at: readonly [number, number, number]; yaw: number }): State & { ride: Wheel } => create(w, { ride: 'wheel', seed: 1, at: typeof spot === 'string' ? w.spots[spot]! : spot }) as State & { ride: Wheel }

it('takes the snow off again with the cheese as large as it was, also for whoever is put back with snow on it', () => {
  const s = begins({ at: [93.8, w.solid.under(93.8, 107, -275.6)!.y, -275.6], yaw: 0.66 }) // twelve metres before the snow
  for (let i = 0; i < 60 * 20 && !((s.ride.snow ?? 0) > 0.4); i++) step(w, s, { drive: 1 })
  expect(s.ride.radius).toBeCloseTo(1 + s.ride.snow!, 5)
  // (He had kept it: three times put back, and it was two and a half metres for good.)
  putBack(w, s)
  for (let i = 0; i < 60; i++) step(w, s, {})
  expect(s.ride.radius).toBeCloseTo(1 + (s.ride.snow ?? 0), 5)
  expect(s.ride.radius).toBeLessThan(1.1)
})

it('lets nobody in under the snow at the ends of the roof of ice', () => {
  const top = snowOver((x, z) => w.solid.under(x, 400, z)?.y ?? 0)
  for (const at of [20, 24, 68, 72]) for (const turn of [0.6, 1, 1.5]) for (const back of [0, Math.PI]) {
    const { x, z, way } = PATH.at(at), s = begins({ at: [x, w.solid.under(x, 107, z)!.y, z], yaw: Math.atan2(-way[1], way[0]) + back + (back ? -turn : turn) })
    let under = 0
    for (let i = 0; i < 60 * 8; i++) {
      step(w, s, { drive: 1 })
      const [px, py, pz] = s.ride.at, p = PATH.near(px, pz)
      if (p.aside < -9.5 && top(px, pz) - py > 2) under++
    }
    expect(under, `${at} m along, turned by ${turn}`).toBeLessThan(40)
  }
})
