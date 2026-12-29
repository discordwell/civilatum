// Whether midnight waits stands on what the page says of his hands (senses playedAt), on the build's playtest and on which systems run on meanwhile (core step).
import { expect, it } from 'vitest'
import { dispatch, step } from '../../core'
import { fixtureState } from '../../fixtures'
import { TICK_SEC } from '../../types'
import { CLOCK } from './index'

// Regression (three newcomers, 2026-12-29): on every evening midnight cut a ride, a race or a climb off in the middle.
it.each([['lets go of the keys', 20, 20 + CLOCK.handsOffSec], ['rides on and on', 1e9, CLOCK.rideSec], ['has not touched it', 0, 0]])(
  'midnight waits for a ride he has his hands on and nobody earns by it: he %s', (_, holds, lasts) => {
    const s = fixtureState('playtest')
    s.clock.sec = CLOCK.liveSec - 1
    s.lights.on = null
    s.senses.playedAt = -1e9
    let paid: number[] = []
    let n = 0
    for (; s.clock.phase === 'live' && n < 3000; n++) {
      const over = s.clock.sec - CLOCK.liveSec
      if (over < holds && holds > 0) dispatch(s, { type: 'stream/played' })
      step(s)
      if (over > 0.2) paid.push(s.money.balance)
    }
    expect(s.clock.endedBy).toBe('time')
    expect(n * TICK_SEC - 1).toBeGreaterThan(lasts - 1)
    expect(n * TICK_SEC - 1).toBeLessThan(lasts + 2)
    paid = paid.slice(0, -1)
    expect(new Set(paid).size).toBeLessThan(2)
  })
