import { expect, test } from 'vitest'
import { buildNow } from '../../world/land/build'
import { create } from '../../world/ride/engine'
import type { V3 } from '../../world/types'
import { launch } from '../timing'
import { REVEALS } from './Reveal'

// Many build on the alp at once, and the flight goes through the middle of what they build: on 2026-12-31 a bench had been put up between the eye and him, and nobody had seen it from where the bench was made.
test('the flight over the alp goes through nothing, and ends where one sees him', async () => {
  const w = buildNow(await REVEALS.map()), shows = REVEALS.director(w, create)
  const between = (a: V3, b: V3) => w.solid.ray(a, b)
  let was: V3 | null = null
  for (let t = launch.over; t < launch.release; t += 0.05) {
    const { eye, s } = shows(t, t, 16 / 9)
    if (was) expect(between(was, eye.at), `it flies through something at ${t.toFixed(2)} s`).toBeNull()
    was = eye.at
    const [x, y, z] = s.ride.at
    if (t >= launch.title) for (const up of [0.6, 2, 3]) expect(between(eye.at, [x, y + up, z]), `something stands before him at ${t.toFixed(2)} s, ${up} m over the ground`).toBeNull()
  }
}, 60_000)
