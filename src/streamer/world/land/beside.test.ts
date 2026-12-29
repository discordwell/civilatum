import { expect, test } from 'vitest'
import { hats } from '../hats'
import type { Eye, State } from '../types'
import { besides } from './beside'
import { lens } from './lens'

// Publish and the title of the ending's card stand where he must not be (Look.spot). He was up to 40 pixels too low, and lower the more hats he had:
// then his cheese was behind the button.
test.each([[1054, 593], [527, 593], [346, 221]])('he stands on the spot he is given, in %i by %i, with all of his hats', (w, h) => {
  const at = [3, 4, 5] as const
  const eye: Eye = { at: [-5, 8, 11], aim: [5, 6, 4], up: [0, 1, 0], wide: 0.86 }
  const spot = { x: 0.3 * w, foot: 0.7 * h, top: 0 }
  for (const n of [0, 9, 30]) {
    const s = { hats: hats.slice(0, n).map((x) => x.id), ride: { at }, fall: null } as unknown as State
    const foot = lens(besides()(eye, s, { spot }, w, h), w, h).see(at)!
    expect(foot.x).toBeCloseTo(spot.x, 0)
    expect(foot.y).toBeCloseTo(spot.foot, 0)
  }
})
