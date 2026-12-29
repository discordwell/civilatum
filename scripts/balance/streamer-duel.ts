// What calling Gamblor's balls left or right is worth, on the keys player's stream (Say lines, a grin, about 85% of the
// asks) with no code and nothing bought: hands that are right in half, in 70 and in 85 of 100 calls beside a ball a second
// and beside Deadwatch in ordinary hands, for whole days on end.
//   npx tsx scripts/balance/streamer-duel.ts [seeds] [days]
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { BotProfile } from '../../src/streamer/sim/bot'
import { createGame, dispatch } from '../../src/streamer/sim/core'
import type { GameState } from '../../src/streamer/sim/types'
import { GACHA } from '../../src/streamer/sim/systems/gacha'
import { earnedOf } from '../../src/streamer/sim/systems/money'

const seeds = Array.from({ length: Number(process.argv[2] ?? 4) }, (_, i) => i + 1)
const days = Number(process.argv[3] ?? 6)
const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / Math.max(1, xs.length)
const k = (x: number): string => `${(x / 1000).toFixed(0)}k`

const STREAM: BotProfile = { ...PROFILES.keys, code: undefined, mail: undefined }
const HANDS: [string, BotProfile][] = [
  ['Deadwatch, ordinary', { ...STREAM, content: 'deadwatch', deadwatch: 'ordinary' }],
  ['a ball a second', { ...STREAM, content: 'gacha', reads: false }],
  ['calls, right in 50', { ...STREAM, content: 'gacha', reads: false, calls: 0.5 }],
  ['calls, right in 70', { ...STREAM, content: 'gacha', reads: false, calls: 0.7 }],
  ['calls, right in 85', { ...STREAM, content: 'gacha', reads: false, calls: 0.85 }],
]
/** The same, silent: no word, no face. */
const mute = (p: BotProfile): BotProfile => ({ ...p, talk: 0, grin: false, react: 0, answers: 0, shouts: 0 })

/** A channel of this size on day 2, before its stream, this much money in hand and this bet on the machine. */
function channel(seed: number, fans: number, bet: number): GameState {
  const s = createGame(seed)
  s.clock.day = 2
  s.audience.fans = fans
  s.money.balance = 200_000
  s.gacha.open = GACHA.bets.length
  s.gacha.bet = bet
  return s
}

for (const [fans, bet, how] of [
  [40_000, 100, 'talks'],
  [40_000, 500, 'talks'],
  [40_000, 100, 'silent'],
  [100_000, 500, 'talks'],
] as const) {
  console.log(`\n${k(fans)} fans, $${bet} a ball, ${how}: the mean of ${days} days on end, ${seeds.length} seeds`)
  for (const [name, hands] of HANDS) {
    const rows = seeds.flatMap((seed) => {
      const s = channel(seed, fans, bet)
      const bot = makeBot(how === 'silent' ? mute(hands) : hands, seed)
      return Array.from({ length: days }, () => {
        if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
        s.gacha.bet = bet
        const before = s.gacha.duel.calls
        const log = playDay(s, bot)
        const m = s.money.today
        const { duel } = s.gacha
        const earned = earnedOf(m)
        const net = earned - m.spent.gacha + m.income.gacha
        return { interest: log.avgInterest, fans: s.audience.fans, net, earned, calls: duel.calls - before, best: duel.best, closed: duel.closed }
      })
    })
    const at = (f: (x: (typeof rows)[number]) => number): number => mean(rows.map(f))
    const line = [
      `  ${name.padEnd(20)} interest ${at((x) => x.interest).toFixed(0).padStart(3)}`,
      `fans ${k(at((x) => x.fans)).padStart(5)}`,
      `in $${k(at((x) => x.earned)).padStart(4)}`,
      `after the balls $${k(at((x) => x.net)).padStart(5)}`,
    ]
    if (hands.calls !== undefined) {
      line.push(`calls ${at((x) => x.calls).toFixed(0)}`, `most in a row ${at((x) => x.best).toFixed(1)}`, `closed ${at((x) => x.closed).toFixed(2)} a day`)
    }
    console.log(line.join('  '))
  }
}
