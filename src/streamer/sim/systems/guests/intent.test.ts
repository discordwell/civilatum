// The owner's intent for the guest events, played by the bot through actions only.
// (user, 2026-12-14) "It will give you a fuck ton of free tokens and a lot of interest. This is an awesome event that
// you should try to trigger ... people are suddenly basically interested in vibe coding as long as they're around."
// (user, 2026-12-15) "This is just an event where somebody well known goes onto your chat and everyone is very
// interested in vibe coding while that event is active." "It's basically if you're playing the game and you're just
// dicking around and not finishing your game because you feel like you're being punished for it. It's sort of an
// incentive to take some time and just take advantage of it: go and make your own game."
import { describe, expect, it } from 'vitest'
import { ROSTER } from '../../../content/mail'
import { TIERS } from '../../../builds'
import { CODE_STYLES, PROFILES, makeBot, playDay } from '../../bot'
import type { BotProfile } from '../../bot'
import { createGame, drainOutbox } from '../../core'
import { fixtureState } from '../../fixtures'
import type { GameState } from '../../types'
import { dayAverages, sourceValue } from '../audience'
import { buildTo } from '../build'
import { CLOCK } from '../clock'
import { GACHA } from '../gacha'
import { GAP_SEC } from '../../../gacha/engine'
import type { GuestPolicy } from '../inbox/bot'
import { GUESTS_TUNING, onCall } from './index'

const SEEDS = [1, 2, 3, 4, 5]

/** A mid-run bench (day 6, code worn to 0.35, the game at tier 3) where the guest meter filled yesterday. */
function chased(seed: number): GameState {
  const s = fixtureState('bench', seed)
  s.guests.meter = 100
  return s
}

/**
 * The most any other source could be worth now, played as well as the game allows: Gacha Gamblor at the top bet and
 * the chute's top speed, Deadwatch played perfectly, the build in a playtest, chat and the inbox.
 */
function bestOther(s: GameState): number {
  const i = s.audience.inputs
  const as = (inputs: Partial<typeof i>): GameState => ({ ...s, audience: { ...s.audience, inputs: { ...i, ...inputs } } })
  return Math.max(
    sourceValue(as({ gacha: { rate: 1 / GAP_SEC, bet: GACHA.bets.length - 1, auto: false } }), 'gacha'),
    sourceValue(as({ deadwatch: { perf: 1, autopilot: false, idle: false, away: false } }), 'deadwatch'),
    sourceValue(as({ playtesting: true, progress: 1 }), 'roblox'),
    sourceValue(s, 'chat'),
    sourceValue(s, 'inbox'),
  )
}

interface DayOfGuests {
  visitSec: number
  codeMarginOnCall: number // the least code on stream beat the best of every other source by, while on call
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
  let margin = Infinity
  playDay(s, makeBot(profile, seed), (x) => {
    if (!onCall(x)) return
    visitTicks++
    if (x.audience.share.terminal >= 0.5) codeTicks++
    margin = Math.min(margin, sourceValue(x, 'terminal') - bestOther(x))
  })
  const avg = dayAverages(s.audience.today)
  const g = s.guests.today
  return {
    visitSec: g.visitSec,
    codeMarginOnCall: margin,
    codeShareOnCall: visitTicks ? codeTicks / visitTicks : 0,
    avgInterest: avg.interest,
    avgViewers: avg.viewers,
    closeFans: s.audience.fans,
    answered: g.answered,
    missed: g.missed,
  }
}

