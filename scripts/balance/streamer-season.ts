// Streamer Mode's runs, played by the bot: every profile over N seeds until it publishes or the days run out, and what
// money did to the pace. The lever for the economy (notes/build-economy-w3e.md): money should limit the player, and
// the day a run publishes should follow from how well it streams. One summary row a run, then a row a day for each
// profile's runs.
//   npx tsx scripts/balance/streamer-season.ts [seeds] [profiles] [days] [detail]
//   npx tsx scripts/balance/streamer-season.ts 3 best,expert,keys,weak,brute,nocode,silent,absent 60 all
// seeds: a count (1..N) or a list (1,4,9). days: the most days a run is played, a cap on the script and not a season:
// nothing ends a run but publishing (user, 2026-12-19: "let's not have a time limit or fail state"); 60 when left out.
// A run the cap stops is 'playing'. detail: 'all' prints every run's days, 'first' the first seed's, 'none'.
// A JSON of every run goes to $SEASON_JSON when it is set. Per run: bound (days money held the build back of the days
// from day 2 to publishing, counting only money that is not there: agents/bot.ts moneyHolds), waitd (of those, days
// some job waited for money or a start was refused), waits (seconds waited for money over them), refd (starts
// refused), left (money at the end in days of the run's mean daily income), lb (the same at the end of its last
// building day), atB (the same the tick the build reached 10,000 points) and tail (live seconds from that tick to
// publishing: the last playtests, which money does not speed). ol live and ol $: the share of the run's live seconds
// with Overlock on stream, and the share of the run's income earned in those seconds (build-aim-w3k: what rested on
// the bots' Overlock aim).
// After them, what limits the build (build-person-w3m, scripts/balance/limits.ts), for every profile: by day and over
// the run, the shares of the live seconds in which the hands held a ready ticket back (a free terminal, the money
// there, the hands elsewhere), money did (a job waited for it, or a start could not be paid: only money that is not
// there), the agents did (every terminal busy), and a playtest ran; mean interest; and per run the day it published,
// income and token cost a day, money in hand each night in days of the run's mean income, and money left at the end.
// Its JSON goes to $SEASON_LIMITS_JSON when it is set ($SEASON_JSON is unchanged by it).
import { writeFileSync } from 'node:fs'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame } from '../../src/streamer/sim/core'
import { FIXTURES, fixtureState } from '../../src/streamer/sim/fixtures'
import type { FixtureName } from '../../src/streamer/sim/fixtures'
import type { GameState } from '../../src/streamer/sim/types'
import { dayAverages } from '../../src/streamer/sim/systems/audience'
import { clockLabel, paceOf } from '../../src/streamer/sim/systems/clock'
import { heldAgents } from '../../src/streamer/sim/systems/agents'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import { TOTAL_POINTS } from '../../src/streamer/sim/systems/build'
import { moneyHolds } from '../../src/streamer/sim/systems/agents/bot'
import { autoPlaying } from '../../src/streamer/sim/systems/gacha'
import { workerCap } from '../../src/streamer/sim/systems/upgrades'
import { limitShares, noLimits, tickLimits } from './limits'
import type { Limits } from './limits'

const seedArg = process.argv[2] ?? '3'
const seeds = seedArg.includes(',') ? seedArg.split(',').map(Number) : Array.from({ length: Number(seedArg) }, (_, i) => i + 1)
const names = (process.argv[3] ?? Object.keys(PROFILES).join(',')).split(',')
const capDays = Number(process.argv[4] ?? 60)
const detail = process.argv[5] ?? 'first'

const ALL = PROFILES as Record<string, BotProfile>
/**
 * $SEASON_FROM: a fixture each run starts from in place of a new game (sim/fixtures.ts), for example `floored`, the
 * channel dead streams took to the floor with $0 on its next bench: a run driven broke by the game's own rules.
 */
const FROM = process.env.SEASON_FROM as FixtureName | undefined
if (FROM && !FIXTURES.includes(FROM)) throw new Error(`no fixture ${FROM}: ${FIXTURES.join(', ')}`)
/** A day on which money held the build back this much of the stream counts as one money bound. */
const BOUND_SHARE = 0.25

