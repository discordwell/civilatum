// Chat's needs move no die: chat draws from the game's one random stream, so a line it leaves out because it does not
// hold (needs.ts) costs the dice it would have drawn said. The same runs, played once as they are and once with every
// line allowed, end with the same dice, the same money, the same fans and the same day: whatever chat says, the season
// plays out the same.
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BotProfile } from '../../bot'

type Sim = {
  bot: typeof import('../../bot')
  core: typeof import('../../core')
}

/** The sim's modules fresh: as they are, or with chat allowed every line (needs.ts holding for all). */
async function load(everyLine: boolean): Promise<Sim> {
  vi.resetModules()
  if (everyLine)
    vi.doMock('./needs', async (real) => ({
      ...(await real<typeof import('./needs')>()),
      canSay: () => true,
      sayable: (_s: unknown, pool: readonly string[]) => pool,
    }))
  else vi.doUnmock('./needs')
  return { bot: await import('../../bot'), core: await import('../../core') }
}

/** A run of `profile` on `seed` for `days` days, as the season script plays one; what the sim made of it. */
function run(sim: Sim, profile: keyof typeof sim.bot.PROFILES, seed: number, days: number) {
  const given: BotProfile = sim.bot.PROFILES[profile]
  const s = sim.core.createGame(seed)
  const bot = sim.bot.makeBot(given.mail || given.talk <= 0 ? given : { ...given, mail: 'answer' }, seed)
  for (let d = 0; d < days && (s.clock.phase === 'bench' || s.clock.phase === 'summary'); d++) sim.bot.playDay(s, bot)
  return {
    rng: s.rng,
    day: s.clock.day,
    phase: s.clock.phase,
    money: Math.round(s.money.balance),
    fans: Math.round(s.audience.fans),
    points: Math.round(s.build.points),
  }
}

afterEach(() => {
  vi.doUnmock('./needs')
  vi.resetModules()
})

describe("chat's needs", () => {
  // Regression (fix-busy-w3l-r1): a donation whose message did not hold could empty its topical list and skip a
  // chance, and a wave or an echo left out skipped its chatter's dice, so every later draw on the seed moved. Merged
  // with streamer/main 98307c1, the best player published Early on 20 of 24 seeds where it had on 24, and bot.test's
  // pace and engagement and levers.taken's second terminal failed. Best on seed 3703 published on day 7, not 6.
  it('move no die: a run ends the same whether chat may say every line or only those that hold', async () => {
    const runs = (sim: Sim) => [run(sim, 'best', 3703, 7), run(sim, 'keys', 3701, 3), run(sim, 'average', 3702, 2)]
    const played = runs(await load(false))
    const allowed = runs(await load(true))
    expect(played[0]!.phase, 'the best run publishes').toBe('won')
    for (let i = 0; i < played.length; i++) expect(played[i], `run ${i}`).toEqual(allowed[i])
  }, 120_000)
})
