// The window keeps an arrow key down for as long as the simulation says that call waits for the last ball.
import { expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'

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
