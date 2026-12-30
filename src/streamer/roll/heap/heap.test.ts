import { expect, it } from 'vitest'
import { FLOATS, hex, Sink, type V3 } from '../../deadwatch/ending/mesh'
import { COURSES } from '../course'
import { startAt, step } from '../engine'
import { begin } from '../fall'
import { lens } from '../lens'
import type { FallKind, Shot, State } from '../types'
import { heap } from './index'

const SIZE = [1054, 593] as const
const c = COURSES.full
const look = (s: State, eye = lens()): Shot => eye(s, ...SIZE)

/** A run from x, tick by tick: a fall first, or none, and then the way up with W held. */
function* run(x: number, ticks: number, kind?: FallKind) {
  const s = startAt({}, x)
  const eye = lens()
  s.speed = 3.9
  if (kind) {
    s.lean = 1
    begin(s, kind)
  }
  for (let i = 0; i < ticks; i++) {
    if (!s.fall) s.lean = s.omega = s.z = 0
    step(s, { drive: 1 })
    yield { s, shot: look(s, eye) }
  }
}
// It hung where he fell until he was up again, and then over him.
it('has the storm cloud go after him in a fall, and not jump', () => {
  const { live } = heap(c)
  const storm = hex(0x686299)
  const things = new Sink()
  let from: V3 | null = null, moved = 0
  for (const { s, shot } of run(225, 160, 'slip')) {
    things.clear()
    live(things, new Sink(), s, {}, shot)
    const sum = [0, 0, 0, 0]
    for (let i = 0; i < things.n; i += FLOATS) {
      if (storm.some((v, k) => Math.abs(things.data[i + 6 + k] - v) > 0.002)) continue
      for (let k = 0; k < 3; k++) sum[k] += things.data[i + k]
      sum[3]++
    }
    const at: V3 | null = sum[3] ? [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]] : null
    if (at && from) {
      const far = Math.hypot(at[0] - from[0], at[1] - from[1], at[2] - from[2])
      expect(far, `${s.fall?.time} s into it`).toBeLessThan(0.6)
      moved += far
    }
    from = at
  }
  expect(moved).toBeGreaterThan(4)
})
