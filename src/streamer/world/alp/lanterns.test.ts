import { describe, expect, it } from 'vitest'
import { game } from '../games/alp'
import { buildNow } from '../land/build'
import type { V3 } from '../types'
import { wayOut } from './lanterns'

const w = buildNow(game.map), all = w.copies.filter(({ prop }) => prop.id.startsWith('alp.lantern')).flatMap(({ at, n }) => Array.from({ length: n }, (_, i): V3 => [at[i * 15]!, at[i * 15 + 1]!, at[i * 15 + 2]!]))

describe('the night of the alp', () => {
  // All fourteen of them stood along the way from the cableway, and the ride by itself goes round the other side from dusk to morning: sixty to two hundred metres from the next one, for a minute and a half (two art directors, 2027-01-02).
  it('whoever rides the round from the high meadow to the hens always has a lantern within ten wheels', () => {
    const far = wayOut().map(([x, , z]) => Math.min(...all.map((o) => Math.hypot(o[0] - x, o[2] - z))))
    expect(far.length).toBeGreaterThan(100)
    expect(Math.max(...far)).toBeLessThan(26)
  })
})