interface Day {
  day: number
  ended: string
  sec: number
  points: number // build points at the day's end
  made: number // build points today
  tier: number
  interest: number
  viewers: number
  fans: number
  money: number
  earned: number // income today, Gacha Gamblor's payouts left out
  mail: number // what mail paid today: payouts and sponsors, and the token credit claimed from it
  mailCredit: number // that credit
  split: string // subs / donations / gifts / mail, in $k
  tokens: number // tokens today, gifted credit included
  credit: number // gifted credit used today
  gachaNet: number // payouts less bets
  upgrades: number
  agents: number // workers running, averaged over the stream
  cap: number
  moneyWait: number // seconds some job waited for money
  held: number // the share of the stream in which money held the build back (agents/bot.ts moneyHolds)
  bought: string[]
  guests: string[]
  silenceFans: number
  prompts: number
  bet: number // the Gacha Gamblor bet at the day's end
  refused: number // job starts the balance turned down
  callouts: number // T call-outs: a keys player's lines while a playtest or Overlock has the keys
  autoSpins: number // seconds Claude Auto-Spin was dropping the balls
  stage3: string // playtests / bugs filed / fixed / features stamped (of 15), today
  live: number // live seconds
  olSec: number // of those, the seconds with Overlock on stream
  olEarned: number // income earned in those seconds
  use: string // shares of the stream: fast mode on / a playtest on / some job waiting for agents / typing a prompt
}

interface Run {
  profile: string
  seed: number
  result: string // 'won', or 'playing' when the cap stopped it
  pace: string // early | onTime | late, or 'playing'
  day: number
  at: string // clock time of publishing
  money: number
  fans: number
  peakViewers: number
  tokens: number
  earned: number
  mail: number // mail's share of the run's income, its token credit counted in both
  bought: { day: number; what: string }[]
  guests: number[]
  // Days from day 2 until it published (or the cap) on which money held the build back for at least
  // BOUND_SHARE of the stream, of all those days: the owner's (user, 2026-12-14) "money is your primary limit". Only
  // money that is not there counts (agents/bot.ts moneyHolds).
  bound: [number, number]
  // Over those building days: the seconds some job waited for money, the starts the balance turned down, and the days
  // on which either happened (verify-money-w3g-r1's measures (a)).
  waited: number
  refused: number
  waitDays: number
  // Money in hand at the end, in days of the run's mean daily income (measure (b)); at the end of its last building
  // day, the same.
  left: number
  leftBuilt: number
  // Money in hand the tick the build reached its last point, in the same days: what follows is stage 3, the last
  // playtests, which money does not speed.
  atBuilt: number
  // Live seconds from the last point to publishing (or the cap).
  tail: number
  // The share of the live seconds to publishing (or the cap) with Overlock on stream, and of the income earned in them.
  olLive: number
  olIncome: number
  ended: Record<string, number>
  days: Day[]
}

/** What limited the build in a run, by day (scripts/balance/limits.ts), kept apart from Run so SEASON_JSON stays as it was. */
interface LimitRun {
  profile: string
  seed: number
  published: number | null // the day, or null when the cap stopped it
  income: number // a day, mean (Gacha Gamblor's payouts left out)
  tokens: number // a day, mean, gifted credit included
  left: number // money at the end
  days: { day: number; limits: Limits; interest: number; money: number; nights: number }[] // nights: money / mean income
}
const limitRuns: LimitRun[] = []

/** Everything bought so far: upgrades, cards, the strap, harnesses. */
function owned(s: GameState): string[] {
  const a = s.agents
  return [...s.mods.owned, ...a.cards.filter((c) => c !== 'builder'), ...(a.strap !== 'lanyard' ? [a.strap] : []), ...(a.harnesses.length > 1 ? [`harness${a.harnesses.length}`] : [])]
}

