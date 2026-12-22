// A whole run from the worst place, played by a script through every system at once.
import { expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from './bot'
import { fixtureState } from './fixtures'
import { buildTo } from './systems/build'
import { stateProblems } from './testkit'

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
