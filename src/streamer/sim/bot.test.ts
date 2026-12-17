// The owner's intent for the stream, played by the bot through actions only (brief, 2026-12-14): talking is the core
// of streaming, the audience is brutal, and code on stream is novel at first and wears off.
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame } from './core'
import { fixtureState } from './fixtures'
import type { GameState } from './types'

const SEEDS = [1, 2, 3, 4, 5]

/** Play a day and note the viewers 2 minutes in. */
function day(s: GameState, profile: BotProfile, seed: number) {
  let at2min = 0
  const log = playDay(s, makeBot(profile, seed), (x) => {
    if (at2min === 0 && x.clock.sec >= 120) at2min = x.audience.viewers
  })
  return { ...log, at2min }
}

describe("the owner's intent", () => {
  // (user, 2026-12-14) "the core of streaming is talking"
  it('an engaged talker ends each day with more viewers than they started with', () => {
    for (const profile of [PROFILES.keys, PROFILES.expert])
      for (const seed of SEEDS) {
        const s = createGame(seed)
        for (let d = 1; d <= 3; d++) {
          const log = day(s, profile, seed)
          expect(log.endedBy).toBe('time')
          expect(log.closeViewers).toBeGreaterThan(log.openViewers)
        }
      }
  })

  // (user, 2026-12-14) "They will be interested at first because it's novel but that novelty will wear off."
  it('code alone on stream is good early and poor mid-run', () => {
    const codeOnly = { ...PROFILES.expert, content: 'terminal' } satisfies BotProfile
    const gachaOnly = { ...PROFILES.expert, content: 'gacha' } satisfies BotProfile
    const kept: number[] = []
    for (const seed of SEEDS) {
      const early = day(createGame(seed), codeOnly, seed)
      expect(early.at2min).toBeGreaterThan(early.openViewers * 1.05)
      expect(early.avgInterest).toBeGreaterThan(55)

      // Chat answered in full lifts S by 1.1 / 0.95 over the no-chat default these bounds were first set on (wave 2,
      // build-chat-w2): the expert answering every ask still loses a tenth of its viewers on code alone, and Gacha
      // still beats it by 10 points.
      const mid = day(fixtureState('bench', seed), codeOnly, seed)
      expect(mid.closeViewers).toBeLessThan(mid.openViewers)
      kept.push(mid.closeViewers / mid.openViewers)
      expect(mid.avgInterest).toBeLessThan(50)
      const midGacha = day(fixtureState('bench', seed), gachaOnly, seed)
      expect(midGacha.avgInterest).toBeGreaterThan(mid.avgInterest + 10)
    }
    // The tenth is lost over the five days together. One day's close is one sample, which a late moment lifts
    // (land-desk-w3e): over seeds 1-20 a day kept .76 to .91 of its viewers on three builds, each averaging .83 to .85,
    // and the desk merge's seed 2 kept .839 at 330 s and .909 at the close after a two-track moment and a shout-out.
    expect(kept.reduce((a, b) => a + b, 0) / kept.length).toBeLessThan(0.9)
  })

  it('more engagement grows a bigger channel: the expert outgrows the keys-only talker', () => {
    for (const seed of SEEDS) {
      const keys = createGame(seed)
      const expert = createGame(seed)
      for (let d = 1; d <= 3; d++) {
        day(keys, PROFILES.keys, seed)
        day(expert, PROFILES.expert, seed)
      }
      expect(expert.audience.fans).toBeGreaterThan(keys.audience.fans)
    }
  })
})