function play(name: string, seed: number): Run {
  const given = ALL[name]
  if (!given) throw new Error(`no profile ${name}: ${Object.keys(ALL).join(', ')}`)
  // A run has mail to answer: a profile that talks and was given no policy reads it and takes every guest.
  const profile: BotProfile = given.mail || given.talk <= 0 ? given : { ...given, mail: 'answer' }
  const s = FROM ? fixtureState(FROM, seed) : createGame(seed)
  const bot = makeBot(profile, seed)
  const run: Run = { profile: name, seed, result: 'playing', pace: '', day: 0, at: '', money: 0, fans: 0, peakViewers: 0, tokens: 0, earned: 0, mail: 0, bought: [], guests: [], bound: [0, 0], waited: 0, refused: 0, waitDays: 0, left: 0, leftBuilt: 0, atBuilt: -1, tail: 0, olLive: 0, olIncome: 0, ended: {}, days: [] }
  let had = owned(s)
  const next = (): number => (s.clock.phase === 'bench' ? s.clock.day : s.clock.day + 1)
  let builtAt = -1
  const lim: LimitRun = { profile: name, seed, published: null, income: 0, tokens: 0, left: 0, days: [] }
  while ((s.clock.phase === 'bench' || s.clock.phase === 'summary') && next() <= capDays) {
    const limits = noLimits()
    let agentSec = 0
    let moneyWait = 0
    let held = 0
    let liveSec = 0
    let boughtToday: string[] | null = null
    let refused = 0
    let callouts = 0
    let autoSpins = 0
    const use = { fast: 0, play: 0, cap: 0 }
    let olSec = 0
    let olEarned = 0
    let lastEarned: number | null = null
    const log = playDay(s, bot, (x) => {
      if (x.agents.fast) use.fast += 0.1
      if (x.build.playtest) use.play += 0.1
      if (x.agents.terminals.some((t) => t.job?.wait === 'agents')) use.cap += 0.1
      for (const ev of x.outbox) {
        if (ev.type === 'agents/refused' && ev.cost !== undefined) refused++
        if (ev.type === 'stream/calledOut') callouts++
      }
      if (autoPlaying(x)) autoSpins += 0.1
      x.outbox.length = 0
      if (boughtToday === null) {
        // The bench is done once the stream runs: what it bought there shows now.
        const now = owned(x)
        boughtToday = now.filter((o) => !had.includes(o))
        had = now
      }
      liveSec += 0.1
      const nowEarned = earnedOf(x.money.today)
      if (x.audience.share.overlock > 0) {
        olSec += 0.1
        if (lastEarned !== null && nowEarned >= lastEarned) olEarned += nowEarned - lastEarned
      }
      lastEarned = nowEarned
      if (builtAt < 0 && x.build.points >= TOTAL_POINTS) builtAt = x.money.balance
      else if (builtAt >= 0) run.tail += 0.1
      agentSec += heldAgents(x) * 0.1
      if (x.agents.terminals.some((t) => t.job?.wait === 'money')) moneyWait += 0.1
      if (profile.code && moneyHolds(x, bot.coder)) held += 0.1
      tickLimits(limits, x, bot.coder, 0.1)
    })
    const m = s.money.today
    const a = s.audience.today
    const income = m.income
    const earned = earnedOf(s.money.today)
    const day: Day = {
      day: log.day,
      ended: log.endedBy ?? '?',
      sec: log.sec,
      points: s.build.points,
      made: s.build.today.points,
      tier: s.build.tier,
      interest: log.avgInterest,
      viewers: log.avgViewers,
      fans: s.audience.fans,
      money: s.money.balance,
      earned,
      mail: income.payouts + income.sponsors + s.inbox.today.credit,
      mailCredit: s.inbox.today.credit,
      split: [income.subs, income.donations, income.gifts, income.payouts + income.sponsors].map((x) => (x / 1000).toFixed(1)).join('/'),
      tokens: m.spent.tokens + m.creditUsed,
      credit: m.creditUsed,
      gachaNet: income.gacha - m.spent.gacha,
      upgrades: m.spent.upgrades,
      agents: liveSec > 0 ? agentSec / liveSec : 0,
      cap: workerCap(s),
      moneyWait,
      held: liveSec > 0 ? held / liveSec : 0,
      bought: boughtToday ?? [],
      guests: [...s.guests.today.guests],
      silenceFans: a.silenceFans,
      prompts: s.agents.today.prompts,
      bet: s.gacha.bet,
      refused,
      callouts,
      autoSpins,
      use: [use.fast, use.play, use.cap, s.agents.today.typingSec].map((v) => Math.round((100 * v) / Math.max(1, liveSec))).join('/'),
      live: liveSec,
      olSec,
      olEarned,
      stage3: [s.build.today.playtests, s.build.today.filed, s.build.today.fixed, Object.values(s.build.features).filter((f) => f.stamped).length].join('/'),
    }
    run.days.push(day)
    lim.days.push({ day: day.day, limits, interest: day.interest, money: day.money, nights: 0 })
    for (const b of day.bought) run.bought.push({ day: day.day, what: b })
    if (day.guests.length > 0) run.guests.push(day.day)
    run.ended[day.ended] = (run.ended[day.ended] ?? 0) + 1
    run.peakViewers = Math.max(run.peakViewers, a.peakViewers)
    run.earned += earned
  }
  const c = s.clock
  run.result = c.phase === 'won' ? 'won' : 'playing'
  run.pace = c.phase === 'won' ? paceOf(c.score!.day) : run.result
  run.day = c.score?.day ?? c.day
  run.at = c.score ? clockLabel(c.score.sec) : ''
  run.money = s.money.balance
  run.fans = s.audience.fans
  run.tokens = s.money.tokens
  const sum = (f: (d: Day) => number): number => run.days.reduce((a, d) => a + f(d), 0)
  run.mail = sum((d) => d.mail) / Math.max(1, sum((d) => d.earned + d.mailCredit))
  const building = run.days.filter((d) => d.day >= 2 && (c.phase !== 'won' || d.day < run.day))
  run.bound = [building.filter((d) => d.held >= BOUND_SHARE).length, building.length]
  run.waited = Math.round(building.reduce((a, d) => a + d.moneyWait, 0))
  run.refused = building.reduce((a, d) => a + d.refused, 0)
  run.waitDays = building.filter((d) => d.moneyWait > 0 || d.refused > 0).length
  const perDay = run.earned / Math.max(1, run.days.length)
  run.left = run.money / Math.max(1, perDay)
  run.leftBuilt = (building.at(-1)?.money ?? 0) / Math.max(1, perDay)
  run.atBuilt = builtAt < 0 ? -1 : builtAt / Math.max(1, perDay)
  run.olLive = sum((d) => d.olSec) / Math.max(1, sum((d) => d.live))
  run.olIncome = sum((d) => d.olEarned) / Math.max(1, run.earned)
  lim.published = c.phase === 'won' ? run.day : null
  lim.income = perDay
  lim.tokens = sum((d) => d.tokens) / Math.max(1, run.days.length)
  lim.left = run.money
  for (const d of lim.days) d.nights = d.money / Math.max(1, perDay)
  limitRuns.push(lim)
  return run
}

