import { describe, expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { GOALS } from './goals'
import { hand } from './hands'
import { lineOf } from './index'
import { MOST, note, pack, unpack, WIDTH } from './track'

describe('his best run', () => {
  /** 90 seconds of somebody who wanders, hops and falls. */
  const run = (): number[] => {
    const now: number[] = []
    let [x, y, z, a] = [-203.4, 12, -132, 0.4]
    for (let i = 0; i < 450; i++) {
      a += Math.sin(i * 0.21) * 0.35
      x += Math.cos(a) * 1.3
      z -= Math.sin(a) * 1.3
      y = 12 + Math.max(0, Math.sin(i * 0.3)) * 2 - (i > 300 ? 11.6 : 0)
      note(now, [x, y, z], Math.sin(i * 0.7) * 0.5, i % 90 > 80)
    }
    return now
  }
  it('comes back from the end of an address as it was, and fits into one', () => {
    const now = run(), text = pack(now)
    expect(unpack(text)).toEqual(now)
    expect(text).toMatch(/^[\w-]+$/)
    expect(text.length).toBeLessThan(1500)
  })
  it('is nothing when somebody has written something else there', () => {
    for (const text of ['', 'A', 'hello world', '<script>', 'zzzzzzzz']) expect(unpack(text)?.length ?? 0).toBeLessThanOrEqual(MOST * WIDTH)
  })
})

// Roads, wagons, oxen and the ride belong to others, and a line hangs on all of them: somebody good still gets to its end.
describe('the lines', () => {
  const w = buildNow(MAPS.island!)
  it.each(['exit', 'trail'])('%s can be ridden from the first piece to the last', (id) => {
    const plan = GOALS[id]!
    const s: State = create(w, { seed: 3, ride: 'wheel', at: plan.start })
    const me = hand('good', 3, (st) => plan.goal(st, w))
    for (let i = 0; i < 60 * 400 && !lineOf(s, id)?.won; i++) step(w, s, me(s))
    const l = lineOf(s, id)!
    expect(l.won).toBeGreaterThan(0)
    expect(unpack(l.best)?.length).toBeGreaterThan(5 * 30 * WIDTH)
  }, 60000)
})
