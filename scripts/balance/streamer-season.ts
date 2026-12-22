// Streamer Mode's runs, played by the bot: every profile over N seeds until it publishes or the days run out, and what
// money did to the pace. The lever for the economy (notes/build-economy-w3e.md): money should limit the player, and
// the day a run publishes should follow from how well it streams. One summary row a run, then a row a day for each
// profile's runs.
//   npx tsx scripts/balance/streamer-season.ts [seeds] [profiles] [days] [detail]
//   npx tsx scripts/balance/streamer-season.ts 3 best,expert,keys,weak,brute,nocode,silent,absent 60 all
// seeds: a count (1..N) or a list (1,4,9). days: the most days a run is played, a cap on the script and not a season:
// nothing ends a run but publishing (user, 2026-12-19: "let's not have a time limit or fail state"); 60 when left out.
// A run the cap stops is 'playing'. detail: 'all' prints every run's days, 'first' the first seed's, 'none'.
// A JSON of every run goes to $SEASON_JSON when it is set. Money is counted two ways (scripts/balance/limits.ts says
// how, build-personfix-w3o says why): money STOPPED the build while a job waited for money or a free terminal's ticket
// could not pay to start; money was SHORT while it stopped it or the bot ran smaller than it wanted for want of money
// (kept out of fast mode, or a smaller harness than its biggest swarm: agents/bot.ts moneyHolds). Per run, over the
// days from day 2 to publishing (the building days): shortD (days money was short for a quarter of the stream or more,
// of the building days: the column called `bound` until build-personfix-w3o), stopD (the same for money stopped),
// short% and stop% (the shares of those days' live seconds), waitd (days some job waited for money or a start was
// refused), waits (seconds waited for money over them), refd (starts refused), left (money at the end in days of the run's mean daily income), lb (the same at the end of its last
// building day), atB (the same the tick the build reached 10,000 points) and tail (live seconds from that tick to
// publishing: the last playtests, which money does not speed). ol live and ol $: the share of the run's live seconds
// with Deadwatch on stream, and the share of the run's income earned in those seconds (build-aim-w3k: what rested on
// the bots' Deadwatch aim).
// After them, what limits the build (build-person-w3m, scripts/balance/limits.ts), for every profile: by day and over
// the run, the shares of all the live seconds (day 1 and the day it published included) in which the hands held a
// ready ticket back (a free terminal, the money there, the hands elsewhere), money stopped the build (as above), the
// agents did (every terminal busy), and a playtest ran; the share money was short; mean interest; and per run the day it published,
// income and token cost a day, money in hand each night in days of the run's mean income, and money left at the end.
// Its JSON goes to $SEASON_LIMITS_JSON when it is set ($SEASON_JSON is unchanged by it).
// Two of $SEASON_JSON's keys were renamed in build-personfix-w3o (commit aa0a0c68), and a reader of the old names gets
// undefined: a run's `bound` is `shortDays`, and a day's `held` is `short`.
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
import { benchAdviser } from '../../src/streamer/ui/bench/adviser'
import { limitShares, moneyShort, noLimits, tickLimits } from './limits'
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
/** A building day on which money was short (or stopped the build) this much of the stream counts in shortD (stopD). */
const DAY_SHARE = 0.25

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
  short: number // the share of the stream money was short: it stopped the build or the bot ran smaller (moneyHolds)
  stopped: number // the share of the stream money stopped the build: a job waited, or a start could not be paid
  bought: string[]
  guests: string[]
  silenceFans: number
  prompts: number
  bet: number // the Gacha Gamblor bet at the day's end
  refused: number // job starts the balance turned down
  callouts: number // T call-outs: a keys player's lines while a playtest or Deadwatch has the keys
  autoSpins: number // seconds Claude Auto-Spin was dropping the balls
  stage3: string // playtests / bugs filed / fixed / features stamped (of 15), today
  live: number // live seconds
  olSec: number // of those, the seconds with Deadwatch on stream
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
  // Days from day 2 until it published (or the cap) on which money was short for at least DAY_SHARE of the stream, of
  // all those days: the owner's (user, 2026-12-14) "money is your primary limit". Only money that is not there counts
  // (agents/bot.ts moneyHolds). `bound` until build-personfix-w3o.
  shortDays: [number, number]
  // The same days on which money stopped the build for at least DAY_SHARE of the stream.
  stopDays: [number, number]
  // Over those building days, the live seconds and of them the seconds money was short, and stopped the build.
  building: { live: number; short: number; stopped: number }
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
  // The share of the live seconds to publishing (or the cap) with Deadwatch on stream, and of the income earned in
  // them.
  olLive: number
  olIncome: number
  ended: Record<string, number>
  days: Day[]
}

