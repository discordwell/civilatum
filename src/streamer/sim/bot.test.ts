// The owner's intent for the stream, played by the bot through actions only (brief, 2026-12-14): talking is the core
// of streaming, the audience is brutal, and code on stream is novel at first and wears off.
import { describe, expect, it } from 'vitest'
import { TIERS } from '../builds'
import { PROFILES, botActions, makeBot, playDay } from './bot'
import type { BotProfile } from './bot'
import { createGame, dispatch, step } from './core'
import { fixtureState } from './fixtures'
import { UNLOCKS, gauges, unlockStatus } from './systems/agents'
import { moneyHolds } from './systems/agents/bot'
import { presetHarness } from './systems/agents/cards'
import type { CardKind } from './systems/agents/types'
import { CLOCK, paceOf } from './systems/clock'
import { GACHA } from './systems/gacha'
import { earnedOf } from './systems/money'
import { savingFor } from './systems/upgrades/bot'
import type { GameState } from './types'

const SEEDS = [1, 2, 3, 4, 5]
/**
 * The most days a run is played here. A cap on the test, not a season: nothing ends a run but publishing (user,
 * 2026-12-19: "let's not have a time limit or fail state"), and every profile that codes publishes well inside it.
 */
const CAP = 40

/** Play a day and note the viewers 2 minutes in. */
function day(s: GameState, profile: BotProfile, seed: number, bot = makeBot(profile, seed)) {
  let at2min = 0
  const log = playDay(s, bot, (x) => {
    if (at2min === 0 && x.clock.sec >= 120) at2min = x.audience.viewers
  })
  return { ...log, at2min }
}

