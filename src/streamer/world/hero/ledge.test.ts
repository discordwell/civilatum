import { expect, test } from 'vitest'
import type { World } from '../types'
import { inward } from './ledge'

/** A board two metres wide, three metres over the ground. */
const world = { solid: { under: (_x: number, from: number, z: number) => { const y = Math.abs(z) < 1 && from > 3 ? 3 : 0; return { y, n: [0, 1, 0], floor: 'wood', stuff: 0 } } } } as unknown as World
const at = (z: number, yaw = 0, air = 0, y = 3) => inward(world, { at: [0, y, z], yaw, air })

// Half beside a ramp he was drawn with a step of air under his cheese (an art director, 2027-01-01).
test('whoever rides half beside a board is drawn on it', () => {
  for (const z of [1.02, 1.2, 1.35, -1.02, -1.35]) for (const yaw of [0, Math.PI]) {
    const d = at(z, yaw)
    expect(Math.abs(z + Math.cos(yaw) * d), `${z} ${yaw}`).toBeLessThan(1)
    expect(Math.abs(d)).toBeLessThan(0.61)
  }
})
test('whoever stands on it, flies or is down on the ground is left where he is', () => {
  expect([at(0), at(0.95), at(1.2, 0, 1), at(1.2, 0, 0, 0), at(4, 0, 0, 3)]).toEqual([0, 0, 0, 0, 0])
})
