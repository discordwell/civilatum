// What the two games are worth to chat, played by the keys player's stream (Say lines, a grin, about 85% of the asks) with no
// code and nothing bought, so that only the game on stream differs.
//   npx tsx scripts/balance/streamer-games.ts [seeds] [days]
// First each stake at each size of channel: how big the ball looks (audience stakeHeat), what a ball a second is worth on
// stream, and for one stream day the interest, the income and what the balls lost. Then Deadwatch in each pair of hands, day
// after day, with the excitement left each night; Deadwatch every other day; popping in and out of it; and the ways back
// from the floor.
import { PROFILES, botActions, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { Bot, BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch, step } from '../../src/streamer/sim/core'
import { TICK_SEC } from '../../src/streamer/sim/types'
import type { GameState } from '../../src/streamer/sim/types'
import { stakeHeat } from '../../src/streamer/sim/systems/audience'
import type { PaneId } from '../../src/streamer/sim/systems/desk/types'
import { GACHA } from '../../src/streamer/sim/systems/gacha'
import { criticalFans, earnedOf } from '../../src/streamer/sim/systems/money'

const seeds = Array.from({ length: Number(process.argv[2] ?? 3) }, (_, i) => i + 1)
const days = Number(process.argv[3] ?? 6)
const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / Math.max(1, xs.length)
const k = (x: number): string => `${(x / 1000).toFixed(1)}k`

const STREAM: BotProfile = { ...PROFILES.keys, code: undefined, shop: undefined, mail: undefined }
const show = (content: BotProfile['content'], more: Partial<BotProfile> = {}): BotProfile => ({ ...STREAM, content, ...more })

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

interface Night { interest: number; fans: number; income: number; balls: number; level: number }
function day(s: GameState, bot: Bot): Night {
  if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
  const log = playDay(s, bot)
  const m = s.money.today
  return { interest: log.avgInterest, fans: s.audience.fans, income: earnedOf(m), balls: m.spent.gacha - m.income.gacha, level: s.audience.excitement.level }
}

console.log('A stream day of Gacha Gamblor, a ball a second: heat, interest, income, lost, fans that night')
for (const fans of [2_000, 10_000, 40_000, 100_000, 200_000])
  for (const bet of GACHA.bets) {
    const heat = stakeHeat(channel(1, fans, 0, bet))
    const n = seeds.map((seed) => day(channel(seed, fans, 1e7, bet), makeBot(show('gacha'), seed)))
    console.log(`${k(fans).padStart(7)} fans $${String(bet).padEnd(4)} heat ${heat.toFixed(2)}  interest ${mean(n.map((x) => x.interest)).toFixed(0).padStart(3)}  income $${k(mean(n.map((x) => x.income))).padEnd(7)} lost $${k(mean(n.map((x) => x.balls))).padEnd(7)} fans ${k(mean(n.map((x) => x.fans)))}`)
  }

function run(title: string, start: (seed: number) => GameState, bots: (seed: number, d: number, was: Bot | null) => Bot): void {
  const rows: Night[][] = seeds.map((seed) => {
    const s = start(seed)
    let bot: Bot | null = null
    return Array.from({ length: days }, (_, d) => day(s, (bot = bots(seed, d, bot))))
  })
  const at = (f: (x: Night) => number, d: number): number => mean(rows.map((r) => f(r[d]!)))
  const line = (f: (d: number) => string): string => Array.from({ length: days }, (_, d) => f(d).padStart(8)).join('')
  console.log(`${title}\n  interest ${line((d) => at((x) => x.interest, d).toFixed(0))}\n  fans     ${line((d) => k(at((x) => x.fans, d)))}\n  income   ${line((d) => k(at((x) => x.income, d)))}\n  excited  ${line((d) => at((x) => x.level, d).toFixed(2))}`)
}
const keep = (p: BotProfile) => (seed: number, _d: number, was: Bot | null): Bot => was ?? makeBot(p, seed)

console.log('\nFrom 40k fans, day after day')
for (const hand of ['careless', 'ordinary', 'good', 'practised', 'pro'] as const) run(`Deadwatch, ${hand}`, (x) => channel(x, 40_000, 0), keep(show('deadwatch', { deadwatch: hand })))
run('Deadwatch, ordinary, every other day; an idle terminal between', (x) => channel(x, 40_000, 0), (seed, d) => makeBot(show(d % 2 ? 'terminal' : 'deadwatch', { deadwatch: 'ordinary' }), seed + d))

/** Deadwatch for `on` seconds, then `else` for `off`, over and over: the mean of the day's interest and of its Deadwatch seconds. */
function popping(on: number, off: number, other: PaneId): string {
  const all: number[] = []
  const playing: number[] = []
  for (const seed of seeds) {
    const s = channel(seed, 40_000, 0)
    const p = show('keep', { deadwatch: 'ordinary' })
    const bot = makeBot(p, seed)
    dispatch(s, { type: 'clock/goLive' })
    let was: PaneId | null = null
    while (s.clock.phase === 'live') {
      const pane: PaneId = s.clock.sec % (on + off) < on ? 'deadwatch' : other
      if (pane !== was) dispatch(s, pane === 'deadwatch' ? { type: 'desk/show', pane } : { type: 'desk/air', pane, zone: 'fill' })
      was = pane
      for (const a of botActions(s, bot)) dispatch(s, a)
      step(s, TICK_SEC)
      all.push(s.audience.interest)
      if (pane === 'deadwatch') playing.push(s.audience.excitement.level)
    }
  }
  return `interest ${mean(all).toFixed(0)}, excitement while playing ${mean(playing).toFixed(2)}`
}
console.log('\nOne day, 40k fans, ordinary hands: Deadwatch on for x s, chat on stream for y s')
for (const [on, off] of [[360, 0], [30, 30], [60, 60], [20, 100], [60, 180]] as const) console.log(`  ${on}/${off}: ${popping(on, off, 'chat')}`)

console.log(`\nFrom the floor (2k fans), day after day; ${k(criticalFans())} fans pay for agents again`)
for (const hand of ['careless', 'ordinary', 'good'] as const) run(`Deadwatch, ${hand}, broke`, (x) => channel(x, 2_000, 0), keep(show('deadwatch', { deadwatch: hand })))
run('Gacha Gamblor, $20 a ball, $50k in hand', (x) => channel(x, 2_000, 50_000), keep(show('gacha')))
run('Gacha Gamblor, $100 a ball, $50k in hand', (x) => channel(x, 2_000, 50_000, 100), keep(show('gacha')))