describe("the owner's intent", () => {
  // (user, 2026-12-14) "the core of streaming is talking"
  // A day's last minute can be a playtest of an early build, dull to chat, so the viewers it ends with are held on
  // most days, and the day's average viewers on every one (build-money-w3g: the keys player's day 3 ended in a
  // stamping playtest on two seeds of five, down from about 70,000 to 48,000 in its last minute).
  it('an engaged talker ends each day with more viewers than they started with', () => {
    let days = 0
    let grew = 0
    for (const profile of [PROFILES.keys, PROFILES.expert])
      for (const seed of SEEDS) {
        const s = createGame(seed)
        for (let d = 1; d <= 3; d++) {
          const log = day(s, profile, seed)
          expect(log.endedBy).toBe('time')
          expect(log.avgViewers, `${profile.name} seed ${seed} day ${d}`).toBeGreaterThan(log.openViewers)
          days++
          if (log.closeViewers > log.openViewers) grew++
        }
      }
    expect(grew / days).toBeGreaterThan(0.8)
  })

  // (user, 2026-12-14) "They will be interested at first because it's novel but that novelty will wear off."
  it('code alone on stream is good early and poor mid-run', () => {
    // Code alone: it does not playtest, since a playtest goes on stream while the bot drives it (tidysim-w3f).
    const code = { ...PROFILES.expert.code, playtest: false }
    const codeOnly = { ...PROFILES.expert, content: 'terminal', code } satisfies BotProfile
    const gachaOnly = { ...PROFILES.expert, content: 'gacha' } satisfies BotProfile
    const kept: number[] = []
    const ahead: number[] = []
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
      expect(midGacha.avgInterest).toBeGreaterThan(mid.avgInterest)
      ahead.push(midGacha.avgInterest - mid.avgInterest)
    }
    // Gacha's lead is one day's dice a seed: over seeds 1-12 it ran 12.1 to 20.0 points (mean 16.0, tidysim-w3f), so
    // the 10 points are held on the five together.
    expect(ahead.reduce((a, b) => a + b, 0) / ahead.length).toBeGreaterThan(10)
    // The tenth is lost over the five days together. One day's close is one sample, which a late moment lifts
    // (land-desk-w3e): over seeds 1-20 a day kept .76 to .91 of its viewers on three builds, each averaging .83 to .85,
    // and the desk merge's seed 2 kept .839 at 330 s and .909 at the close after a two-track moment and a shout-out.
    expect(kept.reduce((a, b) => a + b, 0) / kept.length).toBeLessThan(0.9)
  })

  // (user, 2026-12-14) "you are going to have to make the partial games because one of the steps is to playtest them".
  // The first playable build is the hook. Regression (w3e-open economy, tidysim-w3f): a careful first day (one
  // terminal in Regular mode, a few prompts between Say lines, Gacha on stream) ended at 243 points by hand on seed 61,
  // short of CAR GAME (1) at 300, and day 2's bench had every card locked and every shop row short of money. On seeds
  // 1-20 and 61 the careful bot now reaches 300 at 185 to 295 s (most near 190) and plays the build the moment it
  // comes; it used to end day 1 at 150 to 220 points.
  it('a careful first day reaches the first playable build with time to play it, and day 2 has something to buy', () => {
    const SEEN = [61, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    const at: number[] = []
    for (const seed of SEEN) {
      const s = createGame(seed)
      let reached: number | null = null
      let played: number | null = null
      playDay(s, makeBot({ ...PROFILES.careful, shop: undefined }, seed), (x) => {
        for (const ev of x.outbox) if (ev.type === 'build/playtest' && ev.tier === 1) played ??= x.clock.sec
        x.outbox.length = 0
        if (x.build.points >= TIERS[1]!.points) reached ??= x.clock.sec
      })
      // A minute left at least: the build drives for 30 s.
      expect(reached, `seed ${seed}`).not.toBeNull()
      expect(reached!, `seed ${seed}`).toBeLessThanOrEqual(CLOCK.liveSec - 60)
      expect(played, `seed ${seed}`).not.toBeNull()
      at.push(reached!)

      // Day 2's bench: an open card the money pays for, and a harness with it does more than the one it has: faster
      // or with fewer bugs, on the bench's own gauges.
      dispatch(s, { type: 'clock/nextDay' })
      const a = s.agents
      const now = gauges(a.harnesses[0]!)
      const helps = UNLOCKS.filter((u) => u.kind === 'card' && unlockStatus(s, u.id) === 'open' && u.price <= s.money.balance)
        .map((u) => gauges(presetHarness(a.harnesses[0]!.spell, [...a.cards, u.id as CardKind], a.strap)))
        .filter((g) => g.perSec > now.perSec * 1.1 || g.bugsPer1000 < now.bugsPer1000 * 0.9)
      expect(helps.length, `seed ${seed}`).toBeGreaterThan(0)
    }
    expect(at.reduce((x, y) => x + y, 0) / at.length).toBeLessThan(240)
  }, 120_000)

  // (user, 2026-12-14) "if you're playing and you're engaging and you're responding, you still have to talk and
  // respond to people in the chat". Regression (w3e-open keysplay and economy, tidysim-w3f): no bot made the T call-out,
  // the keys player's mouth while a playtest or Deadwatch has the keys; the keys bots mashed the Say box there, which a
  // player cannot reach, and drove their playtests off stream behind Gacha Gamblor.
  it('a keys player shows its playtests and calls out with T while it drives them and while it plays Deadwatch', () => {
    const s = fixtureState('bench', 4) // Flip Lot, its first look not yet played
    const said: { game: string; on: boolean }[] = []
    let saidInPlaytest = 0
    playDay(s, makeBot(PROFILES.keys, 4), (x) => {
      for (const ev of x.outbox) {
        if (ev.type === 'stream/calledOut') said.push({ game: ev.game, on: x.audience.share.roblox > 0.3 })
        if (ev.type === 'stream/said' && x.desk.focus === 'roblox' && x.build.playtest) saidInPlaytest++
      }
      x.outbox.length = 0
    })
    const inPlaytests = said.filter((x) => x.game === 'roblox')
    expect(s.build.today.playtests).toBeGreaterThan(0)
    expect(inPlaytests.length).toBeGreaterThan(5)
    expect(inPlaytests.every((x) => x.on)).toBe(true) // the playtest is what the stream shows
    expect(saidInPlaytest).toBe(0)

    // Broke, it plays Deadwatch (it is free) and calls out there.
    const broke = fixtureState('bench', 4)
    const inDeadwatch: string[] = []
    playDay(broke, makeBot({ ...PROFILES.keys, code: undefined }, 4), (x) => {
      x.money.balance = 0
      for (const ev of x.outbox) if (ev.type === 'stream/calledOut') inDeadwatch.push(ev.game)
      x.outbox.length = 0
    })
    expect(inDeadwatch.filter((g) => g === 'deadwatch').length).toBeGreaterThan(20)
  }, 60_000)

  // Regression (play-w3f): a keys player's first playtest of CAR GAME (1) on stream took interest from 70 to 26, since
  // an early build was worth 0.15 on stream. A build chat has not seen played is a first look: the first playtest of
  // each new build holds the stream. Over seeds 1-6 (build-money-w3g) interest through a first playtest averaged 0.96
  // of where it stood when it began, the lowest 0.87; before, 0.59 and the lowest 0.46.
  it("a keys player's first look at each new build holds the stream while it drives it", () => {
    const held: number[] = []
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = createGame(seed)
      const bot = makeBot(PROFILES.keys, seed)
      for (let d = 1; d <= 2; d++) {
        let first: { start: number; sum: number; n: number } | null = null
        const seen = new Set<number>(s.build.played)
        playDay(s, bot, (x) => {
          const pt = x.build.playtest
          if (pt && !first && !seen.has(pt.tier) && x.audience.share.roblox > 0.5) {
            first = { start: x.audience.interest, sum: 0, n: 0 }
            seen.add(pt.tier)
          }
          if (first && pt) {
            first.sum += x.audience.interest
            first.n++
          }
          if (first && !pt) {
            held.push(first.sum / first.n / first.start)
            first = null
          }
        })
      }
    }
    expect(held.length).toBeGreaterThanOrEqual(10)
    for (const h of held) expect(h).toBeGreaterThan(0.7)
    expect(held.reduce((a, b) => a + b, 0) / held.length).toBeGreaterThan(0.85)
  }, 120_000)

  // (user, 2026-12-14) "So playing Overlock is like your recovery mode because if you're playing and you're engaging
  // and you're responding, you still have to talk and respond to people in the chat." Regression (play-w3f): from a
  // broke day-6 state ($899, Claude Auto-Spin owned), the keys bot left an idle Gacha Gamblor on stream, its streams
  // died three days running, which then ended the run. Under Auto-Spin's floor Claude does not spin, and the bot left the
  // machine to Claude while it typed. It clicks the machine itself then, and plays Deadwatch once it cannot pay a ball.
  it('a bot that owns Auto-Spin spins by hand while it types if Claude cannot, and plays Deadwatch once broke', () => {
    const s = fixtureState('bench', 4)
    s.mods.owned.push('autoSpin')
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    dispatch(s, { type: 'clock/goLive' })
    step(s) // the machine's share of the frame is the audience's, read each tick
    const bot = makeBot(PROFILES.keys, 4)
    const spinsWhileTyping = (balance: number): boolean => {
      s.money.balance = balance
      bot.coder.typing = { term: 1, steer: false }
      bot.nextSpin = 0
      return botActions(s, bot).some((a) => a.type === 'gacha/spin')
    }
    expect(spinsWhileTyping(GACHA.autoFloor - 100)).toBe(true) // Claude cannot spin: the hands do
    expect(spinsWhileTyping(GACHA.autoFloor + 5_000)).toBe(false) // Claude spins it
    s.money.balance = GACHA.bets[0]! - 1 // not one ball
    bot.nextLook = 0
    expect(botActions(s, bot)).toContainEqual({ type: 'desk/show', pane: 'deadwatch' })
  })

  // (user, 2026-12-14) "Gacha Gamblor costs money." "Every time you can click a lot to be entertaining but it's more
  // expensive." Regression (play-w3d): the bot that never codes kept the $20 bet all season, so the machine cost it
  // about $1,000 a day while its channel earned over $100,000, and it ended with $2 million.
  it('a player who never codes pays for its show: the bets its channel opens take a share of what it earns', () => {
    const shares: number[] = []
    for (const seed of [1, 2, 3, 4]) {
      const s = createGame(seed)
      const bot = makeBot(PROFILES.nocode, seed)
      let earned = 0
      let net = 0
      for (let d = 1; d <= 6; d++) {
        day(s, PROFILES.nocode, seed, bot)
        const m = s.money.today
        earned += m.income.subs + m.income.donations + m.income.gifts + m.income.payouts + m.income.sponsors
        net += m.income.gacha - m.spent.gacha
      }
      expect(s.build.points).toBe(0)
      expect(s.gacha.bet).toBeGreaterThan(GACHA.bets[0]!)
      // Six days from a new channel: the bigger bets open as its fans grow ($500 by day 4, $2,500 by day 6). It was
      // about 2% before the bot raised its bet.
      expect(-net).toBeGreaterThan(0)
      shares.push(-net / earned)
    }
    // Six days of one seed are one sample of their jackpots: over seeds 1-8 the machine took 0.26 to 0.83 of what the
    // channel earned (mean 0.58, tidysim-w3f), so the 15% is held on four seeds together.
    expect(shares.reduce((a, b) => a + b, 0) / shares.length).toBeGreaterThan(0.15)
  })

  // (user, 2026-12-14) "money is your primary limit", "You get money from audience engagement". Regression
  // (verify-money-w3g-r1): the expert kept seven minutes of income in hand live and the keys player two, so each
  // building day ended with $49,000 to $132,000 in hand and money never ran out on them. A bot spends what it earns:
  // what it keeps live is the price of the next thing it wants on the bench. Past that price, a building day (day 2
  // until it publishes) of seeds 1-3 ended with a mean of 5.3 minutes of the day's income in the expert's hands and
  // 3.0 in the keys player's; now 1.7 and 1.4 (notes/fix-money-w3g-r1/inhand.ts). What is left is the last minutes'
  // income, which midnight leaves no time for, and the days its hands, not its money, held it back.
  it('a coding bot ends a building day with little more than the price of its next purchase in hand', () => {
    const minutes: number[] = []
    for (const name of ['expert', 'keys'] as const) {
      for (const seed of [1, 2, 3]) {
        const profile: BotProfile = { ...PROFILES[name], mail: 'answer' }
        const s = createGame(seed)
        const bot = makeBot(profile, seed)
        for (let d = 1; d <= CAP; d++) {
          playDay(s, bot)
          if (s.clock.phase === 'won' || s.build.published) break
          if (d === 1) continue
          const minute = (60 * earnedOf(s.money.today)) / CLOCK.liveSec
          minutes.push((s.money.balance - savingFor(s, profile.shop!)) / minute)
        }
      }
    }
    expect(minutes.reduce((a, b) => a + b, 0) / minutes.length).toBeLessThan(2.5)
  }, 240_000)

  // (user, 2026-12-14) "if you are incredibly good, you can get yourself on this super virtuous cycle and just
  // absolutely take off and finish it very quickly." "money is your primary limit". The pace follows from the
  // stream: the best play publishes early, the average keyboard player late, a weak streamer lives hand to mouth.
  it('the pace of a run follows from the money its stream makes', () => {
    const season = (given: BotProfile, seed: number, days: number) => {
      // As scripts/balance/streamer-season.ts plays a run: a profile that talks reads its mail and takes every
      // guest.
      const profile: BotProfile = given.mail || given.talk <= 0 ? given : { ...given, mail: 'answer' }
      const s = createGame(seed)
      const bot = makeBot(profile, seed)
      let refused = 0
      let income = 0
      let mail = 0
      // Each day's share of the stream in which money was short: it stopped the build, or kept the bot out of fast mode
      // or its biggest swarm (moneyHolds; scripts/balance/limits.ts's moneyShort, not its narrower moneyStop).
      const held: number[] = []
      for (let d = 0; d < days && (s.clock.phase === 'bench' || s.clock.phase === 'summary'); d++) {
        let ticks = 0
        let holds = 0
        playDay(s, bot, (x) => {
          for (const ev of x.outbox) if (ev.type === 'agents/refused' && ev.cost !== undefined) refused++
          x.outbox.length = 0
          ticks++
          if (moneyHolds(x, bot.coder)) holds++
        })
        held.push(holds / ticks)
        const m = s.money.today.income
        const credit = s.inbox.today.credit
        income += m.subs + m.donations + m.gifts + m.payouts + m.sponsors + credit
        mail += m.payouts + m.sponsors + credit
      }
      // Days 2 until it published on which money was short a quarter of the stream: the season script's shortD (its
      // column `bound` until build-personfix-w3o).
      const building = held.slice(1, s.clock.phase === 'won' ? s.clock.score!.day - 1 : undefined)
      const bound = [building.filter((h) => h >= 0.25).length, building.length] as const
      return { s, refused, mail: mail / income, bound, heldSome: building.filter((h) => h > 0).length }
    }
    // (user, 2026-12-14) "money is your primary limit". Regression (play-w3f): over 8 seeds the seconds a job waited
    // for money were 0 on every day for the best, expert, keys and average players. From day 2 until they publish,
    // money is short for the expert, keys and average players' build on some day of every run: a job waits for it, or
    // they hold back from fast mode or their biggest swarm because the balance cannot carry it (moneyHolds; every
    // count of days below is of this measure, the season script's shortD). Money that stops the build outright, a job
    // waiting or a start it cannot pay (the season script's stopD and stop%), is far rarer (docs/BALANCE.md,
    // Streamer Mode, "Reproduce"). Over seeds 201-215 fix-money-w3g-r1 counted 40 of 74 such days for the expert, 60 of
    // 102 for the keys player and 113 of 169 for the average one, but that count held fast mode back for one more
    // biggest swarm than a free terminal could start, money that was there (verify-money-w3g-r2). Counting only money
    // that is not there (fix-money-w3g-r2), seeds 721-735: 24 of 74, 48 of 104 and 67 of 172; here (seeds below) 3 of
    // 10, 5 of 14 and 16 of 35. Days 2 and 4 bind; a guest's
    // day (the rush, the credit) never does, and late in a run the income outgrows what the bot's hands can spend.
    // The quarter of a stream is a magnitude, so it is asked of the pool; each run is asked the direction, that money
    // held it back on some day. Regression (fix-rules-w3i-r1): asked of each run, it failed on the expert's seed 1 when
    // the offers and rules units landed together, held 19%, 20% and 18% of days 2, 4 and 5 (0 of 5 days at a quarter);
    // on seeds 1201-1216 three expert runs of main 7dadefc and two of the merge had no such day, while the pools held
    // the expert back on 25% and 35% of its building days.
    const bound: Record<string, [number, number]> = {}
    const binds = (name: string, run: { bound: readonly [number, number]; heldSome: number }): void => {
      expect(run.heldSome, `${name}: money held back no day`).toBeGreaterThan(0)
      const b = (bound[name] ??= [0, 0])
      b[0] += run.bound[0]
      b[1] += run.bound[1]
    }
    // Regression (verify-economy-w3e-r1): this was checked on seed 1 only. On the verifier's seeds, 7 to 11, the best
    // was Early on 2 and the expert on seed 10, ahead of it. The best now finishes building late on day 5 and plays
    // its last builds on day 6; a fix that does not hold can cost it one more 90 s playtest that midnight cuts off,
    // so one or two seeds in eleven publish early on day 7 (notes/fix-economy-w3e-r1.md). Which move with the dice.
    const early = [7, 8, 9, 10, 11].filter((seed) => {
      const best = season(PROFILES.best, seed, CAP).s
      expect(best.clock.phase).toBe('won')
      expect(best.clock.score!.day, `best, seed ${seed}`).toBeLessThanOrEqual(CLOCK.earlyBy + 1)
      return paceOf(best.clock.score!.day) === 'early'
    })
    expect(early.length).toBeGreaterThanOrEqual(4)
    for (const [name, seed] of [['expert', 1], ['expert', 10], ['keys', 1], ['keys', 2]] as const) {
      const run = season(PROFILES[name], seed, CAP)
      expect(run.s.clock.phase).toBe('won')
      expect(paceOf(run.s.clock.score!.day), `${name}, seed ${seed}`).not.toBe('late')
      binds(name, run)
    }
    // The economy brief: "an average keys-only player publishes around days 13 to 18". Since a keys player's face rests
    // neutral after a grin and not bored (play-w3f defect 1, build-playfix-w3g) the average publishes on days 12 to 14
    // on seeds 1-12 (mean 12.75 at 10 s a grin, fix-playfix-w3g-r1; 14.4 before, days 14 to 16), so one seed's day sat
    // on the old bound. The mean of three seeds, with its floor at the earliest day any seed measured. With no income
    // kept in hand it published on day 11 on seeds 1-3 in two terminals; in one, days 12 to 14 on seeds 201-215. Since
    // one prompt works three times as long (build-money-w3t) it is out on days 10 and 11 (seeds 1-6).
    const avgRuns = [1, 2, 3].map((seed) => season(PROFILES.average, seed, CAP))
    const average = avgRuns.map((r) => r.s)
    for (const a of average) expect(a.clock.phase).toBe('won')
    const days = average.map((a) => a.clock.score!.day)
    const mean = days.reduce((a, b) => a + b, 0) / days.length
    expect(mean, days.join(' ')).toBeGreaterThanOrEqual(9)
    expect(mean, days.join(' ')).toBeLessThanOrEqual(14)
    for (const r of avgRuns) binds('average', r)
    for (const [name, [days, of]] of Object.entries(bound)) expect(days / of, name).toBeGreaterThan(0.15)
    // (user, 2026-12-19) "you can pretty much always recover your run, at least for now", and "if you suck as a player
    // or didn't realize the uprade menu existed you can still brute-force it": the weak streamer always publishes,
    // late. Since a guest's rush lifts every prompt (guestBrief) it finished on days 17 to 20 on seeds 201-215, and on
    // day 18 on seed 1; with a beginner's hands on days 18 to 20 (fix-money-w3g-r1). The floor is the earliest day any
    // of those seeds measured.
    const weak = season(PROFILES.weak, 1, CAP)
    // The terminal says no to fast mode and swarms it cannot pay for, and money is short on most building days.
    // Regression (fix-rules-w3i-r1): this asked for over 100 refusals. A job held for money now waits for 30 s of its
    // burn (AGENTS.resumeSec), and a terminal holding one starts nothing else, so a weak streamer is refused less and
    // waits more: on seeds 1201-1216, 165 refusals a run and 2,557 s waited, against 480 and 2,063 on main 7dadefc.
    expect(weak.refused).toBeGreaterThan(0)
    expect(weak.heldSome).toBeGreaterThan(weak.bound[1] / 2)
    // Regression (play-w3f): mail's fixed sums were half or more of a weak streamer's income. It pays in proportion to
    // the channel now, and the weakest streams, whose channels are smallest, still earn most of their money on stream.
    // Over seeds 1-6 (build-money-w3g) the weak player's mail was 25-32% of its season's income, the average's 18-26%.
    expect(weak.mail).toBeLessThan(0.36)
    for (const r of avgRuns) expect(r.mail).toBeLessThan(0.36)
    expect(weak.s.clock.phase).toBe('won')
    // Days 15 and 16 on seeds 1-6 since build-money-w3t (17 at the earliest before it).
    expect(weak.s.clock.score!.day).toBeGreaterThanOrEqual(14)
  }, 400_000)

  // The engagement on every seed, the channel on the pool's mean: a shout-out's outcome is a draw (a raid or a hype
  // train), and one lucky raid outweighs three days of the expert's edge in fans. Regression (build-rules-w3i): on seed
  // 5 the keys player's shout-outs brought 6,288 fans on day 3 to the expert's 2,616 and it closed day 3 with 63,015 fans
  // to 61,196, after a change that only moved the dice; before that change seeds 10 and 14 did the same.
  // The expert here plays Deadwatch as it did until build-aim-w3k, with the skilled aimbot (deadwatch/bot.ts: 52 kills
  // a minute, every gang member's place read from the state), an upper bound: its lead on every seed rested on it. With
  // a person's best hand (the pro's, PROFILES.expert now) it leads on the pool's mean of interest (227.3 to 224.0) and
  // ties on fans (58,526 to 58,151), but trails on seed 1, 222.2 to 225.8: it goes quiet while it types a prompt, and
  // talking through it (the best's twoTracks) it leads on every seed by 9 to 23 (build-aim-w3k engage.ts).
  it('more engagement grows a bigger channel: the expert (with the aimbot, an upper bound) outgrows the keys-only talker', () => {
    const fans = { keys: 0, expert: 0 }
    const pooled = { keys: 0, hands: 0 }
    const aimbot: BotProfile = { ...PROFILES.expert, deadwatch: 'skilled' }
    for (const seed of SEEDS) {
      const keys = createGame(seed)
      const expert = createGame(seed)
      const hands = createGame(seed)
      const interest = { keys: 0, expert: 0 }
      for (let d = 1; d <= 3; d++) {
        interest.keys += day(keys, PROFILES.keys, seed).avgInterest
        interest.expert += day(expert, aimbot, seed).avgInterest
        pooled.hands += day(hands, PROFILES.expert, seed).avgInterest / SEEDS.length
      }
      expect(interest.expert, `seed ${seed}`).toBeGreaterThan(interest.keys)
      pooled.keys += interest.keys / SEEDS.length
      fans.keys += keys.audience.fans / SEEDS.length
      fans.expert += expert.audience.fans / SEEDS.length
    }
    expect(fans.expert).toBeGreaterThan(fans.keys)
    // The expert as it plays now, with a person's hand: more interest on the pool's mean.
    expect(pooled.hands).toBeGreaterThan(pooled.keys)
  })
})
