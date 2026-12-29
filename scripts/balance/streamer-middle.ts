// The middle of a run, for every kind of player: what an ordinary day leaves for tomorrow, what a guest's half day brings
// against the same half day alone, what Claude Auto-Spin loses, how long chat is nearly gone, and the day each publishes.
//   npx tsx scripts/balance/streamer-middle.ts [seeds] [profiles] [guests]
//   npx tsx scripts/balance/streamer-middle.ts 1-6 person,reader,beginner,beginnerReads,chatOnly,lazy guests
// seeds and profiles as in streamer-money.ts. `guests` also plays each first guest's day twice, the same to the second
// till the email comes, once taking the call and once turning it down.
//
// The middle: day 3 to the day before publishing. left: money in hand at midnight on its days with no guest (mean, and how
// many of them under $15,000); morning: those still under it with what Streamr's letter brings the next morning. in: what those days earned, Gacha Gamblor's payouts left out; guest: the
// same of the days a guest came. auto: what the balls lost a day while Claude dropped them. low: the longest stretch with
// interest under 25, and the days that had one over a minute.
import { PROFILES, makeBot, playDay } from '../../src/streamer/sim/bot'
import type { Bot, BotProfile } from '../../src/streamer/sim/bot'
import { createGame } from '../../src/streamer/sim/core'
import type { GameState } from '../../src/streamer/sim/types'
import { autoPlaying } from '../../src/streamer/sim/systems/gacha'
import { onCall } from '../../src/streamer/sim/systems/guests'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import { PLAYERS, reactions } from './streamer-players'

const seeds = (process.argv[2] ?? '1-3').split(',').flatMap((x) => {
  const [a, b] = x.split('-').map(Number)
  return Array.from({ length: (b ?? a!) - a! + 1 }, (_, i) => a! + i)
})
const names = (process.argv[3] ?? 'person,reader,beginner,beginnerReads,chatOnly,lazy,deadwatchOnly,personPrompts').split(',')
const withGuests = process.argv[4] === 'guests'
const CAP = Number(process.env.DAYS ?? 40)
/** Money for tomorrow, and an interest under which chat is nearly gone. */
const TOMORROW = 15_000
const LOW = 25

interface Day {
  day: number
  guest: boolean
  left: number
  sent: number // what Streamr's letter brought the morning after
  earned: number
  auto: number
  low: number
  points: number
}

interface Run {
  day: number
  won: boolean
  days: Day[]
}

function playerOf(name: string): { profile: BotProfile; turn?: (s: GameState, p: BotProfile, bot: Bot) => void } {
  const made = PLAYERS[name]?.()
  const given = made?.profile ?? (PROFILES as Record<string, BotProfile>)[name]
  if (!given) throw new Error(`no profile ${name}: ${[...Object.keys(PROFILES), ...Object.keys(PLAYERS)].join(', ')}`)
  return { profile: given.mail || given.talk <= 0 ? given : { ...given, mail: 'answer' }, turn: made?.turn }
}

/** One run. `declineOn` turns the guest's email of that day down; `watch` sees every tick. */
function run(name: string, seed: number, cap: number, declineOn = 0, watch?: (s: GameState) => void): Run {
  const { profile, turn } = playerOf(name)
  const mine: BotProfile = { ...profile }
  const s = createGame(seed)
  const bot = makeBot(mine, seed)
  const days: Day[] = []
  while (s.clock.phase !== 'won' && days.length < cap) {
    const points = s.build.points
    const d: Day = { day: days.length + 1, guest: false, left: 0, sent: 0, earned: 0, auto: 0, low: 0, points: 0 }
    mine.mail = d.day === declineOn ? 'decline' : profile.mail
    let low = 0
    let bet = 0
    let paid = 0
    playDay(s, bot, (x) => {
      x.outbox.length = 0
      if (x.clock.sec < 0.15 && days.length > 0)
        days.at(-1)!.sent = x.inbox.mail.reduce((n, m) => (m.day === x.clock.day && m.def.startsWith('advance') ? n + m.vars.pay : n), 0)
      turn?.(x, mine, bot)
      if (mine.react > 0 && name !== 'stuck') reactions(x, bot, name.startsWith('beginner') ? 4 : 2)
      low = x.audience.interest < LOW ? low + 0.1 : 0
      d.low = Math.max(d.low, low)
      if (onCall(x)) d.guest = true
      const m = x.money.today
      if (autoPlaying(x)) d.auto += m.spent.gacha - bet - (m.income.gacha - paid)
      bet = m.spent.gacha
      paid = m.income.gacha
      watch?.(x)
    })
    d.left = s.money.balance
    d.earned = earnedOf(s.money.today)
    d.points = s.build.points - points
    days.push(d)
  }
  return { day: s.clock.day, won: s.clock.phase === 'won', days }
}

