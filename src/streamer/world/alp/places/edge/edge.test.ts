import { expect, it } from 'vitest'
import { buildNow } from '../../../land/build'
import { create, step } from '../../../ride'
import { game } from '../../../games/alp'

const w = buildNow(game.map)

// The gap under the rail goes so far into the land that the jackdaw took it for no edge: whoever fell in there rolled about in the dark under the clouds for good (somebody who tried it out, 2026-12-31).
it.each([[-57, 224, -1.57], [-52, 226, 3.14], [-63, 227, -0.6]])('whoever falls into the gap at %i, %i is fetched, and set down where he can try again', (x, z, yaw) => {
  const s = create(w, { ride: 'wheel', seed: 1, bugs: [], at: { at: [x, 21, z], yaw } })
  s.game = game.begin(s, w, 0, undefined)
  let deep = false
  for (let t = 0; t < 60 * 14; t++) {
    step(w, s, {})
    deep ||= (s.fall?.him.at ?? s.ride.at)[1] < -7
  }
  expect(deep).toBe(true)
  const again = w.spots['edge.again']!.at
  expect(Math.hypot(s.ride.at[0] - again[0], s.ride.at[2] - again[2])).toBeLessThan(6)
  expect(s.fall ?? s.held ?? null).toBeNull()
})
