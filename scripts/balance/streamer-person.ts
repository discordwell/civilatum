// The person profiles (sim/person.ts: one pair of hands) beside the hand-played run they are fitted to: play3-season,
// seed 270575650, played through the real keys at build 471535b (notes/play3-season.md, play3-season-findings.json).
// Day by day on the hand's seed, the hand's numbers under the person's; then each run's means on the other seeds.
//   npx tsx scripts/balance/streamer-person.ts [seeds] [profiles] [days]
//   npx tsx scripts/balance/streamer-person.ts 270575650,4201,4202,4203,4204,4205,4206,4207,4208 person,personMic 30
// Interest by what is on stream (the hand's ranges): Gacha Gamblor filling the frame with the hands at home; typing a
// prompt or a steer with Gacha on stream; a guest's call; a playtest; Deadwatch. Each is the mean of the interest over
// the live seconds in that state, with the 10th to 90th percentile.
// A JSON of every run goes to $PERSON_JSON when it is set.
import { writeFileSync } from 'node:fs'
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame } from '../../src/streamer/sim/core'
import { onCall } from '../../src/streamer/sim/systems/guests'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import { TOTAL_POINTS } from '../../src/streamer/sim/systems/build'
import { dayAverages } from '../../src/streamer/sim/systems/audience'
import { clockLabel } from '../../src/streamer/sim/systems/clock'
import type { GameState } from '../../src/streamer/sim/types'
import { TICK_SEC } from '../../src/streamer/sim/types'
import { limitShares, noLimits, tickLimits } from './limits'
import type { Limits } from './limits'

const seedArg = process.argv[2] ?? '270575650,4201,4202,4203,4204,4205,4206,4207,4208'
const seeds = seedArg.split(',').map(Number)
const names = (process.argv[3] ?? 'person,personMic').split(',')
const capDays = Number(process.argv[4] ?? 30)
const ALL = PROFILES as Record<string, BotProfile>

/** The hand's run, by day from day 1 (play3-season-findings.json, "balance"). Income is the night's receipts. */
const HAND = {
  seed: 270575650,
  published: 'd15 6:53 PM',
  income: [17.7, 20.9, 33.3, 18.4, 30.4, 20.6, 21.6, 38.9, 17.2, 20.8, 17.7, 8.6, 29.0, 14.8],
  tokens: [9.9, 28.2, 28.3, 21.7, 23.6, 28.2, 20.4, 16.2, 23.5, 21.3, 12.1, 6.8, 12.2, 0], // credit included
  points: [5, 9, 14, 8, 9, 10, 10, 6, 8, 9, 5, 2, 5, 0, 0], // % of the build a day
  fans: { 1: 42.4, 3: 51.9, 7: 60.9, 10: 68.1, 12: 63.8, 13: 71.7, 14: 68.3 } as Record<number, number>,
  moneyEnd: [21.5, 11.3, 35.7, 8.1, 12.6, 3.1, 22.0, 38.2, 29.3, 49.3, 54.1, 57.0, 83.9, 98.3],
  waited: { 6: 146 } as Record<number, number>,
  guests: [3, 7, 10, 13],
  interest: 'Gacha 55-77 | typing 3-4 terminals 26-35 | guest day 50-97 (code filling the frame 50-72) | playtest -20 to -50 | Deadwatch at $0 10',
}

type Where = 'gacha' | 'typing' | 'call' | 'play' | 'deadwatch' | 'other'
const WHERES: Where[] = ['gacha', 'typing', 'call', 'play', 'deadwatch']

function where(s: GameState, kind: string | null): Where {
  if (s.build.playtest) return 'play'
  if (onCall(s)) return 'call'
  if (s.audience.share.deadwatch > 0.5) return 'deadwatch'
  if (kind === 'prompt' || kind === 'steer') return 'typing'
  if (s.audience.share.gacha > 0.9) return 'gacha'
  return 'other'
}

interface Day {
  day: number
  ended: string
  income: number
  tokens: number
  made: number // % of the build
  fans: number
  interest: number
  moneyWait: number
  refused: number
  money: number
  terminals: number
  bought: string[]
  guests: string[]
  limits: Limits
  at: Record<Where, number[]> // interest samples, one a second
}

interface Run {
  profile: string
  seed: number
  won: boolean
  day: number
  at: string
  income: number // a day, mean
  tokens: number // a day, mean
  money: number
  fans: number
  days: Day[]
}

function owned(s: GameState): string[] {
  const a = s.agents
  return [...s.mods.owned, ...a.cards.filter((c) => c !== 'builder'), ...(a.strap !== 'lanyard' ? [a.strap] : [])]
}

