// verify-screens-w3i-r3: a lever's "about day N" landed 3 to 5 days late, since the levers counted a second terminal as
// twice the desk while one pair of hands types both prompts (levers.ts deskPace), and a guest's day hid it (pace.ts).
// Careful and average players who buy nothing play to the benches of days 2-4; where the bench names a lever, the day
// is played with it and without, on three draws each, and the next bench's forecast is held against the day it said.
// Measured (fix-screens-w3i-r3): on these 55 benches the next bench reads 0.47 days later than the day said on the mean,
// 3.70 at a93e080; on seeds 1501-1540, benches of days 2-6 (bench.mts, one draw), 0.99 (careful 0.01, average 1.97),
// 4.19 at a93e080.
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { createGame, dispatch } from '../../sim/core'
import { advice, setupOf } from './levers'
import { mean, nextDay } from './taken.testkit'

describe('the day a lever says, for players who buy nothing', () => {
  interface Said {
    where: string
    said: number
    taken: number // the mean of the next bench's forecasts over the draws
    not: number
  }
  const PLAYERS: BotProfile[] = [PROFILES.careful, PROFILES.average].map((p) => ({ ...p, shop: undefined }))
  const SEEDS_SAID = Array.from({ length: 10 }, (_, i) => 1601 + i)
  const DAYS = [2, 3, 4]
  let said: Said[] = []
  beforeAll(() => {
    said = PLAYERS.flatMap((player) =>
      SEEDS_SAID.flatMap((seed): Said[] => {
        const s = createGame(seed)
        const bot = makeBot(player, seed)
        const out: Said[] = []
        for (;;) {
          const day = s.clock.day
          const lever = DAYS.includes(day) ? advice(s, setupOf(s))?.lever : null
          if (lever?.day && !lever.ids.includes('fast')) {
            const draws = [0, 1, 2].map((k) => seed * 100 + day + k * 1_000_000)
            const taken = draws.map((d) => nextDay(s, d, lever, player)?.day ?? null)
            const not = draws.map((d) => nextDay(s, d, null, player)?.day ?? null)
            if (!taken.includes(null) && !not.includes(null)) {
              const where = `${player.name} seed ${seed} day ${day}: ${lever.id}`
              out.push({ where, said: lever.day, taken: mean(taken as number[]), not: mean(not as number[]) })
            }
          }
          if (day >= DAYS[DAYS.length - 1]!) return out
          playDay(s, bot)
          if (s.clock.phase !== 'summary') return out
          dispatch(s, { type: 'clock/nextDay' })
        }
      }),
    )
  }, 600_000)

  it('comes sooner than the same day without it, on every bench', () => {
    expect(said.length).toBeGreaterThanOrEqual(20)
    for (const t of said) expect(t.taken, JSON.stringify(t)).toBeLessThan(t.not)
  })

  it('lands within a day and a half of the day it said, on the pool\'s mean', () => {
    const late = mean(said.map((t) => t.taken - t.said))
    expect(Math.abs(late), JSON.stringify(said)).toBeLessThanOrEqual(1.5)
  })
})
