// The pace forecast against where a run really ends up: the average bot plays whole seasons, and each night's forecast
// is held against the day it publishes. A player on pace is never told the run is past the season, and over a pool of
// seeds the forecast lands near the publish day. Seasons, so this file takes a minute.
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { createGame } from '../../sim/core'
import { CLOCK } from '../../sim/systems/clock'
import { forecast } from './pace'

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
/** A run with this many days to spare is on pace: no night may tell it the season is lost. */
const SPARE = 3
/** From this night on the forecast has two days behind it, a sample of the run's pace. */
const FROM_NIGHT = 3

interface Season {
  seed: number
  published: number | null
  nights: { day: number; forecast: number | null }[] // each night summary's forecast
}

function season(seed: number): Season {
  const s = createGame(seed)
  const bot = makeBot(PROFILES.average, seed)
  const nights: Season['nights'] = []
  const more = (): boolean =>
    s.clock.phase === 'bench' || (s.clock.phase === 'summary' && s.clock.day < CLOCK.lastDay)
  while (more()) {
    playDay(s, bot)
    if (s.clock.phase !== 'summary') break
    nights.push({ day: s.clock.day, forecast: forecast(s)?.day ?? null })
  }
  return { seed, published: s.clock.phase === 'won' ? s.clock.day : null, nights }
}

describe('the pace forecast over whole seasons of the average bot', () => {
  let runs: Season[] = []
  beforeAll(() => {
    runs = SEEDS.map(season)
  }, 300_000)

  // verify-teach-w3g-r1: read from the last day alone, the forecast swung 3 to 9 days from night 3 on; on seed 6 the
  // fifth night said "day 23, past the season" to a run that published on day 14, and the bench offered it a lever.
  it('never tells a run that publishes with days to spare that it is past the season', () => {
    const onPace = runs.filter((r) => r.published !== null && r.published <= CLOCK.lastDay - SPARE)
    expect(onPace.length, 'the average bot no longer publishes with days to spare: pick a profile that does')
      .toBeGreaterThan(0)
    for (const r of onPace)
      for (const n of r.nights.filter((x) => x.day >= FROM_NIGHT)) {
        const where = `seed ${r.seed} night ${n.day}, published on day ${r.published}`
        expect(n.forecast, where).not.toBeNull()
        expect(n.forecast!, where).toBeLessThanOrEqual(CLOCK.lastDay)
      }
  })

  // Over 8 seeds on teach (fix-teach-w3g-r1) the nights from the third averaged 0.5 days late (each seed's mean -0.1
  // to +1.2); a night can run up to 5 days late when the player speeds up after it, which no forecast can know.
  it('lands, over the pool, within a day or two of the day the run publishes', () => {
    const err = runs.flatMap((r) => {
      const from = r.nights.filter((n) => n.day >= FROM_NIGHT)
      return r.published === null ? [] : from.map((n) => (n.forecast ?? 99) - r.published!)
    })
    expect(err.length).toBeGreaterThan(SEEDS.length)
    const mean = err.reduce((a, b) => a + b, 0) / err.length
    expect(mean).toBeGreaterThan(-1.5)
    expect(mean).toBeLessThan(2)
  })
})
