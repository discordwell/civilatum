import { expect, it } from 'vitest'
import { MAPS } from '../maps'
import { buildNow } from '../land/build'
import { MOST_SKIES, skies } from './heavens'
import { nearOf } from './light'

const w = buildNow(MAPS.island)
/** How much there is of each cloud over a point, 0 to 0.99. */
const over = (x: number, z: number): number[] => skies(w, [x, 5, z], 0, 0.5, nearOf).filter((_, i) => i % 4 === 3).map((n) => n % 1)
const everywhere = [...Array(101 * 101).keys()].map((i) => over(-350 + 7 * (i % 101), -350 + 7 * Math.floor(i / 101)))

it('has room for every cloud, also where three skies meet: what there is no room for would be gone from one picture to the next', () => {
  const most = Math.max(...everywhere.map((all) => all.length))
  expect(most).toBeGreaterThan(6)
  expect(most).toBeLessThan(MOST_SKIES)
})

it('is whole wherever one stops: on the hill of the ring road, between two places, every cloud had been half there (2026-12-31)', () => {
  const half = everywhere.map((all) => all.filter((n) => n > 0.1 && n < 0.9).length)
  // Of the skies that meet at one point each may have one that is just coming or going.
  expect(Math.max(...half)).toBeLessThanOrEqual(3)
})
