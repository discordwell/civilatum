import { describe, expect, it } from 'vitest'
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import { create, step } from '../ride'
import type { MapDef } from '../types'
import { fallIn, sky } from './sky'

const sea: MapDef = {
  ...MAPS.island!, id: 'nothing but sea', half: 96, land: () => -6, sea: 0, roads: [], waters: [], build: undefined, start: { at: [0, 0, 0], yaw: 0 },
  places: [{ id: 'sea', file: '', x: 0, z: 0, rx: 0, rz: 0, build: (site) => site.actor(sky) }],
}

describe('out of the sky into the sea', () => {
  it('has him swimming within three seconds, and never past the end of the sea', () => {
    const w = buildNow(sea)
    const s = create(w, { seed: 1, ride: 'wheel' })
    // The keys carry him 90 m that way.
    fallIn(s, 40, 0)
    let down = 0
    for (let t = 1; t < 60 * 20 && !(down && !s.fall); t++) {
      step(w, s, { drive: 1 })
      expect(Math.abs(s.ride.at[0])).toBeLessThan(96)
      if (!down && s.ride.at[1] < 1) down = t
      if (down) expect(t - down).toBeLessThan(180)
    }
    expect(down).toBeGreaterThan(0)
  })
})
