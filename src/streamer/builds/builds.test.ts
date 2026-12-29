// The car prototypes share one engine, one course maker and one scene, and the mouse stands behind the same door as they
// do: a change made for one build plays in the others.
import { expect, it } from 'vitest'
import { checkCase } from './agree'
import { BUG_IDS } from './bugs'
import { keyDriver } from './keyDriver'
import { BUILDS, TIERS, buildOfTier, isMouse } from './ladder'
import { isClimb, longestTest, playtestReport, quit, startPlaytest, stepAlone } from './playtest'
import { allFinite, play } from './testkit'
import type { CarBuild } from './types'

const cars: CarBuild[] = ['trailWest', 'carGame', 'coneRally', 'flipLot', 'lastExit']
const mice = TIERS.map((t) => t.tier).filter((t) => isMouse(buildOfTier(t)))

// A feature is stamped only by a playtest that reaches the goal, and a run is published only with every stamp.
it.each(cars)('a person on the keyboard can reach the goal of %s and stamp all it has', (build) => {
  for (const seed of [2, 3]) {
    const r = playtestReport(play(build, [], 240, keyDriver({ seed }), { seed }))
    expect({ seed, goal: r.goalReached, stamped: r.stamped.length }).toEqual({
      seed,
      goal: true,
      stamped: BUILDS[build].features.length,
    })
  }
}, 60_000)

it.each(cars)('%s with every bug on at once still ends, with no NaN, for a script playing it', (build) => {
  const s = play(build, BUG_IDS, 240)
  expect([s.phase, allFinite(s)]).toEqual(['over', true])
}, 60_000)

// The toy is somebody else's to change: a run is published only through its goal, and every playtest must end.
it.each(mice)("the mouse's build of tier %i can be stamped whole, and ends with every bug on at once", (tier) => {
  const run = (bugs: typeof BUG_IDS) => {
    const s = startPlaytest({ tier, seed: 3, bugs })
    for (let i = 0; i < 60 * (longestTest(tier) + 10) && s.phase !== 'over'; i++) stepAlone(s, true)
    return s
  }
  expect(playtestReport(run([])).stamped).toEqual(buildOfTier(tier).features)
  const broken = run(BUG_IDS)
  expect([broken.phase, allFinite(broken)]).toEqual(['over', true])
  expect(Object.keys(broken.seen).length).toBeGreaterThan(0)
})

// Esc in the pause ended the playtest, and a lit Resume that did nothing stood beside its report (2026-12-28).
it('a playtest that is over has no menu up', () => {
  const tier = BUILDS.bigCheese.tier
  for (const kind of ['title', 'pause'] as const) {
    const s = startPlaytest({ tier, seed: 3, bugs: ['pauseSoftlock'] })
    if (!isClimb(s)) throw new Error('not the mouse')
    s.roll.menu = { kind, age: 0, pick: 0 }
    quit(s)
    expect([s.phase, s.roll.menu]).toEqual(['over', null])
  }
  // The pause with no way out ends with the cap.
  const s = startPlaytest({ tier, seed: 3, bugs: ['pauseSoftlock'] })
  for (let i = 0; i < 60 * (longestTest(tier) + 10) && s.phase !== 'over'; i++) stepAlone(s, true)
  expect([s.phase, s.endReason, isClimb(s) && s.roll.menu]).toEqual(['over', 'time', null])
})

// The engine files a report only for a bug it counts as on screen; the scene and the HUD draw it. The whole check, over
// every bug and many seeds: npx tsx src/streamer/builds/agree.check.ts
it('a bug the picture shows is one the engine counts when the player reports it', () => {
  const wrong: string[] = []
  // The four that went wrong before.
  for (const bug of ['cloudsFall', 'fallThrough', 'gatesShuffled', 'scoreNegative'] as const)
    checkCase({ tier: BUILDS.lastExit.tier, seed: 215, bugs: [bug] }, 10, (d) => {
      wrong.push(`${bug} ${d.kind} at tick ${d.tick}: ${d.why}`)
    })
  expect(wrong.slice(0, 4)).toEqual([])
}, 120_000)
