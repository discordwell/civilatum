// The pace forecast against where a run really ends up: three bots play whole runs to the day they publish (the best
// player, a keyboard player who codes well, the average player), and each night's forecast is held against that day. A
// run that publishes on time with days to spare is never told it is Late, and over each profile's pool of seeds the
// forecast lands near the publish day on most nights. Whole runs, so this file takes a minute and a half.
import { beforeAll, describe, expect, it } from 'vitest'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { BotProfile } from '../../sim/bot'
import { createGame } from '../../sim/core'
import { CLOCK } from '../../sim/systems/clock'
import { forecast } from './pace'

/**
 * The pools: the best player's seasons are short and its forecast within a day, so a few seeds do; the average player's
 * are the longest and the noisiest (verify-teach-w3g-r2: the test played only these, where three profiles were asked).
 */
const POOLS: { profile: BotProfile; seeds: number[] }[] = [
  { profile: PROFILES.best, seeds: [1, 2, 3, 4] },
  { profile: PROFILES.keys, seeds: [1, 2, 3, 4] },
  { profile: PROFILES.average, seeds: [1, 2, 3, 4, 5, 6] },
]
/** A run that publishes this many days before Late is on pace: no night may tell it Late. */
const SPARE = 3
/** A bound for the test, not the game's: nothing ends a run but publishing (user, 2026-12-19). */
const LONGEST = 40
/** From this night on the forecast has two days behind it, a sample of the run's pace. */
const FROM_NIGHT = 3

interface Season {
  seed: number
  published: number | null
  nights: { day: number; forecast: number | null }[] // each night summary's forecast
}

function season(profile: BotProfile, seed: number): Season {
  const s = createGame(seed)
  const bot = makeBot(profile, seed)
  const nights: Season['nights'] = []
  const more = (): boolean =>
    s.clock.phase === 'bench' || (s.clock.phase === 'summary' && s.clock.day < LONGEST)
  while (more()) {
    playDay(s, bot)
    if (s.clock.phase !== 'summary') break
    nights.push({ day: s.clock.day, forecast: forecast(s)?.day ?? null })
  }
  return { seed, published: s.clock.phase === 'won' ? s.clock.day : null, nights }
}

/** Each night's forecast from FROM_NIGHT, less the day the run published; a run that never publishes has none. */
const errors = (runs: Season[]): number[] =>
  runs.flatMap((r) =>
    r.published === null
      ? []
      : r.nights.filter((n) => n.day >= FROM_NIGHT).map((n) => (n.forecast ?? 99) - r.published!),
  )

describe.each(POOLS)('the pace forecast over whole seasons of the $profile.name bot', ({ profile, seeds }) => {
  let runs: Season[] = []
  beforeAll(() => {
    runs = seeds.map((seed) => season(profile, seed))
  }, 300_000)

  // verify-teach-w3g-r1: read from the last day alone, the forecast swung 3 to 9 days from night 3 on; on average seed
  // 6 the fifth night said "day 23" to a run that published on day 14, and the bench offered a lever.
  it('never tells a run that publishes on time with days to spare that it is Late', () => {
    expect(runs.every((r) => r.published !== null), `a ${profile.name} run did not publish by day ${LONGEST}`).toBe(true)
    const onPace = runs.filter((r) => r.published! < CLOCK.lateFrom - SPARE)
    for (const r of onPace)
      for (const n of r.nights.filter((x) => x.day >= FROM_NIGHT)) {
        const where = `seed ${r.seed} night ${n.day}, published on day ${r.published}`
        expect(n.forecast, where).not.toBeNull()
        expect(n.forecast!, where).toBeLessThan(CLOCK.lateFrom)
      }
  })

  // Measured on teach (fix-teach-w3g-r2, seeds 1-8 and 9-16): the nights from the third average -0.1 to +0.5 days late
  // for each profile, and 89% to 100% of them land within 2 days. A night can still run 3 to 5 days late when the
  // player speeds up after it (a cap rung bought, a guest), which no forecast can know. Since money binds (the unit
  // money, fix-money-w3g-r2) the average player builds slowly while money holds it and speeds up as its rungs and
  // guests come, so its early nights run 2 to 4 days late: 69% and 71% of its nights within 2 days on this pool, the
  // other two profiles as before. Its bar is 60%, the others' 80%.
  it('lands, over the pool, within a day or two of the day the run publishes on most nights', () => {
    const err = errors(runs)
    expect(err.length).toBeGreaterThan(seeds.length)
    const mean = err.reduce((a, b) => a + b, 0) / err.length
    expect(mean).toBeGreaterThan(-1.5)
    expect(mean).toBeLessThan(2)
    const bar = profile === PROFILES.average ? 0.6 : 0.8
    expect(err.filter((e) => Math.abs(e) <= 2).length / err.length).toBeGreaterThanOrEqual(bar)
  })
})
