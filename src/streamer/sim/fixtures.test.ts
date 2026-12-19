import { describe, expect, it } from 'vitest'
import { PROFILES, botActions, makeBot } from './bot'
import { dispatch, step } from './core'
import { FIXTURES, fixtureState } from './fixtures'
import { AUDIENCE } from './systems/audience'
import { stateProblems } from './testkit'
import type { GameState } from './types'
import { TICK_SEC } from './types'

describe('fixtures', () => {
  it.each(FIXTURES)('%s is a sound state that keeps playing soundly', (name) => {
    const s = fixtureState(name)
    expect(stateProblems(s)).toEqual([])
    if (s.clock.phase === 'bench') dispatch(s, { type: 'clock/goLive' })
    const bot = makeBot(PROFILES.expert, 3)
    for (let i = 0; i < 300; i++) {
      for (const a of botActions(s, bot)) dispatch(s, a)
      step(s, TICK_SEC)
    }
    expect(stateProblems(s)).toEqual([])
  })

  it('are what their names say', () => {
    expect(fixtureState('fresh').clock).toMatchObject({ day: 1, phase: 'bench' })
    expect(fixtureState('bench').clock).toMatchObject({ phase: 'bench' })
    expect(fixtureState('bench').money.yesterday).not.toBeNull()
    expect(fixtureState('midRun').clock.phase).toBe('live')
    expect(fixtureState('lateRun').audience.share.roblox).toBeGreaterThan(0.5)
    expect(fixtureState('summary').clock).toMatchObject({ phase: 'summary', endedBy: 'time' })
    expect(fixtureState('won').clock.score).not.toBeNull()
    // (user, 2026-12-19) "burn yourself into poverty you just lose audience each time": the floor of a channel, broke,
    // on the bench of the day after its dead streams. 'lost' is its old name until the sweep.
    for (const name of ['floored', 'lost'] as const) {
      const s = fixtureState(name)
      expect(s.clock).toMatchObject({ phase: 'bench', lostBy: null })
      expect(s.clock.deadStreak).toBeGreaterThanOrEqual(3)
      expect(s.audience.fans).toBe(AUDIENCE.fanFloor)
      expect(s.money).toMatchObject({ balance: 0, credit: 0 })
    }
  })
})

describe('a save', () => {
  /** Play on from `s` and from a JSON copy of it with the same bot, and say whether they stay the same. */
  function continuesIdentically(s: GameState, sec: number): void {
    const copy = JSON.parse(JSON.stringify(s)) as GameState
    const a = makeBot(PROFILES.expert, 9)
    const b = makeBot(PROFILES.expert, 9)
    for (let i = 0; i < Math.round(sec / TICK_SEC); i++) {
      for (const x of botActions(s, a)) dispatch(s, x)
      for (const x of botActions(copy, b)) dispatch(copy, x)
      step(s, TICK_SEC)
      step(copy, TICK_SEC)
    }
    expect(JSON.stringify(copy)).toBe(JSON.stringify(s))
  }

  it('taken mid-stream continues exactly as the stream would have', () => {
    continuesIdentically(fixtureState('midRun'), 120)
  })

  it('taken late in the run continues exactly too', () => {
    continuesIdentically(fixtureState('lateRun'), 120)
  })
})