const k = (n: number): string => (Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e4 ? `${Math.round(n / 1e3)}k` : Math.abs(n) >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : `${Math.round(n)}`)
const pad = (x: string | number, n: number): string => String(x).padStart(n)
const padR = (x: string | number, n: number): string => String(x).padEnd(n)

function summaryRow(r: Run): string {
  const res = r.result === 'won' ? `won d${r.day} ${r.at}` : `${r.result} d${r.day}`
  const ended = Object.entries(r.ended).map(([w, n]) => `${w} ${n}`).join(', ')
  const bought = r.bought.map((b) => `${b.what}@${b.day}`).join(' ')
  return [padR(r.profile, 7), pad(r.seed, 3), padR(res, 18), padR(r.pace, 8), pad(`${r.bound[0]}/${r.bound[1]}`, 5), pad(`${r.waitDays}/${r.bound[1]}`, 5), pad(r.waited, 5), pad(r.refused, 4), pad(`$${k(r.money)}`, 8), pad(r.left.toFixed(1), 4), pad(r.leftBuilt.toFixed(1), 4), pad(r.atBuilt.toFixed(1), 4), pad(Math.round(r.tail), 4), pad(k(r.fans), 6), pad(k(r.peakViewers), 6), pad(`$${k(r.tokens)}`, 8), pad(`$${k(r.earned)}`, 8), pad(`${Math.round(100 * r.mail)}%`, 4), pad(`${Math.round(100 * r.olLive)}%`, 7), pad(`${Math.round(100 * r.olIncome)}%`, 4), padR(r.guests.join(',') || '-', 12), padR(ended, 18), bought || '-'].join(' | ')
}

