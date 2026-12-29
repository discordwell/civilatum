// Day 1's lessons go by what Deadwatch reports and by what he types, and each of those keeps its own clock.
import { expect, it } from 'vitest'
import type { DeadwatchReport } from '../../../deadwatch/report'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'
import type { GameState } from '../../types'
import { lessonOf } from '.'

const report = (phase: DeadwatchReport['phase'], kills: number): DeadwatchReport =>
  ({ status: { kind: 'active' }, perf: 0.5, phase, focused: true, moments: [], window: { shots: 1 }, kills, hits: 1, damageTaken: 0, headshots: 0, deaths: 0, streak: 0, idleSec: 0, backSec: 9 }) as unknown as DeadwatchReport

function dayOneAtDeadwatch(): GameState {
  const s = createGame(2)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  return s
}

/** So many seconds of the match, a kill every `everySec`; returns the first lesson that came up. */
function fight(s: GameState, phase: DeadwatchReport['phase'], sec: number, everySec = Infinity): string | null {
  for (let i = 0; i < sec / TICK_SEC; i++) {
    if (i % 10 === 0) dispatch(s, { type: 'deadwatch/report', report: report(phase, (i / 10) % everySec === everySec - 1 ? 1 : 0) })
    step(s, TICK_SEC)
    const l = lessonOf(s)
    if (l && l !== 'game') return l
  }
  return null
}

// Regression (three newcomers, 2026-12-29): the first kill called the second lesson, and in the first minute they were
// interrupted four times.
it('no lesson comes while he fights a wave, one comes after each, and none while he types', () => {
  const s = dayOneAtDeadwatch()
  expect(fight(s, 'play', 35, 9)).toBeNull()
  dispatch(s, { type: 'stream/line', open: true })
  dispatch(s, { type: 'stream/typing', words: true })
  expect(fight(s, 'over', 4)).toBeNull()
  dispatch(s, { type: 'stream/line', open: false })
  expect(fight(s, 'over', 2)).toBe('face')
})

it('somebody who hits nothing is taught as well', () => {
  expect(fight(dayOneAtDeadwatch(), 'play', 50)).toBe('face')
})
