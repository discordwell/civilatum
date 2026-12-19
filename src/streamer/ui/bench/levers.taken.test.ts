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

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const BENCHES = [3, 4, 5] // the bench of this day, after its stream days
/** The careful player on the day the bench advised: it follows the advice and buys nothing else. */
const FOLLOWS: BotProfile = { ...PROFILES.careful, shop: undefined }

/** The next bench's forecast after `s` plays its day, the lever taken or not. */
function nextDay(s0: GameState, seed: number, lever: Lever | null): number | null {
  const s = structuredClone(s0)
  if (lever) take(s, lever)
  playDay(s, makeBot(FOLLOWS, seed))
  if (s.clock.phase !== 'summary') return null
  dispatch(s, { type: 'clock/nextDay' })
  return forecast(s)?.day ?? null
}

function play(seed: number, day: number): Taken | null {
  const s = createGame(seed)
  const bot = makeBot(PROFILES.careful, seed)
  while (s.clock.day < day) {
    playDay(s, bot)
    if (s.clock.phase !== 'summary') return null
    dispatch(s, { type: 'clock/nextDay' })
  }
  const lever = advice(s, setupOf(s))?.lever
  // The bot turns Fast on and off by its own money rule every tick, so a day with Fast taken is the same day: a lever
  // with Fast in it is not one this bot can play.
  if (!lever?.day || lever.ids.includes('fast')) return null
  const taken = nextDay(s, seed * 100 + day, lever)
  const not = nextDay(s, seed * 100 + day, null)
  if (!taken || !not) return null
  return { where: `seed ${seed} day ${day}: ${lever.id}`, said: lever.day, taken, not }
}

describe('the lever the bench names, taken', () => {
  let taken: Taken[] = []
  beforeAll(() => {
    taken = SEEDS.flatMap((seed) => BENCHES.map((day) => play(seed, day))).filter((t): t is Taken => t !== null)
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
