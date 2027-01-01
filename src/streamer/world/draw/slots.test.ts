import { expect, it } from 'vitest'
import { SLOTS } from './slots'

it('gives no two pictures the same slot: the ground of the alp had read the tiles of its stones for what grows there (2026-12-31)', () => {
  expect(new Set(Object.values(SLOTS)).size).toBe(Object.keys(SLOTS).length)
})
