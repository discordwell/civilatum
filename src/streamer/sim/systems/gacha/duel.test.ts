// The window keeps an arrow key down for as long as the simulation says that call waits for the last ball.
import { expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { BIG_WIN_SEC, type BigWin } from '../../../gacha/bigwin'
import { TICK_SEC } from '../../types'
import { DUEL, claudeWaits, onARun } from './duel'

// Regression (a tester, 2026-12-29): whoever called in the rhythm of the balls was a moment early, and nothing happened.
it('a call just before the last called ball is down goes as soon as it is; one long before costs nothing', () => {
  const s = createGame(2)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'gacha' })
  const wait = (sec: number): void => {
    for (let t = 0; t < sec; t += TICK_SEC) step(s, TICK_SEC)
  }
  dispatch(s, { type: 'gacha/call', side: 1 })
  wait(0.4)
  dispatch(s, { type: 'gacha/call', side: -1 })
  expect(s.gacha.duel.early).toBeNull()
  wait(0.8)
  dispatch(s, { type: 'gacha/call', side: -1 })
  expect(s.gacha.duel).toMatchObject({ early: -1, calls: 1 })
  wait(0.6)
  expect(s.gacha.duel).toMatchObject({ early: null, calls: 2 })
  expect(s.gacha.machine.balls.map((b) => b.call?.side)).toEqual([-1])
})

// Regression (a tester, 2026-12-29): a big win fell into a run of seven, day 1's lesson took the machine away in the middle of it, and chat wrote that nothing was falling.
it('he is on his run until he has had time to go on after a big win', () => {
  const s = createGame(2)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'gacha' })
  const { duel } = s.gacha
  Object.assign(duel, { run: 7, calledAt: s.clock.sec })
  s.gacha.bigWin = { id: 1, slot: 'legendary', at: s.clock.sec + 1.2 } as unknown as BigWin
  const wait = (sec: number): void => void (s.clock.sec += sec)
  wait(BIG_WIN_SEC)
  expect([onARun(s), claudeWaits(s)]).toEqual([true, true])
  wait(DUEL.waitSec - 1)
  expect(onARun(s)).toBe(true)
  wait(3)
  expect([onARun(s), claudeWaits(s)]).toEqual([false, false])
})
