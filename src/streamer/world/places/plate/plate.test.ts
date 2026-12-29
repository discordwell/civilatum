import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { island } from '../../land/island'
import { create, eyeOf, step } from '../../ride'
import { past, sightOf } from '../../ride/sight'
import { plate } from './index'
import { TOP } from './ground'

// The town lends an eye of its own (round.ts), and houses stand in it like cards. Whoever comes in between them from the west saw
// nothing but brown cardboard until 2026-12-29.
it('never looks at him through a house of the town', () => {
  const w = buildNow({ ...island, places: [plate], build: undefined })
  for (const [x, z, yaw] of [[-62, 238, 0], [-62, 238, -0.3], [-60, 241, 0]] as const) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, TOP, z], yaw } })
    let [hidden, most] = [0, 0]
    while (s.tick < 300) {
      for (let i = 0; i < 3; i++) step(w, s, { drive: s.ride.v > 6 ? 0 : 1 })
      const [a, b, c] = s.fall?.him.at ?? s.ride.at
      hidden = past(sightOf(w, s), [a, b + (s.fall ? 0.3 : 2.3), c], eyeOf(w, s).at) < 1 ? hidden + 3 : 0
      most = Math.max(most, hidden)
    }
    expect(most, `from ${x}, ${z}, facing ${yaw}: ticks behind a wall`).toBeLessThan(15)
  }
})
