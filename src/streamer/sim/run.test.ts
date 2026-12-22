// Whole runs, played by scripts through every system at once.
import { expect, it } from 'vitest'
import { PROFILES, botActions, makeBot, playDay } from './bot'
import { createGame, dispatch, step } from './core'
import { FIXTURES, fixtureState } from './fixtures'
import type { FixtureName } from './fixtures'
import { buildTo } from './systems/build'
import { stateProblems } from './testkit'
import type { GameState } from './types'

// (user, 2026-12-19) "let's not have a time limit or fail state"; "you can still brute-force it".
it('a run wrecked to the floor and out of money still plays through to its published game, whatever the day', () => {
  const s = fixtureState('floored')
  s.clock.day += 30 // long past any day a run is planned for
  buildTo(s, 7_000) // most of the game is built, to keep this short: the fixtures play the early days
  const bot = makeBot({ ...PROFILES.keys, mail: 'answer' }, 3)
  for (let d = 0; d < 30 && s.clock.phase !== 'won'; d++) {
    playDay(s, bot)
    expect(stateProblems(s), `day ${s.clock.day}`).toEqual([])
  }
  expect(s.clock.phase).toBe('won')
}, 120_000)

// Saves, the fixtures and the balance scripts all stand on this: one Math.random in any system ends it.
it('the same seed and the same actions give the same run', () => {
  const [one, two] = [1, 2].map(() => {
    const s = fixtureState('agents')
    const bot = makeBot({ ...PROFILES.expert, mail: 'answer' }, 9)
    while (s.clock.phase === 'live') {
      for (const a of botActions(s, bot)) dispatch(s, a)
      step(s)
    }
    playDay(s, bot)
    return JSON.stringify(s)
  })
  expect(one === two).toBe(true)
}, 60_000)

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
  }
  for (const name of FIXTURES) {
    const s = fixtureState(name)
    expect(is[name](s), name).toBe(true)
    expect(stateProblems(s), name).toEqual([])
  }
}, 60_000)
