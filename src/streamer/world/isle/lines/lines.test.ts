import { describe, expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { atIn, type V3 } from '../../../deadwatch/ending/mesh'
import { houseFrame } from '../../places/exit/home'
import { LIFT } from '../../places/trail/watertower'
import { board, create, step } from '../../ride'
import type { Input, State } from '../../types'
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

  /** He stands there, and has so many bars of it. */
  const at = (id: string, got: number, o: V3, yaw: number, v = 0): State => {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: o, yaw } })
    for (let i = 0; i < 20; i++) step(w, s)
    Object.assign(s.ride, { at: o, yaw, v, side: 0 })
    Object.assign(lineOf(s, id)!, { got, on: got - 1, came: s.tick, since: s.tick, off: 0 })
    return s
  }
  const lets = (s: State, seconds: number, key: Input = {}): void => { for (let i = 0; i < seconds * 60; i++) step(w, s, key) }

  // The old telephone wires begin on the same roof: the tune had died on them after eight seconds, high up in the air (2026-12-30).
  it('only the ground pulls the plug, and not another wire', () => {
    const s = at('exit', 2, [-178, 19.1, -159], 2.5)
    board(w, s, 'exit.wire-1', 1)
    lets(s, 15)
    expect([s.rail?.id, lineOf(s, 'exit')!.off]).toEqual(['exit.wire-1', 0])
    s.rail = null
    Object.assign(s.ride, { at: [-190, 12.1, -140], v: 0 })
    lets(s, 1)
    expect(lineOf(s, 'exit')!.off).toBeGreaterThan(0)
  })
  // It had thrown off whoever came slower than 3.2 m/s, again and again, and nobody got up there any more (2026-12-30).
  it('the lift at the water tower takes up whoever comes slowly', () => {
    const [x, y, z] = LIFT.points[0]!, s = at('trail', 8, [x - 0.9, y + 0.05, z], 0, 1)
    lets(s, 7)
    expect(s.ride.at[1]).toBeGreaterThan(10)
  })
  // Whoever had slipped off the ridge and pushed on under the deck was in the attic, for good (2026-12-30).
  it('whoever comes off the ridge comes down or gets up again, wherever he pushes on', () => {
    const up = Math.atan2(houseFrame.x[2], -houseFrame.x[0]), ends = [-1, 1.2, 2.6, 3.8, 5, 6.2].flatMap((z) => [-0.6, 0.3].map((aside) => {
      const s = at('exit', 7, atIn(houseFrame, [2.6, 7.6, z]), up + aside, 2)
      lets(s, 5, { drive: 1 })
      lets(s, 7)
      // On its railing he only balances: any key takes him off it.
      return s.rail ? 0 : s.ride.at[1]
    }))
    // The lawn is at 12, the deck at 20.7.
    expect(ends.filter((y) => y > 14 && y < 20.5)).toEqual([])
  }, 30000)
})
