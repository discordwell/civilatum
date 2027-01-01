import { expect, it, vi } from 'vitest'
import { buildNow } from '../../../land/build'
import { alp } from '../../map'
import { ride } from './hands'

const w = buildNow(alp)
// On a busy machine three minutes of riding take longer than a test may.
vi.setConfig({ testTimeout: 60_000 })
// Whoever builds at the round puts things beside it, and a stone half a metre too near stops everybody there (way.check.ts says who, where and how often).
it.each([['clockwise', false], ['the other way', true]] as const)('carries whoever holds nothing but W all the way round, %s, and nowhere he crawls', (_, back) => {
  const r = ride(w, 'round', 'idle', back)
  expect(r).toMatchObject({ there: true, falls: 0 })
  // (Hay that has slid down onto the path slows him, and is meant to.)
  expect(r.off).toBeLessThan(2)
  expect(r.slowest).toBeGreaterThan(2.5)
})
it('lets go of him on the way down from the wood', () => {
  expect(ride(w, 'round', 'good').flights.filter((f) => f > 0.8).length).toBeGreaterThan(3)
})
it('leads up the fallen spruce, along the wall and down again on its own', () => {
  expect(ride(w, 'alp.wall-top', 'idle', false, 1, 90)).toMatchObject({ there: true, falls: 0 })
})
