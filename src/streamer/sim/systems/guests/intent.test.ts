// The owner's intent for the guest events, played by the bot through actions only.
// (user, 2026-12-14) "It will give you a fuck ton of free tokens and a lot of interest. This is an awesome event that
// you should try to trigger ... people are suddenly basically interested in vibe coding as long as they're around."
// (user, 2026-12-15) "This is just an event where somebody well known goes onto your chat and everyone is very
// interested in vibe coding while that event is active." "It's basically if you're playing the game and you're just
// dicking around and not finishing your game because you feel like you're being punished for it. It's sort of an
// incentive to take some time and just take advantage of it: go and make your own game."
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../../../content/mail'
import { PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { createGame, drainOutbox } from '../../core'
import { fixtureState } from '../../fixtures'
import type { GameState } from '../../types'
import { dayAverages, sourceValue } from '../audience'
import { CLOCK } from '../clock'
import type { GuestPolicy } from '../inbox/bot'
import { onCall } from './index'

const SEEDS = [1, 2, 3, 4, 5]

/** A mid-run bench (day 6, code worn to 0.35, the game at tier 3) where the guest meter filled yesterday. */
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

describe("the owner's intent: a guest's event", () => {
  it('makes code on stream good for about half a day, and the streamer puts it on', () => {
    for (const seed of SEEDS) {
      const d = play(seed, 'answer')
      expect(d.visitSec / CLOCK.liveSec).toBeGreaterThan(0.48)
      expect(d.visitSec / CLOCK.liveSec).toBeLessThan(0.52)
      expect(d.codeValueOnCall).toBeGreaterThanOrEqual(1.7)
      expect(d.codeShareOnCall).toBeGreaterThan(0.8) // mid-run, the best thing to show is suddenly the code
      expect(d.missed).toBe(0)
    }
  })

  it('is worth taking: the day a guest comes beats the day they are turned down', () => {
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

/** A bot that never codes and never puts code on stream: it spins Gacha Gamblor, talks, and accepts every guest. */
const NEVER_CODES: BotProfile = { ...PROFILES.keys, content: 'gacha', code: undefined, mail: 'answer' }

interface RunOfGuests {
  offers: { day: number; sec: number; guest: string }[]
  came: string[]
  overlap: boolean // a guest arrived while another was on call
}

/** Play a whole run of `days` from day 1 and note each guest's email and who came. */
function run(profile: BotProfile, seed: number, days: number): RunOfGuests {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const out: RunOfGuests = { offers: [], came: [], overlap: false }
  let on = false
  for (let d = 0; d < days && (s.clock.phase === 'bench' || s.clock.phase === 'summary'); d++)
    playDay(s, bot, (x) => {
      for (const ev of drainOutbox(x)) {
        if (ev.type === 'guests/invite') out.offers.push({ day: x.clock.day, sec: x.clock.sec, guest: ev.guest })
        if (ev.type === 'guests/arrive') {
          out.overlap ||= on
          on = true
          out.came.push(ev.guest)
        }
        if (ev.type === 'guests/leave') on = false
      }
    })
  return out
}

describe("the owner's intent: the guest meter", () => {
  it('offers a player who never codes an event by day 3, and about every second day after', () => {
    for (const seed of [1, 2]) {
      const r = run(NEVER_CODES, seed, CLOCK.lastDay)
      expect(r.offers[0]!.day).toBeLessThanOrEqual(3)
      const gaps = r.offers.slice(1).map((o, i) => o.day - r.offers[i]!.day)
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
      expect(mean).toBeGreaterThanOrEqual(1.6)
      expect(mean).toBeLessThanOrEqual(2.4)
      expect(r.offers.length).toBeGreaterThanOrEqual(8)
    }
  })

  it('brings one guest at a time, and every guest before any comes twice', () => {
    const r = run(NEVER_CODES, 1, CLOCK.lastDay)
    expect(r.overlap).toBe(false)
    for (let i = 0; i < r.came.length; i++) {
      const counts = ROSTER.map((g) => r.came.slice(0, i + 1).filter((x) => x === g.id).length)
      expect(Math.max(...counts) - Math.min(...counts), r.came.join(' ')).toBeLessThanOrEqual(1)
    }
  })
})
