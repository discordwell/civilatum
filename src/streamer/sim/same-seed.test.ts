// The same day twice, played by a script through every system at once.
import { expect, it } from 'vitest'
import { PROFILES, botActions, makeBot, playDay } from './bot'
import { dispatch, step } from './core'
import { fixtureState } from './fixtures'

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