const mean = (xs: number[]): number => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN)
const k = (x: number): string => (Number.isFinite(x) ? `$${(x / 1000).toFixed(1)}k` : '-')
const row = (cells: (string | number)[]): string => `| ${cells.join(' | ')} |`
const rule = (n: number): string => row(Array.from({ length: n }, () => '---'))

console.log(row(['player', 'publishes on day', 'mean', 'left (mean, under $15k, morning)', 'in', 'guest', 'auto a day', 'low: longest, days']))
console.log(rule(8))
for (const name of names) {
  const runs = seeds.map((seed) => run(name, seed, CAP))
  const middle = runs.flatMap((r) => r.days.filter((d) => d.day >= 3 && (!r.won || d.day < r.day)))
  const plain = middle.filter((d) => !d.guest)
  const lows = runs.flatMap((r) => r.days.filter((d) => d.day >= 2))
  console.log(
    row([
      name,
      runs.map((r) => (r.won ? r.day : 'no')).join(' '),
      mean(runs.map((r) => (r.won ? r.day : CAP))).toFixed(1),
      `${k(mean(plain.map((d) => d.left)))}, ${plain.filter((d) => d.left < TOMORROW).length} of ${plain.length}, ${plain.filter((d) => d.left + d.sent < 0.96 * TOMORROW).length}`,
      k(mean(plain.map((d) => d.earned))),
      k(mean(middle.filter((d) => d.guest).map((d) => d.earned))),
      k(mean(middle.map((d) => d.auto))),
      `${Math.round(Math.max(...lows.map((d) => d.low)))} s, ${lows.filter((d) => d.low > 60).length} of ${lows.length}`,
    ]),
  )
}

interface Took {
  earned: number
  credit: number
  points: number
}

/** What came in, what credit was used and what was built from `from` to `to` on `day`. */
function stretch(name: string, seed: number, day: number, from: number, to: number, declineOn: number): Took {
  let first: Took | null = null
  let last: Took = { earned: 0, credit: 0, points: 0 }
  run(name, seed, day, declineOn, (s) => {
    if (s.clock.day !== day || s.clock.sec < from || s.clock.sec > to) return
    last = { earned: earnedOf(s.money.today), credit: s.money.today.creditUsed, points: s.build.points }
    first ??= last
  })
  const a = first ?? last
  return { earned: last.earned - a.earned, credit: last.credit - a.credit, points: last.points - a.points }
}

if (withGuests) {
  console.log("\nA guest's visit against the same stretch alone: what it earned, the credit it used, and the points it built.")
  console.log(row(['player', 'seed', 'day', 'with the guest', 'credit used', 'alone', 'times', 'points', 'alone']))
  console.log(rule(9))
  for (const name of names) {
    const all = { with: 0, alone: 0 }
    for (const seed of seeds) {
      let day = 0
      let from = 0
      let to = 0
      run(name, seed, 8, 0, (s) => {
        if (!onCall(s) || (day > 0 && day !== s.clock.day)) return
        if (day === 0) from = s.clock.sec
        day = s.clock.day
        to = s.clock.sec
      })
      if (day === 0) continue
      const a = stretch(name, seed, day, from, to, 0)
      const b = stretch(name, seed, day, from, to, day)
      console.log(row([name, seed, day, k(a.earned), k(a.credit), k(b.earned), (a.earned / b.earned).toFixed(1), Math.round(a.points), Math.round(b.points)]))
      all.with += a.earned
      all.alone += b.earned
    }
    console.log(row([name, 'all', '', k(all.with), '', k(all.alone), (all.with / all.alone).toFixed(1), '', '']))
  }
}
