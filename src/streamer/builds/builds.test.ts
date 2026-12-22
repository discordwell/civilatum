// The seven builds share one engine, one course maker and one scene: a change made for one build plays in all of them.
import { expect, it } from 'vitest'
import { checkCase } from './agree'
import { BUG_IDS } from './bugs'
import { keyDriver } from './keyDriver'
import { BUILDS, TIERS } from './ladder'
import { playtestReport } from './playtest'
import { allFinite, play } from './testkit'
import type { Tier } from './types'

const tiers = TIERS.map((t) => t.tier).filter((t): t is Tier => t > 0) // the first has no car yet

// A feature is stamped only by a playtest that reaches the goal, and a run is published only with every stamp.
it.each(tiers)('a person on the keyboard can reach the goal of build %i and stamp all it has', (tier) => {
  for (const seed of [2, 3]) {
    const r = playtestReport(play(tier, [], 240, keyDriver({ seed }), { seed }))
    expect({ seed, goal: r.goalReached, stamped: r.stamped.length }).toEqual({
      seed,
      goal: true,
      stamped: BUILDS[TIERS[tier]!.build].features.length,
    })
  }
}, 60_000)

it.each(tiers)('build %i with every bug on at once still ends, with no NaN, for a script playing it', (tier) => {
  const s = play(tier, BUG_IDS, 240)
  expect([s.phase, allFinite(s)]).toEqual(['over', true])
}, 60_000)

// The engine files a report only for a bug it counts as on screen; the scene and the HUD draw it. The whole check, over
// every bug and many seeds: npx tsx src/streamer/builds/agree.check.ts
it('a bug the picture shows is one the engine counts when the player reports it', () => {
  const wrong: string[] = []
  // The four that went wrong before.
  for (const bug of ['cloudsFall', 'fallThrough', 'gatesShuffled', 'scoreNegative'] as const)
    checkCase({ tier: 6, seed: 215, bugs: [bug] }, 10, (d) => {
      wrong.push(`${bug} ${d.kind} at tick ${d.tick}: ${d.why}`)
    })
  expect(wrong.slice(0, 4)).toEqual([])
}, 120_000)
