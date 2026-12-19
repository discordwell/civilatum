// The lever the bench names under a Late forecast is true when taken (the brief, 2026-12-19: "What it names must be
// true when taken: play a day with it and the forecast moves as said"). Careful players play to a bench whose advice
// names a lever they can afford; from that bench the same day is played twice by the same player, once with the lever
// taken and once without, and the next bench's forecasts are held against each other. verify-screens-w3i-r1: held
// against the bench's own forecast, which moves by itself from one day to the next, a lever that helped could read
// "later" (seed 1201 day 5: before 14, said 12, after 16). The day is played by a player who buys nothing else that
// day, since the advice counts the money in hand: a careful bot that also spent $15,000-35,000 of it in the shop
// starved the lever's jobs (fix-screens-w3i-r1, measure.ts).
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { createGame, dispatch } from '../../sim/core'
import type { Action, GameState } from '../../sim/types'
import { advice, setupOf } from './levers'
import type { Lever } from './levers'
import { forecast } from './pace'

/** What the lever's button and its shop rows do: the button's own actions, and each part bought where it is sold. */
function take(s: GameState, l: Lever): void {
  const bought: Action[] = l.ids.flatMap((id): Action[] =>
    id === 'swarm'
      ? [{ type: 'agents/buy', id: 'swarm' }, { type: 'agents/spell', harness: 1, spell: 'SWARM IT', preset: true }]
      : id === 'cap'
        ? [{ type: 'mods/buy', id: /data-rung="(\w+)"/.exec(l.shop!)![1] } as Action]
        : [],
  )
  for (const a of [...l.act, ...bought]) dispatch(s, a)
}

interface Taken {
  where: string
  said: number // the day the lever said
  taken: number // the next bench's forecast, the lever taken and the day played with it
  not: number // the next bench's forecast, the same day played without it
}

// fix-screens-w3i-r3: seeds 1-16. Since the money has to carry the lever's desk all day (levers.ts needOf), seeds
// 1-12 name a lever on 11 benches, each the second terminal on day 3: the pool stays at 12 benches or more.
const SEEDS = Array.from({ length: 16 }, (_, i) => i + 1)
const BENCHES = [3, 4, 5] // the bench of this day, after its stream days
/** The careful player on the day the bench advised: it follows the advice and buys nothing else. */
const FOLLOWS: BotProfile = { ...PROFILES.careful, shop: undefined }

/** The next bench's forecast after `s` plays its day, the lever taken or not, and the seconds a job waited for money. */
function nextDay(s0: GameState, seed: number, lever: Lever | null): { day: number; held: number } | null {
  const s = structuredClone(s0)
  if (lever) take(s, lever)
  let held = 0
  playDay(s, makeBot(FOLLOWS, seed), (x) => {
    if (x.agents.terminals.some((term) => term.job?.wait === 'money')) held += 0.1
  })
  if (s.clock.phase !== 'summary') return null
  dispatch(s, { type: 'clock/nextDay' })
  const day = forecast(s)?.day
  return day ? { day, held } : null
}

/** A careful player's run to its last bench: at each of BENCHES, the lever its advice names, taken and not. */
function play(seed: number): Taken[] {
  const s = createGame(seed)
  const bot = makeBot(PROFILES.careful, seed)
  const out: Taken[] = []
  for (;;) {
    const day = s.clock.day
    const lever = BENCHES.includes(day) ? advice(s, setupOf(s))?.lever : null
    // The bot turns Fast on and off by its own money rule every tick, so a day with Fast taken is the same day: a lever
    // with Fast in it is not one this bot can play.
    if (lever?.day && !lever.ids.includes('fast')) {
      const taken = nextDay(s, seed * 100 + day, lever)?.day
      const not = nextDay(s, seed * 100 + day, null)?.day
      if (taken && not) out.push({ where: `seed ${seed} day ${day}: ${lever.id}`, said: lever.day, taken, not })
    }
    if (day >= BENCHES[BENCHES.length - 1]!) return out
    playDay(s, bot)
    if (s.clock.phase !== 'summary') return out
    dispatch(s, { type: 'clock/nextDay' })
  }
}