function play(name: string, seed: number): Run {
  const profile = ALL[name]
  if (!profile) throw new Error(`no profile ${name}`)
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const run: Run = { profile: name, seed, won: false, day: 0, at: '', income: 0, tokens: 0, money: 0, fans: 0, days: [] }
  let had = owned(s)
  while ((s.clock.phase === 'bench' || s.clock.phase === 'summary') && (s.clock.phase === 'bench' ? s.clock.day : s.clock.day + 1) <= capDays) {
    const limits = noLimits()
    const at = Object.fromEntries([...WHERES, 'other'].map((w) => [w, [] as number[]])) as unknown as Record<Where, number[]>
    let moneyWait = 0
    let refused = 0
    let ticks = 0
    let bought: string[] | null = null
    const before = s.build.points
    const log = playDay(s, bot, (x) => {
      if (bought === null) {
        const now = owned(x)
        bought = now.filter((o) => !had.includes(o))
        had = now
      }
      tickLimits(limits, x, bot.coder, TICK_SEC)
      if (x.agents.terminals.some((t) => t.job?.wait === 'money')) moneyWait += TICK_SEC
      for (const ev of x.outbox) if (ev.type === 'agents/refused' && ev.cost !== undefined) refused++
      x.outbox.length = 0
      if (ticks++ % 10 === 0) at[where(x, bot.person?.hands[0]?.task?.kind ?? null)].push(x.audience.interest)
    })
    const m = s.money.today
    run.days.push({
      day: log.day,
      ended: log.endedBy ?? '?',
      income: earnedOf(m),
      tokens: m.spent.tokens + m.creditUsed,
      made: (100 * (s.build.points - before)) / TOTAL_POINTS,
      fans: s.audience.fans,
      interest: dayAverages(s.audience.today).interest,
      moneyWait,
      refused,
      money: s.money.balance,
      terminals: s.agents.terminals.length,
      bought: bought ?? [],
      guests: [...s.guests.today.guests],
      limits,
      at,
    })
  }
  const c = s.clock
  run.won = c.phase === 'won'
  run.day = c.score?.day ?? c.day
  run.at = c.score ? clockLabel(c.score.sec) : ''
  run.income = run.days.reduce((a, d) => a + d.income, 0) / Math.max(1, run.days.length)
  run.tokens = run.days.reduce((a, d) => a + d.tokens, 0) / Math.max(1, run.days.length)
  run.money = s.money.balance
  run.fans = s.audience.fans
  return run
}

const k = (n: number): string => (n / 1000).toFixed(1)
const pad = (x: string | number, n: number): string => String(x).padStart(n)
const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)
function spread(xs: number[]): string {
  if (xs.length === 0) return '-'
  const o = [...xs].sort((a, b) => a - b)
  const q = (p: number): number => o[Math.min(o.length - 1, Math.floor(p * o.length))]!
  return `${Math.round(mean(xs))} (${Math.round(q(0.1))}-${Math.round(q(0.9))})`
}

const runs: Run[] = []
for (const name of names) for (const seed of seeds) {
  const t0 = Date.now()
  const r = play(name, seed)
  runs.push(r)
  process.stderr.write(`${name} ${seed}: ${r.won ? 'won' : 'playing'} d${r.day} (${((Date.now() - t0) / 1000).toFixed(1)} s)\n`)
}

// Day by day on the hand's seed, the hand's row under each.
for (const r of runs.filter((x) => x.seed === HAND.seed)) {
  console.log(`\n${r.profile} on the hand's seed ${r.seed}: ${r.won ? `published d${r.day} ${r.at}` : 'not published'} (the hand: ${HAND.published})`)
  console.log('  d who    income  tokens  build%   fans  int  wait ref  money$k terms  hands/mstop/agents/play%  guests  bought')
  for (const d of r.days) {
    const i = d.day - 1
    console.log(['', pad(d.day, 2), 'person', pad(k(d.income), 6), pad(k(d.tokens), 7), pad(d.made.toFixed(1), 7), pad(k(d.fans), 6), pad(Math.round(d.interest), 4), pad(Math.round(d.moneyWait), 5), pad(d.refused, 3), pad(k(d.money), 8), pad(d.terminals, 5), pad(limitShares(d.limits), 22), '  ', d.guests.join(',').padEnd(6), d.bought.join(' ')].join(' '))
    const hf = HAND.fans[d.day]
    console.log(['', pad('', 2), 'hand  ', pad(HAND.income[i] ?? '-', 6), pad(HAND.tokens[i] ?? '-', 7), pad(HAND.points[i] ?? '-', 7), pad(hf ?? '', 6), pad('', 4), pad(HAND.waited[d.day] ?? 0, 5), pad('', 3), pad(HAND.moneyEnd[i] ?? '-', 8), pad(d.day === 1 ? 1 : d.day >= 9 ? 4 : 3, 5), pad('', 22), '  ', HAND.guests.includes(d.day) ? 'guest' : ''].join(' '))
  }
  const all = (w: Where): number[] => r.days.flatMap((d) => d.at[w])
  console.log(`  interest by what is on stream: ${WHERES.map((w) => `${w} ${spread(all(w))}`).join(' | ')}`)
  console.log(`  the hand's: ${HAND.interest}`)
}

// Means a run, every seed.
console.log('\nprofile    seed       published      income/d tokens/d  build%/bday  fans d10  fans end  money end  wait days  hands/mstop/agents/play%  interest: gacha | typing | call | play | deadwatch')
for (const r of runs) {
  const building = r.days.filter((d) => d.made > 0.5)
  const tot = noLimits()
  for (const d of r.days) for (const key of Object.keys(tot) as (keyof Limits)[]) tot[key] += d.limits[key]
  const all = (w: Where): number[] => r.days.flatMap((d) => d.at[w])
  const fans10 = r.days.find((d) => d.day === 10)?.fans
  const waitDays = r.days.filter((d) => d.moneyWait > 0 || d.refused > 0).length
  console.log([r.profile.padEnd(10), pad(r.seed, 9), (r.won ? `d${r.day} ${r.at}` : 'no').padEnd(14), pad(k(r.income), 8), pad(k(r.tokens), 8), pad(mean(building.map((d) => d.made)).toFixed(1), 11), pad(fans10 ? k(fans10) : '-', 9), pad(k(r.fans), 9), pad(k(r.money), 10), pad(`${waitDays}/${r.days.length}`, 9), pad(limitShares(tot), 24), ' ', WHERES.map((w) => String(Math.round(mean(all(w)) || 0)).padStart(3)).join(' | ')].join(' '))
}
if (process.env.PERSON_JSON) writeFileSync(process.env.PERSON_JSON, JSON.stringify(runs.map((r) => ({ ...r, days: r.days.map((d) => ({ ...d, at: Object.fromEntries(Object.entries(d.at).map(([w, xs]) => [w, mean(xs)])) })) })), null, 1))
