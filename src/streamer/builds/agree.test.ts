import { expect, it } from 'vitest'
import { botInput } from './bot'
import { checkCase, checkTick, type Case, type Disagreement, type Excused } from './agree'
import { step } from './engine'
import { startPlaytest } from './playtest'

// The check that the picture and the count agree (agree.ts): the suite runs the reported cases, in a few seconds. The
// heavy part (every bug of every build, alone, together, under a wild driver, over many seeds, with the facecam or at
// another window size) is the check script's: npx tsx src/streamer/builds/agree.check.ts --seeds 1-8
// [--cover 362,0,228,200] [--size 840x535]. What a cover hides is bugs.test's.

// builds-open-defects round 3 was the fifth defect of one kind in three verification rounds: the picture showed a bug
// and the engine, which decides whether a report counts, did not count it for a stretch (fallThrough, cloudsFall twice,
// gatesShuffled, scoreNegative). The engine now counts from the camera, fog and boxes the scene draws.
const CASES: [string, Case, number][] = [
  ['the reported cloud on Last Exit (beta), seed 215', { tier: 5, seed: 215, bugs: ['cloudsFall'] }, 5.5],
  ['the reported cloud on Last Exit 1.0, seed 215', { tier: 6, seed: 215, bugs: ['cloudsFall'] }, 5.5],
  // verify-buildsfix-w3c-r1: a falling cloud behind the storm's ceiling, counted while nothing of it was drawn.
  ["a cloud behind the storm's ceiling on Last Exit (beta), seed 602", { tier: 5, seed: 602, bugs: ['cloudsFall'] }, 4],
  ["a cloud behind the storm's ceiling on Last Exit 1.0, seed 637", { tier: 6, seed: 637, bugs: ['cloudsFall'] }, 4],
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
  // Plain in the picture from 4.5 s to 5.7 s; after that the storm's ceiling crosses it and it is only faint.
  for (let i = 0; i < 60 * 10 && s.t < 5.5; i++) step(s, botInput(s))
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

// builds-open-defects: on fresh seeds the check failed on 12 one-tick flags in 9.75 million ticks (a cloud passing
// through the camera, a sliver of the 8x car). The one-tick rule (agree.ts): a disagreement on one tick alone passes
// when B's answer on it is the one the picture supports, and the check works that out. Here the engine is made to slip.
it('the one-tick rule: passes a tick B answers right, fails two running, and fails one where B is wrong', () => {
  const rows: Disagreement[] = []
  const excused: Excused[] = []
  // The engine slips. The cloud of seed 215 is plain in the picture from tick 300 (5 s).
  checkCase({ tier: 5, seed: 215, bugs: ['cloudsFall'] }, 5, (d) => rows.push(d), {
    excused: (d) => excused.push(d),
    meddle: (s) => {
      // Counted before the picture ever showed it: B would file what nobody saw.
      if (s.tick === 120) s.seen.cloudsFall = { first: s.t, until: s.t, tick: s.tick, episodes: 1, at: [0, 0, 0] }
      // Forgotten mid-sighting for one tick, then for two running.
      if ([306, 316, 317].includes(s.tick) && s.seen.cloudsFall) s.seen.cloudsFall.until = s.t - 1
    },
  })
  expect(rows.map((d) => [d.tick, d.kind])).toEqual([
    [120, 'counted'],
    [316, 'drawn'],
    [317, 'drawn'],
  ])
  // One tick mid-sighting: B still files the cloud the engine counted a moment before, which the picture showed.
  expect(excused).toEqual([expect.objectContaining({ bug: 'cloudsFall', kind: 'drawn', tick: 306, b: expect.stringMatching(/^B files it/) })])
})
