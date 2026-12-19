// (user, 2026-12-19) "if you suck as a player or didn't realize the uprade menu existed you can still brute-force it."
// The brute profile streams like the keys player and keeps day 1's desk for the whole run: no purchase, no second
// terminal, no harness, form, fast mode or bet changed. It publishes, so no step of progress needs a purchase.
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from './bot'
import { createGame } from './core'
import type { GameState } from './types'

/** What day 1's desk is: the parts a purchase or a change on the bench would move. */
const desk = (s: GameState) => ({
  owned: [...s.mods.owned],
  cards: [...s.agents.cards],
  strap: s.agents.strap,
  harnesses: JSON.stringify(s.agents.harnesses),
  terminals: s.agents.terminals.map((t) => [t.id, t.chip, t.form]),
  bet: s.gacha.bet,
})

describe('brute force', () => {
  it('publishes with day 1 defaults throughout: nothing bought, nothing changed, fast mode never on', () => {
    for (const seed of [1, 2]) {
      const s = createGame(seed)
      const first = desk(s)
      const bot = makeBot({ ...PROFILES.brute, mail: 'answer' }, seed)
      let fast = false
      for (let d = 0; d < 60 && s.clock.phase !== 'won'; d++) {
        playDay(s, bot, (x) => void (fast ||= x.agents.fast))
        expect(desk(s), `seed ${seed} day ${s.clock.day}`).toEqual(first)
      }
      expect(fast).toBe(false)
      expect(s.clock.phase, `seed ${seed}`).toBe('won')
    }
  }, 300_000)
})
