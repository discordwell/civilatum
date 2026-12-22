// What the two games are worth to chat, played on the keys player's stream (Say lines, a grin, about 85% of the asks)
// with no code and nothing bought, so that only the game on stream differs.
//   npx tsx scripts/balance/streamer-games.ts [seeds] [days]
// First each stake at each size of channel, a ball a second for one stream day: how big the ball looks (audience
// stakeHeat), interest, income and what the balls lost. Then, day after day, Deadwatch in each pair of hands and the
// excitement left each night, Deadwatch every other day, and the ways back from the floor. Last, popping in and out.
import { PROFILES, botActions, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { Bot, BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch, step } from '../../src/streamer/sim/core'
import { TICK_SEC } from '../../src/streamer/sim/types'
import type { GameState } from '../../src/streamer/sim/types'
import { stakeHeat } from '../../src/streamer/sim/systems/audience'
import type { DeadwatchPlayer } from '../../src/streamer/sim/systems/deadwatch/play'
import { GACHA } from '../../src/streamer/sim/systems/gacha'
import { criticalFans, earnedOf } from '../../src/streamer/sim/systems/money'

const seeds = Array.from({ length: Number(process.argv[2] ?? 3) }, (_, i) => i + 1)
const days = Number(process.argv[3] ?? 6)
const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / Math.max(1, xs.length)
const k = (x: number): string => `${(x / 1000).toFixed(1)}k`

const STREAM: BotProfile = { ...PROFILES.keys, code: undefined, shop: undefined, mail: undefined }
const gacha: BotProfile = { ...STREAM, content: 'gacha' }
const deadwatch = (hand: DeadwatchPlayer): BotProfile => ({ ...STREAM, content: 'deadwatch', deadwatch: hand })

/** A channel of this size on day 2's bench, this much money in hand and every bet open. */
function channel(seed: number, fans: number, money: number, bet = 20): GameState {
  const s = createGame(seed)
  s.clock.day = 2
  s.audience.fans = fans
  s.money.balance = money
  s.gacha.open = GACHA.bets.length
  s.gacha.bet = bet
  return s
}

interface Night {
  interest: number
  fans: number
  income: number
  lost: number
  level: number
}
function day(s: GameState, bot: Bot): Night {
  if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
  const log = playDay(s, bot)
  const m = s.money.today
  const lost = m.spent.gacha - m.income.gacha
  return { interest: log.avgInterest, fans: s.audience.fans, income: earnedOf(m), lost, level: s.audience.excitement.level }
}

console.log('A stream day of Gacha Gamblor, a ball a second')
for (const fans of [2_000, 10_000, 40_000, 100_000, 200_000])
  for (const bet of GACHA.bets) {
    const heat = stakeHeat(channel(1, fans, 0, bet))
    const n = seeds.map((seed) => day(channel(seed, fans, 1e7, bet), makeBot(gacha, seed)))
    const at = (f: (x: Night) => number): number => mean(n.map(f))
    console.log(
      [
        `${k(fans).padStart(7)} fans $${String(bet).padEnd(4)} heat ${heat.toFixed(2)}`,
        `interest ${at((x) => x.interest).toFixed(0).padStart(2)}`,
        `income $${k(at((x) => x.income)).padEnd(7)} lost $${k(at((x) => x.lost)).padEnd(7)}`,
        `fans that night ${k(at((x) => x.fans))}`,
      ].join('  '),
    )
  }

/** Day after day from `start`, with the profile `plays` gives for each: the means over the seeds, a column a day. */
function run(title: string, start: (seed: number) => GameState, plays: (day: number) => BotProfile): void {
  const rows = seeds.map((seed) => {
    const s = start(seed)
    return Array.from({ length: days }, (_, d) => day(s, makeBot(plays(d), seed + d)))
  })
  const line = (name: string, f: (x: Night) => string | number, show: (x: number) => string): string =>
    name.padEnd(10) + rows[0]!.map((_, d) => show(mean(rows.map((r) => Number(f(r[d]!))))).padStart(8)).join('')
  console.log(title)
  console.log(line('  interest', (x) => x.interest, (x) => x.toFixed(0)))
  console.log(line('  fans', (x) => x.fans, k))
  console.log(line('  income', (x) => x.income, k))
  console.log(line('  excited', (x) => x.level, (x) => x.toFixed(2)))
}

console.log('\nFrom 40k fans, day after day')
for (const hand of ['careless', 'ordinary', 'good', 'practised', 'pro'] as const)
  run(`Deadwatch, ${hand}`, (x) => channel(x, 40_000, 0), () => deadwatch(hand))
const idle: BotProfile = { ...STREAM, content: 'terminal' }
run('Deadwatch, ordinary, every other day; an idle terminal between', (x) => channel(x, 40_000, 0), (d) => (d % 2 ? idle : deadwatch('ordinary')))

console.log(`\nFrom the floor (2k fans), day after day; ${k(criticalFans())} fans pay for agents again`)
for (const hand of ['careless', 'ordinary', 'good'] as const)
  run(`Deadwatch, ${hand}, broke`, (x) => channel(x, 2_000, 0), () => deadwatch(hand))
for (const bet of [20, 100]) run(`Gacha Gamblor, $${bet} a ball, $50k in hand`, (x) => channel(x, 2_000, 50_000, bet), () => gacha)

/** Deadwatch on stream for `on` seconds, then chat for `off`, over and over for a day. */
function popping(on: number, off: number): string {
  const interest: number[] = []
  const level: number[] = []
  for (const seed of seeds) {
    const s = channel(seed, 40_000, 0)
    const bot = makeBot({ ...deadwatch('ordinary'), content: 'keep' }, seed)
    dispatch(s, { type: 'clock/goLive' })
    let was: boolean | null = null
    while (s.clock.phase === 'live') {
      const plays = s.clock.sec % (on + off) < on
      if (plays !== was)
        dispatch(s, plays ? { type: 'desk/show', pane: 'deadwatch' } : { type: 'desk/air', pane: 'chat', zone: 'fill' })
      was = plays
      for (const a of botActions(s, bot)) dispatch(s, a)
      step(s, TICK_SEC)
      interest.push(s.audience.interest)
      if (plays) level.push(s.audience.excitement.level)
    }
  }
  return `interest ${mean(interest).toFixed(0)}, excitement while playing ${mean(level).toFixed(2)}`
}
console.log('\nOne day, 40k fans, ordinary hands: Deadwatch for x s, chat on stream for y s, over and over')
for (const [on, off] of [[360, 0], [60, 60], [20, 100], [60, 180]] as const) console.log(`  ${on}/${off}: ${popping(on, off)}`)
