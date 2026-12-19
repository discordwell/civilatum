// The lever the bench names under a Late forecast is true when taken (the brief, 2026-12-19: "What it names must be
// true when taken: play a day with it and the forecast moves as said"). Careful players play to a bench whose advice
// names a lever they can afford; each takes it, plays the day, and the next bench's forecast is held against the day
// the lever said. On every seed the forecast comes sooner; over the pool it lands near the day said.
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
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
  before: number // the bench's forecast
  said: number // the day the lever said
  after: number // the next bench's forecast, the lever taken and a day played with it
}

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
const BENCHES = [3, 4, 5] // the bench of this day, after its stream days

function play(seed: number, day: number): Taken | null {
  const s = createGame(seed)
  const bot = makeBot(PROFILES.careful, seed)
  while (s.clock.day < day) {
    playDay(s, bot)
    if (s.clock.phase !== 'summary') return null
    dispatch(s, { type: 'clock/nextDay' })
  }
  const before = forecast(s)
  const lever = advice(s, setupOf(s))?.lever
  if (!before?.day || !lever?.day) return null
  take(s, lever)
  playDay(s, bot)
  if (s.clock.phase !== 'summary') return null
  dispatch(s, { type: 'clock/nextDay' })
  const after = forecast(s)?.day
  if (!after) return null
  return { where: `seed ${seed} day ${day}: ${lever.id}`, before: before.day, said: lever.day, after }
}

describe('the lever the bench names, taken', () => {
  let taken: Taken[] = []
  beforeAll(() => {
    taken = SEEDS.flatMap((seed) => BENCHES.map((day) => play(seed, day))).filter((t): t is Taken => t !== null)
  }, 300_000)

  it('brings the forecast sooner on every seed', () => {
    expect(taken.length).toBeGreaterThanOrEqual(6)
    for (const t of taken) expect(t.after, `${t.where}, ${JSON.stringify(t)}`).toBeLessThan(t.before)
  })

  // Measured (build-screens-w3i): 9 benches of 36 named a lever, all a second terminal; each forecast came 1 to 12 days
  // sooner, and the next bench read 0.7 days later than the day said, on the mean.
  it('lands near the day it said, over the pool', () => {
    const mean = taken.reduce((a, t) => a + (t.after - t.said), 0) / taken.length
    expect(Math.abs(mean)).toBeLessThanOrEqual(2.5)
  })
})
