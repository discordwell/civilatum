import { expect, it } from 'vitest'
import { MAPS } from '../maps'
import { buildNow } from '../land/build'
import { MOST_SKIES, skies } from './heavens'
import { nearOf } from './light'

it('has room for every cloud, also where three skies meet: what there is no room for would be gone from one picture to the next', () => {
  const w = buildNow(MAPS.island)
  let most = 0
  for (let x = -350; x <= 350; x += 7) for (let z = -350; z <= 350; z += 7) most = Math.max(most, skies(w, [x, 5, z], 0, 0.5, nearOf).length / 4)
  expect(most).toBeGreaterThan(8)
  expect(most).toBeLessThan(MOST_SKIES)
})
