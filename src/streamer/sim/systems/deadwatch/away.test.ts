// The page holds the match for as long as this says (ui/windows/deadwatch/body.tsx), and chat must go on taking it for a paused game
// meanwhile. Regression (two newcomers, 2026-12-29): the dead ate him three times while he read one letter.
import { expect, it } from 'vitest'
import type { DeadwatchReport } from '../../../deadwatch/report'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'
import { DEADWATCH, deadWait } from './index'

const report = (focused: boolean): DeadwatchReport => ({
  perf: 0.6, status: focused ? { kind: 'active' } : { kind: 'idle', why: 'unfocused' }, idleSec: 0, backSec: null, playedBack: false, lent: false, waiting: false, focused, phase: 'play',
  hits: 0, kills: 0, headshots: 0, deaths: 0, damageTaken: 0, streak: 0, moments: [], window: { shots: 1 },
} as unknown as DeadwatchReport)

it('the dead wait while he is off for a moment, and no longer than chat does', () => {
  const s = createGame(5)
  dispatch(s, { type: 'clock/skipTutorial' })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  dispatch(s, { type: 'deadwatch/report', report: report(true) })
  step(s, TICK_SEC)
  expect(deadWait(s)).toBe(false)
  dispatch(s, { type: 'desk/focus', pane: 'inbox' })
  dispatch(s, { type: 'deadwatch/report', report: report(false) })
  // Not one more report comes from a match that stands still.
  for (let t = 0; t < DEADWATCH.awaySec - 1; t += TICK_SEC) step(s, TICK_SEC)
  expect([deadWait(s), s.audience.inputs.deadwatch.idle]).toEqual([true, false])
  for (let t = 0; t < 2; t += TICK_SEC) step(s, TICK_SEC)
  expect([deadWait(s), s.audience.inputs.deadwatch.idle]).toEqual([false, true])
  dispatch(s, { type: 'deadwatch/report', report: report(false) })
  dispatch(s, { type: 'desk/focus', pane: 'deadwatch' })
  expect(deadWait(s)).toBe(false)
})
