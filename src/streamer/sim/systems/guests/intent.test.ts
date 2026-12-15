// The owner's intent for the guests, played by the bot through actions only (brief, 2026-12-14): "It will give you a
// fuck ton of free tokens and a lot of interest. This is an awesome event that you should try to trigger ... people are
// suddenly basically interested in vibe coding as long as they're around. It lasts for like half a day."
import { describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { fixtureState } from '../../fixtures'
import type { GameState } from '../../types'
import { dayAverages, sourceValue } from '../audience'
import { CLOCK } from '../clock'
import type { GuestPolicy } from '../inbox/bot'
import { onCall } from './index'

const SEEDS = [1, 2, 3, 4, 5]

/** A mid-run bench (day 6, code worn to 0.35, the game at tier 3) where the buzz meter filled yesterday. */
function chased(seed: number): GameState {
  const s = fixtureState('bench', seed)
  s.guests.meter = 100
  return s
}

interface DayOfGuests {
  visitSec: number
  codeValueOnCall: number // the lowest value of code on stream while they were on call
  codeShareOnCall: number // the share of call time with code at least half the frame
  avgInterest: number
  avgViewers: number
  closeFans: number
  answered: number
  missed: number
}

function play(seed: number, guests: GuestPolicy): DayOfGuests {
  const s = chased(seed)
  // Rainbow names and the terminals are left alone on every day compared. What a shout-out draws (a raid, gift subs)
  // and what the agents' dice bring (when a new build lands, what its playtest shows) part the two days once they
  // differ, and either can outweigh the guests' own effect on interest and fans.
  const profile: BotProfile = { ...PROFILES.expert, shouts: 0, code: undefined, mail: guests }
  let visitTicks = 0
  let codeTicks = 0
  let lowest = Infinity
  playDay(s, makeBot(profile, seed), (x) => {
    if (!onCall(x)) return
    visitTicks++
    if (x.audience.share.terminal >= 0.5) codeTicks++
    lowest = Math.min(lowest, sourceValue(x, 'terminal'))
  })
  const avg = dayAverages(s.audience.today)
  const g = s.guests.today
  return {
    visitSec: g.visitSec,
    codeValueOnCall: lowest,
    codeShareOnCall: visitTicks ? codeTicks / visitTicks : 0,
    avgInterest: avg.interest,
    avgViewers: avg.viewers,
    closeFans: s.audience.fans,
    answered: g.answered,
    missed: g.missed,
  }
}

describe("the owner's intent: the guests", () => {
  it('make code on stream good for about half a day, and the streamer puts it on', () => {
    for (const seed of SEEDS) {
      const d = play(seed, 'answer')
      expect(d.visitSec / CLOCK.liveSec).toBeGreaterThan(0.48)
      expect(d.visitSec / CLOCK.liveSec).toBeLessThan(0.52)
      expect(d.codeValueOnCall).toBeGreaterThanOrEqual(1.7)
      expect(d.codeShareOnCall).toBeGreaterThan(0.8) // mid-run, the best thing to show is suddenly the code
      expect(d.missed).toBe(0)
    }
  })

  it('are worth chasing: the day they come beats the day they are turned down', () => {
    for (const seed of SEEDS) {
      const met = play(seed, 'answer')
      const declined = play(seed, 'decline')
      expect(declined.visitSec).toBe(0)
      expect(met.avgInterest).toBeGreaterThan(declined.avgInterest + 5)
      expect(met.avgViewers).toBeGreaterThan(declined.avgViewers * 1.08)
      expect(met.closeFans).toBeGreaterThan(declined.closeFans * 1.12)
    }
  })

  it('left on read, waste it: the call ends early and chat cools', () => {
    for (const seed of SEEDS) {
      const met = play(seed, 'answer')
      const ignored = play(seed, 'ignore')
      expect(ignored.missed).toBeGreaterThanOrEqual(5)
      expect(ignored.visitSec).toBeLessThan(met.visitSec - 35)
      expect(ignored.avgInterest).toBeLessThan(met.avgInterest - 3)
      expect(ignored.closeFans).toBeLessThan(met.closeFans)
    }
  })
})
