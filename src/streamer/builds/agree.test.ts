import { expect, it } from 'vitest'
import { botInput } from './bot'
import { bugsOfTier, checkCase, checkTick, type Case, type Disagreement } from './agree'
import { step } from './engine'
import { startPlaytest } from './playtest'
import type { Tier } from './types'

// The check that the picture and the count agree (agree.ts), at a size the suite runs in a few seconds. For a verifier
// the command runs it over many seeds: npx tsx src/streamer/builds/agree.check.ts --seeds 1-8.

const TIERS: Tier[] = [1, 2, 3, 4, 5, 6]

// builds-open-defects round 3 was the fifth defect of one kind in three verification rounds: the picture showed a bug
// and the engine, which decides whether a report counts, did not count it for a stretch (fallThrough, cloudsFall twice,
// gatesShuffled, scoreNegative). The engine now counts from the camera, fog and boxes the scene draws.
const CASES: [string, Case, number][] = [
  ['the reported cloud on Last Exit (beta), seed 215', { tier: 5, seed: 215, bugs: ['cloudsFall'] }, 8],
  ['the reported cloud on Last Exit 1.0, seed 215', { tier: 6, seed: 215, bugs: ['cloudsFall'] }, 8],
  // verify-buildsfix-w3c-r1: a falling cloud behind the storm's ceiling, counted while nothing of it was drawn.
  ["a cloud behind the storm's ceiling on Last Exit (beta), seed 602", { tier: 5, seed: 602, bugs: ['cloudsFall'] }, 6],
  ["a cloud behind the storm's ceiling on Last Exit 1.0, seed 637", { tier: 6, seed: 637, bugs: ['cloudsFall'] }, 6],
  ...TIERS.map((tier): [string, Case, number] => [`tier ${tier} with all its bugs`, { tier, seed: 1, bugs: bugsOfTier(tier) }, 8]),
  ...TIERS.map((tier): [string, Case, number] => [`tier ${tier}, all bugs, a wild driver`, { tier, seed: 2, bugs: bugsOfTier(tier), driver: 'wild' }, 8]),
  // The desk's facecam over the cam corner, as the full game may lay it: nothing shown only under it counts.
  ...([2, 5, 6] as Tier[]).map((tier): [string, Case, number] => [`tier ${tier}, all bugs, the facecam over the cam corner`, { tier, seed: 3, bugs: bugsOfTier(tier), cover: { x: 362, y: 0, w: 228, h: 200 } }, 8]),
]

it.each(CASES)('the picture and the count agree on every tick: %s', (_name, c, secs) => {
  const rows: Disagreement[] = []
  checkCase(c, secs, (d) => rows.push(d))
  expect(rows.slice(0, 4)).toEqual([])
}, 120_000)

// The check is not blind: with the engine's sighting taken away at the reported moment, it names the cloud drawn and
// not counted.
it('the check reports a cloud the picture shows and the engine does not count', () => {
  const s = startPlaytest({ tier: 5, seed: 215, bugs: ['cloudsFall'] })
  for (let i = 0; i < 60 * 10 && s.t < 5.9; i++) step(s, botInput(s))
  expect(checkTick(s)).toEqual([])
  delete s.seen.cloudsFall
  expect(checkTick(s)).toEqual([expect.objectContaining({ bug: 'cloudsFall', kind: 'drawn' })])
})

// Nor blind the other way: the check draws everything in front of a thing, so a cloud the storm's ceiling hides is not
// drawn, and an engine that counted it would be told.
it("the check reports a cloud the engine counts and the storm's ceiling hides", () => {
  const s = startPlaytest({ tier: 5, seed: 602, bugs: ['cloudsFall'] })
  for (let i = 0; i < 60 * 10 && s.t < 2.6; i++) step(s, botInput(s))
  expect(s.clouds.some((c) => c.state === 'falling')).toBe(true)
  expect(checkTick(s)).toEqual([])
  s.seen.cloudsFall = { first: s.t, until: s.t, tick: s.tick, episodes: 1, at: [0, 0, 0] }
  expect(checkTick(s)).toEqual([expect.objectContaining({ bug: 'cloudsFall', kind: 'counted' })])
})