/** What limited the build in a run, by day (scripts/balance/limits.ts), kept apart from Run: its JSON is $SEASON_LIMITS_JSON. */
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
  const bot = makeBot(profile, seed, benchAdviser)
  const run: Run = { profile: name, seed, result: 'playing', pace: '', day: 0, at: '', money: 0, fans: 0, peakViewers: 0, tokens: 0, earned: 0, mail: 0, bought: [], guests: [], shortDays: [0, 0], stopDays: [0, 0], building: { live: 0, short: 0, stopped: 0 }, waited: 0, refused: 0, waitDays: 0, left: 0, leftBuilt: 0, atBuilt: -1, tail: 0, olLive: 0, olIncome: 0, ended: {}, days: [] }
  let had = owned(s)
  const next = (): number => (s.clock.phase === 'bench' ? s.clock.day : s.clock.day + 1)
  let builtAt = -1
  const lim: LimitRun = { profile: name, seed, published: null, income: 0, tokens: 0, left: 0, days: [] }
  while ((s.clock.phase === 'bench' || s.clock.phase === 'summary') && next() <= capDays) {
    const limits = noLimits()
    let agentSec = 0
    let moneyWait = 0
    let held = 0 // seconds money was short (moneyHolds)
    let mismatch = 0 // ticks on which limits.ts's short and moneyHolds disagree (none: they count the same seconds)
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
      if (x.audience.share.deadwatch > 0) {
        olSec += 0.1
        if (lastEarned !== null && nowEarned >= lastEarned) olEarned += nowEarned - lastEarned
      }
      lastEarned = nowEarned
      if (builtAt < 0 && x.build.points >= TOTAL_POINTS) builtAt = x.money.balance
      else if (builtAt >= 0) run.tail += 0.1
      agentSec += heldAgents(x) * 0.1
      if (x.agents.terminals.some((t) => t.job?.wait === 'money')) moneyWait += 0.1
      const holds = !!profile.code && moneyHolds(x, bot.coder)
      if (holds) held += 0.1
      const before = moneyShort(limits)
      tickLimits(limits, x, bot.coder, 0.1)
      if (profile.code && holds !== moneyShort(limits) > before) mismatch++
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
      short: liveSec > 0 ? held / liveSec : 0,
      stopped: liveSec > 0 ? limits.moneyStop / liveSec : 0,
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
    if (mismatch > 0) process.stderr.write(`${name} ${seed} day ${day.day}: moneyHolds and limits.ts disagree on ${mismatch} ticks\n`)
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
  run.shortDays = [building.filter((d) => d.short >= DAY_SHARE).length, building.length]
  run.stopDays = [building.filter((d) => d.stopped >= DAY_SHARE).length, building.length]
  run.building = {
    live: building.reduce((a, d) => a + d.live, 0),
    short: building.reduce((a, d) => a + d.short * d.live, 0),
    stopped: building.reduce((a, d) => a + d.stopped * d.live, 0),
  }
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
const pct = (part: number, whole: number): string => `${Math.round((100 * part) / Math.max(1, whole))}%`

function summaryRow(r: Run): string {
  const res = r.result === 'won' ? `won d${r.day} ${r.at}` : `${r.result} d${r.day}`
  const ended = Object.entries(r.ended).map(([w, n]) => `${w} ${n}`).join(', ')
  const bought = r.bought.map((b) => `${b.what}@${b.day}`).join(' ')
  return [padR(r.profile, 7), pad(r.seed, 3), padR(res, 18), padR(r.pace, 8), pad(`${r.shortDays[0]}/${r.shortDays[1]}`, 6), pad(`${r.stopDays[0]}/${r.stopDays[1]}`, 5), pad(pct(r.building.short, r.building.live), 6), pad(pct(r.building.stopped, r.building.live), 5), pad(`${r.waitDays}/${r.shortDays[1]}`, 5), pad(r.waited, 5), pad(r.refused, 4), pad(`$${k(r.money)}`, 8), pad(r.left.toFixed(1), 4), pad(r.leftBuilt.toFixed(1), 4), pad(r.atBuilt.toFixed(1), 4), pad(Math.round(r.tail), 4), pad(k(r.fans), 6), pad(k(r.peakViewers), 6), pad(`$${k(r.tokens)}`, 8), pad(`$${k(r.earned)}`, 8), pad(`${Math.round(100 * r.mail)}%`, 4), pad(`${Math.round(100 * r.olLive)}%`, 7), pad(`${Math.round(100 * r.olIncome)}%`, 4), padR(r.guests.join(',') || '-', 12), padR(ended, 18), bought || '-'].join(' | ')
}

function dayRow(d: Day): string {
  const g = d.guests.length > 0 ? d.guests.join(',') : ''
  return [pad(d.day, 3), padR(d.ended, 5), pad(Math.round(d.points), 6), pad(`+${Math.round(d.made)}`, 6), pad(d.tier, 2), pad(Math.round(d.interest), 4), pad(k(d.viewers), 6), pad(k(d.fans), 6), pad(`$${k(d.earned)}`, 7), pad(`$${k(d.tokens)}`, 7), pad(`$${k(d.gachaNet)}`, 7), pad(`$${k(d.upgrades)}`, 6), pad(`$${k(d.money)}`, 7), pad(`${d.agents.toFixed(1)}/${d.cap}`, 7), pad(Math.round(d.moneyWait), 4), pad(`${Math.round(100 * d.short)}%`, 5), pad(`${Math.round(100 * d.stopped)}%`, 4), pad(d.refused, 3), pad(d.callouts, 3), pad(Math.round(d.autoSpins), 4), pad(d.prompts, 3), pad(d.bet, 5), pad(k(-d.silenceFans), 6), padR(d.stage3, 10), padR(d.use, 12), padR(d.split, 19), padR(g, 10), d.bought.join(' ')].join(' ')
}

const runs: Run[] = []
for (const name of names) for (const seed of seeds) {
  const t0 = Date.now()
  const r = play(name, seed)
  runs.push(r)
  process.stderr.write(`${name} ${seed}: ${r.result} d${r.day} (${((Date.now() - t0) / 1000).toFixed(1)} s)\n`)
}

console.log('money, over the building days (day 2 to publishing): stop = money stopped the build (a job waited for money, or a free terminal\'s ticket could not pay to start); short = stopped, or the bot ran smaller than it wanted for want of money (kept out of fast mode, or a smaller harness than its biggest swarm: moneyHolds). shortD and stopD: days with that a quarter of the stream or more (shortD was `bound`); short% and stop%: shares of those days\' live seconds')
console.log(['profile', 'seed', 'result            ', 'pace    ', 'shortD', 'stopD', 'short%', 'stop%', 'waitd', 'waits', 'refd', 'money   ', 'left', 'lb  ', 'atB ', 'tail', 'fans  ', 'peakV ', 'tokens  ', 'earned  ', 'mail', 'ol live', 'ol $', 'guest days  ', 'streams ended     ', 'bought@day'].join(' | '))
for (const r of runs) console.log(summaryRow(r))
if (detail !== 'none') {
  const header = '  d end   points  today ti  int  views   fans  earned  tokens   gacha   upgr   money  agents wait short stop ref  co auto  pr   bet silent pt/fd/fx/st fst/pt/cap/ty sub/don/gift/mail$k  guests     bought'
  for (const r of runs) {
    if (detail === 'first' && r.seed !== seeds[0]) continue
    console.log(`\n${r.profile} seed ${r.seed}\n${header}`)
    for (const d of r.days) console.log(dayRow(d))
  }
}
if (process.env.SEASON_JSON) writeFileSync(process.env.SEASON_JSON, JSON.stringify(runs, null, 1))

// What limits the build: the shares of the live seconds (hands / money stopped / agents / playtest), the run's and
// each day's, and the share money was short.
console.log('\nwhat limits the build: % of all live seconds, hands/mstop/agents/playtest (mstop = money stopped the build, as stop above); short = money short, as above; int = mean interest; nights = money in hand each night in days of the run\'s mean income')
console.log(['profile  ', 'seed', 'published', 'income/d', 'tokens/d', 'left    ', 'run h/mstop/a/p', 'short', ' int', 'by day: h/mstop/a/p int nights'].join(' | '))
for (const r of limitRuns) {
  const tot = noLimits()
  for (const d of r.days) for (const key of Object.keys(tot) as (keyof Limits)[]) tot[key] += d.limits[key]
  const byDay = r.days.map((d) => `d${d.day} ${limitShares(d.limits).replaceAll(' ', '')} ${Math.round(d.interest)} ${d.nights.toFixed(1)}`).join(', ')
  console.log([padR(r.profile, 9), pad(r.seed, 4), padR(r.published === null ? 'no' : `d${r.published}`, 9), pad(`$${k(r.income)}`, 8), pad(`$${k(r.tokens)}`, 8), pad(`$${k(r.left)}`, 8), pad(limitShares(tot), 15), pad(pct(moneyShort(tot), tot.live), 5), pad(Math.round(tot.interestSec / Math.max(1, tot.live)), 4), byDay].join(' | '))
}
if (process.env.SEASON_LIMITS_JSON) writeFileSync(process.env.SEASON_LIMITS_JSON, JSON.stringify(limitRuns, null, 1))
