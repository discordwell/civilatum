// The bench shopper's two rules agree: what it keeps live for its next purchase is what the next bench needs to make it.
import { describe, expect, it } from 'vitest'
import { PROFILES, SHOPS, makeBot, playDay } from '../../bot'
import { createGame, dispatch } from '../../core'
import { nextBuy, savingFor } from './bot'

describe('the bench shopper', () => {
  // Regression (build-rules-w3i): savingFor kept the bare price live, nextBuy wanted the price and 20 s of income on
  // the bench, so a day spent saving for the Swarm reached the bench short and bought nothing.
  it('buys at the next bench with what it kept live for the purchase', () => {
    for (const seed of [1, 2, 3]) {
      const s = createGame(seed)
      const bot = makeBot(PROFILES.keys, seed)
      let lastLive = 0
      playDay(s, bot, (x) => {
        if (x.clock.phase === 'live') lastLive = savingFor(x, SHOPS.keys)
      })
      dispatch(s, { type: 'clock/nextDay' })
      expect(s.clock.phase).toBe('bench')
      const kept = savingFor(s, SHOPS.keys)
      expect(kept).toBeGreaterThan(0)
      // What it kept to the stream's last second is what the bench asks for, to the cent's worth of rounding.
      expect(Math.abs(lastLive - kept)).toBeLessThan(0.01 * kept)
      s.money.balance = kept
      expect(nextBuy(s, SHOPS.keys)).not.toBeNull()
      s.money.balance = kept - 1
      expect(nextBuy(s, SHOPS.keys)).toBeNull()
    }
  })
})
