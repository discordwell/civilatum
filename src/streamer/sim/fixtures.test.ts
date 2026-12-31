// The named states, each played to by a script through every system at once.
import { afterwards } from './afterwards'
import { expect, it } from 'vitest'
import { createGame } from './core'
import { FIXTURES, fixtureState } from './fixtures'
import type { FixtureName } from './fixtures'
import { readyShown } from './systems/build'
import { stateProblems } from './testkit'
import type { GameState } from './types'

// ?fixture=<name> and the scripts that open a page on it: the bot plays each through every system, so a change in any
// of them can leave one short of its name.
it('every named fixture is still the state its name promises', () => {
  const is: Record<FixtureName, (s: GameState) => boolean> = {
    fresh: (s) => JSON.stringify(s) === JSON.stringify(createGame(7)),
    morning: (s) => s.clock.phase === 'offline' && s.money.yesterday !== null,
    midRun: (s) => s.clock.phase === 'live',
    lateRun: (s) => s.clock.phase === 'live',
    summary: (s) => s.clock.phase === 'summary',
    ready: (s) => s.clock.phase === 'live' && readyShown(s),
    won: (s) => s.clock.phase === 'won',
    after: (s) => s.clock.phase === 'live' && afterwards(s) && s.clock.day === s.clock.score!.day + 1,
    floored: (s) => s.clock.phase === 'offline' && s.money.balance === 0 && s.clock.deadStreak > 0,
    agents: (s) => s.clock.phase === 'live' && s.agents.terminals.filter((t) => t.job && !t.job.held).length >= 2,
    crash: (s) => s.agents.terminals[0]?.scene?.kind === 'crash' && s.lights.on?.cue === 'crash',
    oneshot: (s) => s.agents.terminals[0]?.scene?.kind === 'oneshot' && s.lights.on?.cue === 'oneshot',
    playtest: (s) => s.clock.phase === 'live' && s.build.playtest !== null,
    bigWin: (s) => s.clock.phase === 'live' && s.gacha.machine.balls[0]?.slot === 'legendary',
    jackpot: (s) => s.clock.phase === 'live' && s.gacha.machine.balls[0]?.slot === 'jackpot',
    victory: (s) => s.clock.phase === 'live' && s.audience.share.deadwatch > 0 && s.deadwatch.streak > 0,
    defeat: (s) => s.clock.phase === 'live' && s.audience.share.deadwatch > 0 && s.deadwatch.streak > 0,
  }
  for (const name of FIXTURES) {
    const s = fixtureState(name)
    expect(is[name](s), name).toBe(true)
    expect(stateProblems(s), name).toEqual([])
  }
}, 60_000)
