import { describe, expect, it } from 'vitest'
import { lightAt } from '../alp/hours'
import type { Cone, State, World } from '../types'
import { candlelight, candlesOf, conesOf } from './cones'

function yard(hour: number) {
  const pool: Cone = { at: [0, 0, 0], high: 4, air: 0.3, hue: [1, 1, 1], r: 2 }
  const path = [42, 12, 25, 3].map((x): Cone => ({
    ...pool, at: [x, -3.5, 0], r: 16, wick: [x, 1.6, 0, 1],
  }))
  const lights = () => [...path, pool]
  const w = { actors: [{ id: 'yard', lights }] } as unknown as World
  const s = { night: lightAt(hour).night, ride: { at: [0, 0, 0] }, cast: { yard: {} } } as unknown as State
  return { w, s, pool }
}

describe('the lamps of the alp', () => {
  it('leaves the sunset exactly as it was', () => {
    const { w, s } = yard(0.7)
    expect(candlelight(s.night!)).toBe(0)
    expect(candlesOf(w, s)).toHaveLength(0)
    expect(conesOf(w, s)).toHaveLength(5)
  })

  it('shares three wicks ordered by distance, even inside two pools', () => {
    const { w, s, pool } = yard(0.95)
    expect(conesOf(w, s)).toEqual([pool])
    const candles = candlesOf(w, s)
    expect(candles.map(([x]) => x)).toEqual([3, 12, 25])
    expect(candles[0]).toEqual([3, 1.6, 0, 1])
    expect(candlesOf(w, s)).toBe(candles)
  })

  it('crossfades the old pool into the wick only once', () => {
    const { w, s } = yard(0.74)
    const k = candlesOf(w, s)[0]![3]
    expect(k).toBeGreaterThan(0)
    expect(k).toBeLessThan(1)
    expect(conesOf(w, s).find((c) => c.wick)?.hue[0]).toBeCloseTo(1 - k)
  })
})
