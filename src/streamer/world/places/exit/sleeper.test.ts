import { expect, it } from 'vitest'
import { atIn, turned } from '../../../deadwatch/ending/mesh'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { State, V3 } from '../../types'
import { STORM, type SleeperMe } from './sleeper'

const w = buildNow(MAPS.island!), f = turned(STORM.at, STORM.yaw)
const before = (x: number): State => {
  const at = atIn(f, [x, 0, 0])
  return create(w, { seed: 1, ride: 'wheel', at: { at: [at[0], w.solid.under(at[0], 40, at[2])!.y, at[2]], yaw: STORM.yaw + Math.PI } })
}
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// It sneezed him out in one tick, from wherever he was in there to its lips: seventeen metres, and the eye flew after him through its body. And whoever had just rolled out was back in its mouth (2026-12-31).
it('the storm sneezes him out through its mouth, and nobody who is outside', () => {
  const s = before(30)
  let [most, sneezed] = [0, 0]
  for (let i = 0; i < 60 * 18; i++) {
    const was = s.ride.at
    step(w, s, i < 130 ? { drive: 1 } : {})
    if (!s.fall) most = Math.max(most, far(was, s.ride.at))
    if (s.moments.some((m) => m.kind === 'sneeze' && m.tick === s.tick)) sneezed++
  }
  expect(sneezed).toBe(1)
  expect(most).toBeLessThan(3)
  expect(far(s.ride.at, STORM.at)).toBeGreaterThan(40)

  const out = before(30)
  step(w, out, {})
  const storm = out.cast.storm as SleeperMe
  Object.assign(storm, { into: 1, tickle: 1 })
  for (let i = 0; i < 240; i++) {
    step(w, out, { drive: -0.3 })
    expect(out.held ?? null).toBe(null)
  }
  expect(storm.sneezed).toBeGreaterThan(0)
})