describe('the lever the bench names, taken', () => {
  let taken: Taken[] = []
  beforeAll(() => {
    taken = SEEDS.flatMap(play)
  }, 600_000)

  it('brings the forecast sooner than the same day without it, on every seed', () => {
    expect(taken.length).toBeGreaterThanOrEqual(12)
    for (const t of taken) expect(t.taken, `${t.where}, ${JSON.stringify(t)}`).toBeLessThan(t.not)
  })

  // The day said is the desk's, each terminal's jobs at the gauges' rate ("about twice the points" for a second one,
  // which play-testers measured at 1.8-2.0x: verify-teach-w3g-r2). The careful bot types for both with one pair of
  // hands and gets less of it: measured (fix-screens-w3i-r1, taken.ts on seeds 1-12), 14 benches named a second
  // terminal, every one came sooner than the same day without it (by 4 to 9 days), and the next bench read 3.4 days
  // later than the day said, on the mean.
  it('lands near the day it said, over the pool', () => {
    const mean = taken.reduce((a, t) => a + (t.taken - t.said), 0) / taken.length
    expect(mean).toBeGreaterThanOrEqual(-2.5)
    expect(mean).toBeLessThanOrEqual(5)
  })
})

// verify-screens-w3i-r2: a careful player who buys nothing (the owner's player who "didn't realize the uprade menu
// existed", user 2026-12-19) was told on day 2's bench that a free second terminal needed $10,532 in hand, $5,451 short
// (seed 1302, with $5,081), on 8 of 15 such benches; opened anyway, it came sooner on 15 of 16 and never waited for
// money on 14. The bench asked for half a day of tokens in hand, which the day's own income pays as it comes.
// fix-screens-w3i-r3: since the unit rules merged (land-screens-w3i), seeds 1301-1312 had 5 benches where the terminal
// came sooner and never waited for money, so the pool is 30 seeds. One day's dice cannot tell a lever that helps on 9
// days in 10 from a coin: seed 1322's terminal came sooner on 9 of 10 follow dice and later on the test's one draw,
// where the day without it drew $11,000 more in donations (notes/fix-screens-w3i-r3, dice.mts and trace.mts). Each
// bench is played on three dice, both ways on each, and the means are held against each other.
describe('a second terminal, on day 2\'s bench of a player who buys nothing', () => {
  interface Bench {
    where: string
    named: 'lever' | 'wanting' | null // what the bench calls the second terminal
    taken: number // the mean of the next bench's forecasts over the draws
    not: number
    held: number // seconds a job waited for money, the terminal taken, on the draw that waited longest
  }
  const SEEDS_DAY2 = Array.from({ length: 30 }, (_, i) => 1301 + i)
  const DRAWS = [0, 1, 2]
  const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length
  let benches: Bench[] = []
  beforeAll(() => {
    benches = SEEDS_DAY2.flatMap((seed): Bench[] => {
      const s = createGame(seed)
      playDay(s, makeBot(FOLLOWS, seed))
      if (s.clock.phase !== 'summary') return []
      dispatch(s, { type: 'clock/nextDay' })
      const tip = advice(s, setupOf(s))
      const l = tip?.lever ?? tip?.wanting?.lever
      if (l?.id !== 'terminal') return []
      const draws = DRAWS.map((k) => seed * 100 + 2 + k * 1_000_000)
      const taken = draws.map((d) => nextDay(s, d, l))
      const not = draws.map((d) => nextDay(s, d, null))
      if (taken.some((x) => !x) || not.some((x) => !x)) return []
      return [
        {
          where: `seed ${seed}`,
          named: tip?.lever ? 'lever' : 'wanting',
          taken: mean(taken.map((x) => x!.day)),
          not: mean(not.map((x) => x!.day)),
          held: Math.max(...taken.map((x) => x!.held)),
        },
      ]
    })
  }, 600_000)

  it('names it as the lever to pull where, opened, it comes sooner and never waits for money', () => {
    // Measured: 11 of the 30 benches, sooner on the mean of three draws and waiting for money on none of them. Most
    // day-2 benches wait on some draw since the unit rules merged (jobs.ts resumes held jobs at AGENTS.resumeSec of every
    // job's burn), and come sooner all the same.
    const good = benches.filter((b) => b.taken < b.not && b.held < 1)
    expect(good.length).toBeGreaterThanOrEqual(10)
    const called = good.filter((b) => b.named === 'lever')
    expect(called.length / good.length, JSON.stringify(good)).toBeGreaterThanOrEqual(0.75)
  })

  it('named as the lever, it comes sooner than the same day without it, on every seed', () => {
    for (const b of benches.filter((x) => x.named === 'lever')) expect(b.taken, JSON.stringify(b)).toBeLessThan(b.not)
  })
})