describe("the owner's intent: a guest's event", () => {
  // (user, 2026-12-15) "everyone is very interested in vibe coding while that event is active"
  it('makes code on stream beat every other source for about half a day, and the streamer puts it on', () => {
    for (const seed of SEEDS) {
      const d = play(seed, 'answer')
      expect(d.visitSec / CLOCK.liveSec).toBeGreaterThan(0.48)
      expect(d.visitSec / CLOCK.liveSec).toBeLessThan(0.52)
      expect(d.codeMarginOnCall).toBeGreaterThan(0)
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
    // Chat cools by more than 2.75 points of the day's interest on average, and on every seed it cools. A single seed's
    // cooling is the rest of the day's dice too: over seeds 1 to 20 it ran from 2.8 to 5.3 points on streamer/main,
    // on the economy unit and on the two merged alike, about 4 on average on each (land-economy-w3e). On seeds 1 to 5
    // it is 3.10 on streamer/main at feff956 (2.1 to 3.8 by seed) and 2.97 with the playtest changes merged (2.2 to
    // 3.6; build-playtest-w3k: the bench fixture's day 1 is played by the expert, whose playtests now end sooner).
    let cooled = 0
    for (const seed of SEEDS) {
      const met = play(seed, 'answer')
      const ignored = play(seed, 'ignore')
      expect(ignored.missed).toBeGreaterThanOrEqual(5)
      expect(ignored.visitSec).toBeLessThan(met.visitSec - 35)
      expect(ignored.avgInterest).toBeLessThan(met.avgInterest)
      expect(ignored.closeFans).toBeLessThan(met.closeFans)
      cooled += (met.avgInterest - ignored.avgInterest) / SEEDS.length
    }
    expect(cooled).toBeGreaterThan(2.75)
  })
})

/** A bot that never codes and never puts code on stream: it spins Gacha Gamblor, talks, and accepts every guest. */
const NEVER_CODES: BotProfile = { ...PROFILES.keys, content: 'gacha', code: undefined, mail: 'answer' }

interface RunOfGuests {
  offers: { day: number; sec: number; guest: string }[]
  came: string[]
  overlap: boolean // a guest arrived while another was on call
}

/** Play a whole run of `days` from day 1 and note each guest's email and who came. `hold` runs after every tick. */
function run(profile: BotProfile, seed: number, days: number, hold?: (s: GameState) => void): RunOfGuests {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const out: RunOfGuests = { offers: [], came: [], overlap: false }
  let on = false
  for (let d = 0; d < days && (s.clock.phase === 'bench' || s.clock.phase === 'summary'); d++)
    playDay(s, bot, (x) => {
      hold?.(x)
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

/** The pace the meter measures against (the whole build by day GUESTS_TUNING.paceDays): points a day. */
const PACE = TIERS[TIERS.length - 1]!.points / GUESTS_TUNING.paceDays
/** The days a run is played here: the 20 the meter's rhythm was measured over. Nothing ends a run on its last. */
const RUN_DAYS = 20

/**
 * A whole run of a player whose build stays at `share` of that pace: the never-coding bot, its build set by hand after
 * every tick, so the meter is measured apart from how fast the agents happen to build.
 */
function held(share: number, seed: number): RunOfGuests {
  const days = (s: GameState): number => s.clock.day - 1 + s.clock.sec / CLOCK.liveSec
  return run(NEVER_CODES, seed, RUN_DAYS, (s) => buildTo(s, share * PACE * days(s)))
}

describe("the owner's intent: the guest meter", () => {
  it('offers a player who never codes an event by day 3, and about every second day after', () => {
    for (const seed of [1, 2]) {
      const r = run(NEVER_CODES, seed, RUN_DAYS)
      expect(r.offers[0]!.day).toBeLessThanOrEqual(3)
      const gaps = r.offers.slice(1).map((o, i) => o.day - r.offers[i]!.day)
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
      expect(mean).toBeGreaterThanOrEqual(1.6)
      expect(mean).toBeLessThanOrEqual(2.4)
      expect(r.offers.length).toBeGreaterThanOrEqual(8)
    }
  })

  // Regression (play-w3f): players who code met their first event on day 6 or 7, and the best none in a run. A player
  // on the pace that publishes by day 20 meets its first by day 3 and then one about every third day.
  it('offers a player on the pace that publishes by day 20 an event by day 3, then one about every third day', () => {
    for (const seed of [1, 2]) {
      const r = held(1, seed)
      expect(r.offers[0]!.day).toBeLessThanOrEqual(3)
      const gaps = r.offers.slice(1).map((o, i) => o.day - r.offers[i]!.day)
      const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
      expect(mean, gaps.join(' ')).toBeGreaterThanOrEqual(2.5)
      expect(mean, gaps.join(' ')).toBeLessThanOrEqual(3.5)
      expect(held(0.9, seed).came.length).toBeGreaterThanOrEqual(r.came.length)
    }
  }, 60_000)

  it('offers more events the further the build falls behind the pace, up to the one who never codes', () => {
    const counts = [1, 0.8, 0.6, 0.4].map((share) => held(share, 1).came.length)
    counts.push(run(NEVER_CODES, 1, RUN_DAYS).came.length)
    for (let i = 1; i < counts.length; i++) expect(counts[i], counts.join(' ')).toBeGreaterThanOrEqual(counts[i - 1]!)
    expect(counts.at(-1)! - counts[0]!).toBeGreaterThanOrEqual(2)
  }, 60_000)

  // "every player meets the first one by day 3" (play-w3f's brief): the bots who code, as they play.
  it('brings every coding player its first event by day 3', () => {
    for (const name of ['best', 'expert', 'keys', 'average', 'weak'] as const)
      for (const seed of [1, 2]) {
        const r = run({ ...PROFILES[name], mail: 'answer' }, seed, 3)
        expect(r.came.length, `${name}, seed ${seed}`).toBeGreaterThan(0)
      }
  }, 120_000)

  it('brings one guest at a time, and every guest before any comes twice', () => {
    const r = run(NEVER_CODES, 1, RUN_DAYS)
    expect(r.overlap).toBe(false)
    for (let i = 0; i < r.came.length; i++) {
      const counts = ROSTER.map((g) => r.came.slice(0, i + 1).filter((x) => x === g.id).length)
      expect(Math.max(...counts) - Math.min(...counts), r.came.join(' ')).toBeLessThanOrEqual(1)
    }
  })
})

// (user, 2026-12-15) "It's sort of an incentive to take some time and just take advantage of it: go and make your
// own game." A player who mostly entertains and codes little, but drops everything to code while a guest is on call.
const CODES_ON_CALL: BotProfile = {
  ...PROFILES.expert,
  code: { ...CODE_STYLES.expert, share: 0.12 },
  codeOnCall: 1,
}

describe("the owner's intent: what an event is for", () => {
  // Compared at the end of the day the event came: the run that takes it is played until a guest has been on call,
  // the one that turns it down as many days. One day's gap is one sample of its dice: on streamer/main the six-day gap
  // ran from -125 to 1,519 points over seeds 1-12 (three seeds behind, seed 1 at 610 against the 300 asked of it). On
  // this tree (tidysim-w3f) the event-day gap runs -74 to 761 over seeds 1-12, a mean of 287, behind on three seeds:
  // fast mode is now 2x, not 2.5x, so a call of coding builds less than it did, and the $15,000 credit is not what
  // limits it (at $22,500 the gaps were the same to the point). So more is built on the twelve together; one seed is
  // not asked to show it. What it shows is the bot's own coding through the call: this bot's money and worker cap
  // never hold it back, so the event's credit and extra agents build nothing for it (verify-tidysim-w3f-r1: with both
  // taken away the gaps were the same on every seed). The test below holds the gifts.
  it('a bot that codes through its events has more built than the same bot turning them down', () => {
    const gaps: number[] = []
    for (let seed = 1; seed <= 12; seed++) {
      const took = createGame(seed)
      const taker = makeBot({ ...CODES_ON_CALL, mail: 'answer' }, seed)
      let days = 0
      while (took.guests.visits === 0 && days < 12) {
        playDay(took, taker)
        days++
      }
      expect(took.guests.visits, `seed ${seed}`).toBeGreaterThanOrEqual(1)
      const turnedDown = createGame(seed)
      const decliner = makeBot({ ...CODES_ON_CALL, mail: 'decline' }, seed)
      for (let d = 0; d < days; d++) playDay(turnedDown, decliner)
      expect(turnedDown.guests.visits).toBe(0)
      gaps.push(took.build.points - turnedDown.build.points)
    }
    expect(gaps.reduce((a, b) => a + b, 0) / gaps.length, gaps.map(Math.round).join(' ')).toBeGreaterThan(0)
  }, 300_000)

  // (user, 2026-12-14) "It will give you a fuck ton of free tokens". The event's gifts, its token credit and the agents
  // it adds to the worker cap, build more for a player whom money holds back: the average keys player, who goes fast
  // and swarms only while the balance allows, coding through the call. The same day is played again with both gifts
  // taken away as the guest arrives. Regression (verify-tidysim-w3f-r1): no test of what the event is for could see
  // them; with both taken out of the game the one above still passed. On seeds 1-20 (tidysim-w3f-r1) the gifts built
  // 55 to 422 points more (mean 267, spread about 100; the credit and the agents about half each), so more on every
  // seed and over 100 more on the mean of eight, about five spreads of that mean inside it. Since a keys player's face
  // rests neutral after a grin (play-w3f defect 1, build-playfix-w3g) the average earns more and money holds it back
  // less: on seeds 1-40 the gifts built -206 to 382 points more (mean 140 at 10 s a grin, fix-playfix-w3g-r1), less on
  // 6 seeds of 40, where the event comes on another day or under other dice, and the means of five pools of eight were
  // 76 to 170. So the mean of eight only, over 40: every pool's mean was above that, the lowest by 36. The rush
  // (GUESTS_TUNING.rush: every agent at fast speed for the Regular price) is a gift too, and goes with them
  // (build-money-w3g: on seeds 1-8 and 21-60 the gifts then built 53 to 401 points more, mean 193).
  it("the event's credit and agents build more for a player whom money holds back", () => {
    const gaps: number[] = []
    for (let seed = 1; seed <= 8; seed++) {
      const play = (gifts: boolean, days?: number) => {
        const s = createGame(seed)
        const bot = makeBot({ ...PROFILES.average, codeOnCall: 1, mail: 'answer' }, seed)
        let played = 0
        let taken = false
        try {
          while (days === undefined ? s.guests.visits === 0 && played < 12 : played < days) {
            playDay(s, bot, (x) => {
              if (gifts || taken || !x.guests.visit) return
              taken = true
              const credit = x.outbox.flatMap((e) => (e.type === 'guests/arrive' ? [e.credit] : [])).at(-1) ?? 0
              x.money.credit = Math.max(0, x.money.credit - credit)
              x.guests.workers = 0
              GUESTS_TUNING.rush = false
            })
            played++
          }
        } finally {
          GUESTS_TUNING.rush = true
        }
        return { s, played }
      }
      const given = play(true)
      expect(given.s.guests.visits, `seed ${seed}`).toBe(1)
      const without = play(false, given.played)
      expect(without.s.guests.visits, `seed ${seed}`).toBe(1)
      gaps.push(given.s.build.points - without.s.build.points)
    }
    const said = gaps.map(Math.round).join(' ')
    expect(gaps.reduce((a, b) => a + b, 0) / gaps.length, said).toBeGreaterThan(40)
  }, 300_000)
})
