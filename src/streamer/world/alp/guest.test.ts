import { expect, it } from 'vitest'
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import type { LiftPose } from '../isle/pose'
import { guest } from './guest'
import { ALP } from './stuff'

const pose = (does: LiftPose['does'], t: number, now: number): LiftPose => ({
  does, t, now, wave: 0, asleep: 0, point: null, wrong: 0, danger: 0, v: 0, lean: 0, high: 0, squash: 0, nth: 0, far: 5, falls: null, own: {}, feast: null, him: null, eye: [5, 2, 0],
} as unknown as LiftPose)

it('whoever has just landed on his helmet has no slice of wood behind his head, however long ago he was drawn the last time', () => {
  const one = guest({ id: 'it', at: [0, 0, 0], to: 'x', tall: 1, weight: 1, wants: 'pond', neck: [0.5, 0.9, 0.3], draw: () => {} })
  const cut = (does: LiftPose['does'], t: number, now: number): number => {
    const sink = new Sink()
    one.lift.draw(sink, pose(does, t, now))
    let n = 0
    for (let i = 9; i < sink.n; i += FLOATS) if (sink.data[i] === ALP.cut) n++
    return n
  }
  expect(cut('waits', 3, 10)).toBeGreaterThan(0)
  // The pictures before it: none for a tenth of a second, and one right before he jumped.
  expect(cut('hops', 0.4, 10.1)).toBe(0)
  expect(cut('rides', 0.02, 10.12)).toBe(0)
  expect(cut('sits', 1, 20)).toBeGreaterThan(0)
})