function dayRow(d: Day): string {
  const g = d.guests.length > 0 ? d.guests.join(',') : ''
  return [pad(d.day, 3), padR(d.ended, 5), pad(Math.round(d.points), 6), pad(`+${Math.round(d.made)}`, 6), pad(d.tier, 2), pad(Math.round(d.interest), 4), pad(k(d.viewers), 6), pad(k(d.fans), 6), pad(`$${k(d.earned)}`, 7), pad(`$${k(d.tokens)}`, 7), pad(`$${k(d.gachaNet)}`, 7), pad(`$${k(d.upgrades)}`, 6), pad(`$${k(d.money)}`, 7), pad(`${d.agents.toFixed(1)}/${d.cap}`, 7), pad(Math.round(d.moneyWait), 4), pad(`${Math.round(100 * d.held)}%`, 4), pad(d.refused, 3), pad(d.callouts, 3), pad(Math.round(d.autoSpins), 4), pad(d.prompts, 3), pad(d.bet, 5), pad(k(-d.silenceFans), 6), padR(d.stage3, 10), padR(d.use, 12), padR(d.split, 19), padR(g, 10), d.bought.join(' ')].join(' ')
}

const runs: Run[] = []
for (const name of names) for (const seed of seeds) {
  const t0 = Date.now()
  const r = play(name, seed)
  runs.push(r)
  process.stderr.write(`${name} ${seed}: ${r.result} d${r.day} (${((Date.now() - t0) / 1000).toFixed(1)} s)\n`)
}

console.log(['profile', 'seed', 'result            ', 'pace    ', 'bound', 'waitd', 'waits', 'refd', 'money   ', 'left', 'lb  ', 'atB ', 'tail', 'fans  ', 'peakV ', 'tokens  ', 'earned  ', 'mail', 'ol live', 'ol $', 'guest days  ', 'streams ended     ', 'bought@day'].join(' | '))
for (const r of runs) console.log(summaryRow(r))
if (detail !== 'none') {
  const header = '  d end   points  today ti  int  views   fans  earned  tokens   gacha   upgr   money  agents wait held ref  co auto  pr   bet silent pt/fd/fx/st fst/pt/cap/ty sub/don/gift/mail$k  guests     bought'
  for (const r of runs) {
    if (detail === 'first' && r.seed !== seeds[0]) continue
    console.log(`\n${r.profile} seed ${r.seed}\n${header}`)
    for (const d of r.days) console.log(dayRow(d))
  }
}
if (process.env.SEASON_JSON) writeFileSync(process.env.SEASON_JSON, JSON.stringify(runs, null, 1))

// What limits the build: the shares of the live seconds (hands / money / agents / playtest), the run's and each day's.
console.log('\nwhat limits the build: % of live seconds, hands/money/agents/playtest; int = mean interest; nights = money in hand each night in days of the run\'s mean income')
console.log(['profile  ', 'seed', 'published', 'income/d', 'tokens/d', 'left    ', 'run h/m/a/p', ' int', 'by day: h/m/a/p int nights'].join(' | '))
for (const r of limitRuns) {
  const tot = noLimits()
  for (const d of r.days) for (const key of Object.keys(tot) as (keyof Limits)[]) tot[key] += d.limits[key]
  const byDay = r.days.map((d) => `d${d.day} ${limitShares(d.limits).replaceAll(' ', '')} ${Math.round(d.interest)} ${d.nights.toFixed(1)}`).join(', ')
  console.log([padR(r.profile, 9), pad(r.seed, 4), padR(r.published === null ? 'no' : `d${r.published}`, 9), pad(`$${k(r.income)}`, 8), pad(`$${k(r.tokens)}`, 8), pad(`$${k(r.left)}`, 8), pad(limitShares(tot), 11), pad(Math.round(tot.interestSec / Math.max(1, tot.live)), 4), byDay].join(' | '))
}
if (process.env.SEASON_LIMITS_JSON) writeFileSync(process.env.SEASON_LIMITS_JSON, JSON.stringify(limitRuns, null, 1))
