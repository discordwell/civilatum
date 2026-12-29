// How much a stream holds by itself: whole days from the morning of day 6 on, with one thing on the stream and hands that do next
// to nothing. What a key at each question is worth, what a line now and then is worth, and how far the Claudes who need not
// ask get with nobody at the desk. Days on end, so what the first one leaves behind counts.
//   npx tsx scripts/balance/streamer-hold.ts [seeds] [days] [balance]
import { dispatch, step } from '../../src/streamer/sim/core'
import { fixtureState } from '../../src/streamer/sim/fixtures'
import { askedNow } from '../../src/streamer/sim/systems/happening'
import { trust } from '../../src/streamer/sim/systems/agents/own'
import { earnedOf } from '../../src/streamer/sim/systems/money'
import type { PaneId } from '../../src/streamer/sim/systems/desk/types'
import { TICK_SEC } from '../../src/streamer/sim/types'
import type { GameState } from '../../src/streamer/sim/types'

const seeds = Array.from({ length: Number(process.argv[2] ?? 4) }, (_, i) => i + 1)
const days = Number(process.argv[3] ?? 3)
const balance = Number(process.argv[4] ?? 100_000)

const AIR: [name: string, air: PaneId[], auto?: number][] = [
  ['nothing', []],
  ['his face', ['facecam']],
  ['code, three Claudes who need not ask', ['term:1']],
  ['his own game, driving itself', ['roblox']],
  ['Claude spins, $100', ['gacha'], 100],
  ['Claude spins, $500', ['gacha'], 500],
]
const HABITS: [name: string, does: (s: GameState) => void][] = [
  ['nobody at the desk', () => {}],
  ['a key at each question', answers],
  ['and each name', (s) => (answers(s), names(s))],
  ['and T all the time', (s) => (answers(s), names(s), talks(s))],
  ['T alone', talks],
]

function answers(s: GameState): void {
  const { ask } = s.chat
  if (ask && s.clock.sec - ask.at >= 2) dispatch(s, { type: 'chat/reply', id: ask.id, option: 0 })
  const here = askedNow(s)
  if (here) dispatch(s, { type: 'happening/answer', id: here.id, option: 0 })
}
function names(s: GameState): void {
  const r = s.chat.rainbow
  if (r && s.clock.sec - r.at >= 4) say(s, r.name)
}
function talks(s: GameState): void {
  if (s.senses.say.airUntil - s.clock.sec < 0.3) say(s)
}
/** A whole Say line at once: what counts here is what is on the air and not what the hands take. */
function say(s: GameState, to?: string): void {
  dispatch(s, { type: 'stream/say', keys: 15 })
  dispatch(s, to === undefined ? { type: 'stream/sayEnter' } : { type: 'stream/sayEnter', to })
}

const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
const k = (x: number): string => `$${(x / 1000).toFixed(0)}k`

console.log(`${seeds.length} seeds, ${days} days on end from day 6, 52,000 fans, ${k(balance)}`)
console.log('| on the stream | he does | interest a day | dead | in a day | tokens a day | points a day | fans at the end | money at the end |\n|---|---|---|---|---|---|---|---|---|')
for (const [what, air, bet] of AIR) {
  for (const [habit, does] of HABITS) {
    const at = { interest: Array.from({ length: days }, () => [] as number[]), dead: [] as number[], earned: [] as number[], tokens: [] as number[], points: [] as number[], fans: [] as number[], money: [] as number[] }
    for (const seed of seeds) {
      const s = fixtureState('morning', seed)
      dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
      s.money.balance = balance
      while (s.agents.terminals.length < 3) dispatch(s, { type: 'agents/open' })
      if (bet) Object.assign(s.gacha, { autoOwned: true, auto: true, bet, open: 4 })
      for (let d = 0; d < days; d++) {
        if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
        Object.assign(s.desk, { air: air.filter((p) => p !== 'facecam'), faceFills: air.includes('facecam'), focus: 'chat' })
        dispatch(s, { type: 'clock/goLive' })
        for (const t of s.agents.terminals) trust(s, t)
        const was = s.build.points
        while (s.clock.phase === 'live') {
          does(s)
          step(s, TICK_SEC)
          s.outbox.length = 0
        }
        const day = s.audience.today
        at.interest[d]!.push(day.interestSec / Math.max(1, day.liveSec))
        at.dead.push(s.clock.endedBy === 'dead' ? 1 : 0)
        at.earned.push(earnedOf(s.money.today))
        at.tokens.push(s.money.today.spent.tokens + s.money.today.creditUsed)
        at.points.push(s.build.points - was)
      }
      at.fans.push(s.audience.fans)
      at.money.push(s.money.balance)
    }
    console.log(`| ${[what, habit, at.interest.map((x) => mean(x).toFixed(0)).join(' '), mean(at.dead).toFixed(2), k(mean(at.earned)), k(mean(at.tokens)), mean(at.points).toFixed(0), `${(mean(at.fans) / 1000).toFixed(0)}k`, k(mean(at.money))].join(' | ')} |`)
  }
}
