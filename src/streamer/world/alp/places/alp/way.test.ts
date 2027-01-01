import { expect, it, vi } from 'vitest'
import { buildNow } from '../../../land/build'
import { alp } from '../../map'
import { create, step } from '../../../ride'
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
it('throws nobody who begins on it, or comes back to where he was', () => {
  const q = w.ways.round!.points
  for (let i = 0; i < q.length - 2; i += 25) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: q[i]!, yaw: Math.atan2(q[i]![2] - q[i + 2]![2], q[i + 2]![0] - q[i]![0]) } })
    step(w, s, {})
    expect(s.moments.map((m) => m.kind), `${i * 2} m`).not.toContain('fling')
  }
})
it('has a gate that creaks once for whoever leans on it, however long he stands there', () => {
  const at = w.actors.find((a) => a.id === 'alp.gate')!.at, from = w.ways.round!.points[49]!, s = create(w, { seed: 1, ride: 'wheel', at: { at: from, yaw: Math.atan2(from[2] - at[2], at[0] - from[0]) } }), heard = new Set<number>()
  for (let t = 0; t < 600; t++) {
    step(w, s, { drive: t < 50 ? 1 : 0 })
    for (const m of s.moments) if (m.kind === 'alp-gate-opens') heard.add(m.tick)
  }
  expect(heard.size).toBeGreaterThan(0)
  expect(heard.size).toBeLessThan(4)
})
it('lets go of him on the way down from the wood', () => {
  expect(ride(w, 'round', 'good').flights.filter((f) => f > 0.8).length).toBeGreaterThan(3)
})
it('leads up the fallen spruce, along the wall and down again on its own', () => {
  expect(ride(w, 'alp.wall-top', 'idle', false, 1, 90)).toMatchObject({ there: true, falls: 0 })
})
