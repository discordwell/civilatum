import { describe, expect, it } from 'vitest'
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State, V3 } from '../../types'
import { cursorOf, hunt, tries } from './index'
import { onRing } from './ringroad'
import { stop } from './plays'
import { cutOf, erase, mark, carry } from './boxes'

const w = buildNow(bigCheese.map)
/** He rolls along the ring, and has been about for a while. */
function rolls(at: number, seed = 3): State {
  const p = onRing(w, { s: at, way: 1 }, 0, 0)
  const s = create(w, { seed, ride: 'wheel', at: p, found: ['party', 'duck', 'bowl'] })
  s.game = bigCheese.begin(s, w, 0)
  s.tick = 5000
  run(s, 120, { drive: 1 })
  return s
}
function run(s: State, ticks: number, i: Input): void {
  for (let k = 0; k < ticks; k++) {
    const input = bigCheese.input!(s.game as never, s, w, i)
    step(w, s, input)
    bigCheese.step(s.game as never, s, w, input)
  }
}
const KINDS = ['click', 'delete', 'drop', 'menu', 'drag', 'scroll'] as const

describe('the arrow', () => {
  // The painter, whatever is solid and the save all read what it has done from the state: nobody sees it if one of them does not.
  it.each(KINDS)('%s: a save in the middle of it goes on as if there had been none, and in the end everything is back', (kind) => {
    const s = rolls(kind === 'scroll' || kind === 'drag' ? 560 : 120)
    expect(tries(cursorOf(s)!, s, w, kind)).toBe(true)
    run(s, 170, { drive: 1 })
    const saved = JSON.parse(JSON.stringify(s)) as State
    for (const x of [s, saved]) run(x, 60 * 30, {})
    expect(saved.ride.at).toEqual(s.ride.at)
    for (const x of [s, saved]) {
      expect(x.cuts ?? [], 'cut out').toEqual([])
      expect(cursorOf(x)!.things, 'lying about').toEqual([])
      expect(x.loose.filter((l) => l.held), 'held').toEqual([])
      expect(cursorOf(x)!.menu).toBe(null)
    }
  })

  it('the chase goes on out of a save', () => {
    const s = rolls(560)
    expect(hunt(cursorOf(s)!, s)).toBe(true)
    run(s, 900, { drive: 1 })
    const saved = JSON.parse(JSON.stringify(s)) as State
    for (const x of [s, saved]) run(x, 900, { drive: 1 })
    expect(cursorOf(saved)!.chase).toEqual(cursorOf(s)!.chase)
    expect(cursorOf(s)!.chase!.got).toBeGreaterThan(100)
  })

  it('what is cut out is gone for the ground, the wall, the wheel and the eye, and is there where it has been carried', () => {
    const s = rolls(120), me = cursorOf(s)!
    stop(me, s)
    const p = onRing(w, { s: 180, way: 1 }, 0, 0), { at } = p
    mark(me, s, w, 'x', { at, yaw: p.yaw, half: [4, 5] })
    erase(me, s, w, 'x', 9)
    w.solid.heed!(s.cuts)
    const [c, n] = [Math.cos(p.yaw), -Math.sin(p.yaw)]
    expect(w.solid.under(at[0], at[1] + 1, at[2])?.y ?? -99).toBeLessThan(at[1] - 20)
    expect(w.solid.touch([at[0], at[1] + 0.5, at[2]], 1)).toEqual([])
    const down = w.solid.ray([at[0], at[1] + 5, at[2]], [at[0], at[1] - 9, at[2]])
    expect(down).toBe(null)
    // Half on the road, half over the hole.
    const edge: V3 = [at[0] + c * 4, at[1], at[2] + n * 4]
    const pieces = w.solid.cut(edge, c, n, 1, at[1] + 2)
    expect(Math.min(...pieces.map((q) => q.d0))).toBeCloseTo(0, 1)
    carry(me, s, w, 'x', [3, 7, 0], 0.4)
    w.solid.heed!(s.cuts)
    expect(cutOf(s, 'x')!.moved).toBeTruthy()
    expect(w.solid.under(at[0] + 3, at[1] + 12, at[2])!.y).toBeCloseTo(at[1] + 7, 1)
    expect(w.solid.ray([at[0] + 3, at[1] + 12, at[2]], [at[0] + 3, at[1], at[2]])!.at[1]).toBeCloseTo(at[1] + 7, 1)
    delete s.cuts
    w.solid.heed!(undefined)
    expect(w.solid.under(at[0], at[1] + 1, at[2])!.y).toBeCloseTo(at[1], 2)
  })
})
