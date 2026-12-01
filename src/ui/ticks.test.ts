// When the store steps the sim (ticks.ts), and the walk it starts on the press. Regression (round 3 check): typing the
// words, an arrow waited for the sim's next tick, up to 0.93 s of real time before you moved (mashing at most 0.13 s),
// at the first build's scale (0.111).
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../sim/core'
import { holdOthersStill } from '../sim/testkit'
import { TICK_SEC } from '../sim/types'
import { WALK_SPEED } from '../sim/world'
import { getState, loadState, quicken, simRate, timeScale } from './store'
import { MAX_OWED, REPAY_SHARE, advance, newTicks, rateOf, takeEarly } from './ticks'
import type { Ticks } from './ticks'
import { timeScaleOf } from './typing/pace'

const TYPE = timeScaleOf('type')
const FRAME = 1 / 60

/** Sim time stepped plus banked, less what is owed, is the wall clock at the scale: the pace, kept exactly. */
const paced = (t: Ticks, ticks: number) => ticks * TICK_SEC + t.acc - t.owed

describe('the ticks', () => {
  it('mashing, step ten a second and never take one early', () => {
    const t = newTicks()
    let n = 0
    for (let f = 0; f < 600; f++) {
      n += advance(t, FRAME, 1)
      expect(takeEarly(t, 1)).toBe(false)
    }
    expect(n).toBeGreaterThanOrEqual(99)
    expect(n).toBeLessThanOrEqual(100)
    expect(t.owed).toBe(0)
  })

  it('typing the words, take the next tick at once when it is further off than a mashing tick', () => {
    const took: boolean[] = []
    for (const phase of [0, 0.2, 0.5, 0.95]) {
      const t = newTicks()
      t.acc = phase * TICK_SEC
      // The tick the press would wait for, in real seconds.
      const wait = (TICK_SEC - t.acc) / TYPE
      took.push(takeEarly(t, TYPE))
      expect(took.at(-1)).toBe(wait > TICK_SEC)
    }
    // At the scale of about 0.6 a tick is 0.17 real s: further off than a mashing tick in its first 40%.
    expect(took).toEqual([true, true, false, false])
  })

  it('keep the pace exactly: what a tick took early the ticks after it pay back, running a little slower', () => {
    const t = newTicks()
    let ticks = 0
    let wall = 0
    const tick = () => {
      wall += FRAME
      ticks += advance(t, FRAME, TYPE)
    }
    for (let f = 0; f < 31; f++) tick() // just after a tick: the next is further off than a mashing tick
    expect(takeEarly(t, TYPE)).toBe(true)
    ticks++
    expect(paced(t, ticks)).toBeCloseTo(wall * TYPE, 9)
    expect(rateOf(t, TYPE)).toBeCloseTo(TYPE * (1 - REPAY_SHARE), 12)
    // Paid back within a few real seconds, then the scale as ever.
    for (let f = 0; f < 60 * 6; f++) tick()
    expect(t.owed).toBe(0)
    expect(rateOf(t, TYPE)).toBe(TYPE)
    expect(paced(t, ticks)).toBeCloseTo(wall * TYPE, 9)
  })

  it('run at most MAX_OWED ahead: a burst of presses past it waits for the ticks as they come', () => {
    const t = newTicks()
    let early = 0
    for (let i = 0; i < 10; i++) if (takeEarly(t, TYPE)) early++
    expect(early).toBe(Math.round(MAX_OWED / TICK_SEC))
    expect(t.owed).toBeLessThanOrEqual(MAX_OWED + 1e-9)
  })
})

describe('setting off typing the words', () => {
  it('moves you on the press, not at the next tick', () => {
    const s = createGame(2)
    holdOthersStill(s)
    dispatch(s, { type: 'clock/startDay' })
    s.player.view = 'room'
    s.player.x = 30
    loadState(s, 'type')
    expect(timeScale()).toBeCloseTo(TYPE, 12)
    dispatch(s, { type: 'player/walk', dir: 1 })
    const at = s.clock.elapsedSec
    quicken()
    expect(getState().player.x).toBeCloseTo(30 + WALK_SPEED * TICK_SEC, 9)
    expect(s.clock.elapsedSec).toBeCloseTo(at + TICK_SEC, 9)
    expect(simRate()).toBeLessThan(TYPE) // paying the tick back
    loadState(s, 'mash')
    dispatch(s, { type: 'player/walk', dir: -1 })
    quicken()
    expect(getState().player.x).toBeCloseTo(30 + WALK_SPEED * TICK_SEC, 9) // mashing the tick is never far
    expect(simRate()).toBe(1)
  })
})
