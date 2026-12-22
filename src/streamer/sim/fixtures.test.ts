// The named states, each played to by a script through every system at once.
import { expect, it } from 'vitest'
import { createGame } from './core'
import { FIXTURES, fixtureState } from './fixtures'
import type { FixtureName } from './fixtures'
import { stateProblems } from './testkit'
import type { GameState } from './types'

// ?fixture=<name> and the scripts that open a page on it: the bot plays each through every system, so a change in any
// of them can leave one short of its name.
it('every named fixture is still the state its name promises', () => {
  const is: Record<FixtureName, (s: GameState) => boolean> = {
    fresh: (s) => JSON.stringify(s) === JSON.stringify(createGame(7)),
    bench: (s) => s.clock.phase === 'bench' && s.money.yesterday !== null,
    midRun: (s) => s.clock.phase === 'live',
    lateRun: (s) => s.clock.phase === 'live',
    summary: (s) => s.clock.phase === 'summary',
    won: (s) => s.clock.phase === 'won',
    floored: (s) => s.clock.phase === 'bench' && s.money.balance === 0 && s.clock.deadStreak > 0,
    agents: (s) => s.clock.phase === 'live' && s.agents.terminals.filter((t) => t.job && !t.job.wait).length >= 2,
    playtest: (s) => s.clock.phase === 'live' && s.build.playtest !== null,
    victory: (s) => s.clock.phase === 'live' && s.audience.share.deadwatch > 0 && s.deadwatch.streak > 0,
    defeat: (s) => s.clock.phase === 'live' && s.audience.share.deadwatch > 0 && s.deadwatch.streak > 0,
  }
  for (const name of FIXTURES) {
    const s = fixtureState(name)
    expect(is[name](s), name).toBe(true)
    expect(stateProblems(s), name).toEqual([])
  }
}, 60_000)
