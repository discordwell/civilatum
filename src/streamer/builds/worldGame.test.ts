// The door is where three parts meet that change without each other: a game of the open world, the stream's playtest, and
// the save. Played with a little game of the tests' own (worldGame.testkit.ts) in the place of Cone Rally.
import { afterAll, beforeAll, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../sim/core'
import { buildTo, playtestInput, unstamped } from '../sim/systems/build'
import type { GameState } from '../sim/types'
import { buildNow } from '../world'
import { create, say, step as tick } from '../world/ride'
import type { Actor } from '../world/types'
import { BUILDS, ENGINE, MOUSE_FEATURES, buildOfTier } from './ladder'
import { botPlaytest, botWantsReport, playtestReport, reportBug, wordsReport } from './playtest'
import type { PlaytestInput, WorldTest } from './types'
import { botWorld, createWorldTest, packed, savedTest, stepWorldTest, takeUp, type Loaded } from './worldGame'
import { cones } from './worldGame.testkit'

const cfg = BUILDS.coneRally
const was = ENGINE.coneRally
const g: Loaded = { game: cones, w: buildNow(cones.map), create, step: tick }
beforeAll(() => {
  ENGINE.coneRally = 'world'
})
afterAll(() => {
  ENGINE.coneRally = was
})

const begin = (o: Partial<PlaytestInput> = {}): WorldTest => createWorldTest(cfg, { tier: 3, seed: 5, bugs: [], ...o }, g)
/** The autopilot plays on, for so many seconds or to the end. */
function playOn(s: WorldTest, sec = Infinity, notices = false): WorldTest {
  for (let i = 0; i < sec * 60 && s.phase !== 'over'; i++) {
    if (notices && botWantsReport(s)) reportBug(s)
    stepWorldTest(s, g, botWorld(s, g), true)
  }
  return s
}

/** Saved, and there again after a reload. */
function reloaded(s: WorldTest, o: Partial<PlaytestInput> = {}, now = g): WorldTest {
  const input = { tier: 3, seed: 5, bugs: [], ...o } as PlaytestInput
  const back = savedTest(JSON.parse(JSON.stringify(packed(s))), cfg, input)
  if (!back) throw new Error('not known again')
  return takeUp(back, cfg, input, now)
}

/** The stream, with his Cone Rally built and on it, and a playtest of it running. */
function testing(): GameState {
  const s = createGame(3)
  dispatch(s, { type: 'clock/skipTutorial' })
  buildTo(s, 1_990)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/air', pane: 'roblox', zone: 'fill' })
  dispatch(s, { type: 'build/playtest' })
  return s
}

it('a goal stamps what stayed whole, counts as a round, and the next round is another one, with what the game remembers', () => {
  const s = testing()
  const input = playtestInput(s, s.build.playtest!)
  const drive = playOn(createWorldTest(cfg, input, g))
  for (const moment of drive.moments) dispatch(s, { type: 'build/moment', moment })
  dispatch(s, { type: 'build/report', report: playtestReport(drive) })
  expect(s.build.lastTest).toMatchObject({ goalReached: true, progress: { have: 3, need: 3, unit: 'cones' } })
  expect(s.build.lastTest!.stamped.length).toBeGreaterThan(0)
  dispatch(s, { type: 'build/playtest' })
  const next = createWorldTest(cfg, playtestInput(s, s.build.playtest!), g)
  expect((next.world.game as { best: number }).best).toBeGreaterThan(5)
  expect(playtestReport(playOn(next)).progress.need).toBe(4)
})

it('a bug is found by B and by its name while the picture shows it, and one that keeps the goal away leaves Esc', () => {
  const s = begin({ bugs: ['hornStuck', 'gatesShuffled', 'wheelsOff'] })
  playOn(s, 3)
  expect(wordsReport(s, ['WHY', 'is', 'it', 'honking'])).toEqual(['hornStuck'])
  playOn(s, Infinity, true)
  const r = playtestReport(s)
  expect(r.bugs).toEqual([
    { id: 'wheelsOff', sightings: 0, found: false }, // this game has no wheels to lose
    { id: 'hornStuck', sightings: 1, found: true },
    { id: 'gatesShuffled', sightings: 1, found: true },
  ])
  expect([r.goalReached, r.endReason, r.stamped]).toEqual([false, 'time', []]) // the autopilot gives up
})

it('nobody who plays is out of time, however long, and what is saved of it stays small', () => {
  const s = begin()
  const eventful: Loaded = { ...g, step: (w, x, i) => {
    g.step(w, x, i)
    if (x.tick % 60 > 0) return
    x.moments.push({ tick: x.tick, kind: 'save', weight: 2, at: [0, 0, 0], power: 1 })
    x.moments.splice(0, x.moments.length - 60) // as the engine keeps them
  } }
  for (let i = 0; i < 60 * 60 * 10; i++) stepWorldTest(s, eventful, { drive: 1, lean: 1 }, false) // over and over
  expect([s.phase, s.forgot > 0, s.falls > 30]).toEqual(['drive', true, true])
  expect(JSON.stringify(packed(s)).length).toBeLessThan(40_000)
})

it('a saved playtest goes on after a reload as it would have', () => {
  const s = playOn(begin({ level: 2, hats: ['cone'] }), 6)
  const back = reloaded(s, { level: 2 })
  const [a, b] = [playOn(s, 5).world, playOn(back, 5).world]
  expect(b.found).toEqual(['cone'])
  expect(Math.hypot(a.ride.at[0] - b.ride.at[0], a.ride.at[2] - b.ride.at[2])).toBeLessThan(0.05)
})

// Forty minutes of new code made a black window of a playtest that was running, and no reload helped (2026-12-29).
it('a playtest an older version saved goes on where it was, and whatever that version did not know of begins as new', () => {
  const bird: Actor<{ wing: number; pushes?: number[] }> = {
    id: 'bird', at: [0, 0, 0],
    begin: () => ({ wing: 0, pushes: [] }),
    step: (me) => void me.wing++,
    draw: () => {},
  }
  const now: Loaded = { ...g, w: { ...g.w, actors: [bird as Actor] } }
  const s = begin()
  for (let i = 0; i < 300; i++) stepWorldTest(s, now, { drive: 1 }, false)
  delete (s as Partial<WorldTest>).memory
  delete (s.world.game as { pad?: unknown }).pad
  delete (s.world.cast.bird as { pushes?: number[] }).pushes
  const back = reloaded(s, {}, now)
  expect([back.tick, back.world.tick, back.memory]).toEqual([300, 300, ''])
  expect([(back.world.game as { pad: unknown }).pad, back.world.cast.bird]).toEqual([[0, 0, 0], { wing: 300, pushes: [] }])
})

it('one whose world does not play any more begins anew, and keeps what the stream knows of it', () => {
  const s = playOn(begin({ hats: ['cone'], bugs: ['hornStuck'] }), 4, true)
  s.world.game = { cones: 'three' }
  const back = reloaded(s, { bugs: ['hornStuck'] })
  expect([back.tick, back.found, back.world.tick, back.world.found]).toEqual([240, ['hornStuck'], 0, ['cone']])
  expect(playOn(back).goalReached).toBe(true)
})

it('a season gets a likely playtest of it, the same for the same seed, that the stream takes as it takes a real one', () => {
  const s = testing()
  const { tier, seed } = s.build.playtest!
  const report = botPlaytest({ tier, seed, bugs: ['hornStuck'] })
  expect(botPlaytest({ tier, seed, bugs: ['hornStuck'] })).toEqual(report)
  for (const moment of report.moments) dispatch(s, { type: 'build/moment', moment })
  dispatch(s, { type: 'build/report', report })
  step(s)
  expect([s.build.playtest, s.build.lastTest!.ended]).toEqual([null, 'goal'])
})

it('midnight takes nothing of the island away: his hats, and where he last arrived, which a goal gives up', () => {
  const s = testing()
  buildTo(s, 10_000)
  dispatch(s, { type: 'build/playtest' })
  const { tier } = s.build.playtest!
  const drive = createWorldTest(buildOfTier(tier), playtestInput(s, s.build.playtest!), g)
  let there = drive.world.safe
  const finds: Loaded = { ...g, step: (w, x, i) => {
    g.step(w, x, i)
    if (x.tick === 50) say(x, 'hat', 3, x.ride.at, 1, 'fish')
    if (x.tick === 90) say(x, 'place', 3, (there = x.safe).at, 1, 'coast')
  } }
  for (let i = 0; i < 120; i++) stepWorldTest(drive, finds, { drive: 1 }, false)
  for (const moment of drive.moments) dispatch(s, { type: 'build/moment', moment })
  dispatch(s, { type: 'clock/endStream' })
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'build/playtest' })
  const input = playtestInput(s, s.build.playtest!)
  expect([input.hats, input.at]).toEqual([['fish'], there])
  dispatch(s, { type: 'build/report', report: playtestReport(playOn(createWorldTest(buildOfTier(tier), { ...input, at: null }, g))) })
  expect([s.build.hats, s.build.stood]).toEqual([['fish'], null])
})

// A newcomer played the last game for a day and a half: only the button on the top counted, and each Esc and each midnight put them back at its foot (2026-12-29).
it('on the island each place he gets to tests something at once, and Esc keeps it; the last of all is for the top', () => {
  const s = testing()
  buildTo(s, 10_000)
  const plays = (marks: number): void => {
    dispatch(s, { type: 'build/playtest' })
    const { tier } = s.build.playtest!
    const drive = createWorldTest(buildOfTier(tier), playtestInput(s, s.build.playtest!), { ...g, game: { ...cones, marks: (_, x) => Math.min(marks, Math.floor(x.tick / 40)) } })
    const there: Loaded = { ...g, game: { ...cones, marks: (_, x) => Math.min(marks, Math.floor(x.tick / 40)) } }
    for (let i = 0; i < 40 * marks + 10; i++) stepWorldTest(drive, there, {}, false)
    for (const moment of drive.moments) dispatch(s, { type: 'build/moment', moment })
    for (let i = 0; i < 40; i++) step(s)
  }
  plays(3)
  expect(s.build.playtest!.passed!.length).toBe(3)
  expect(unstamped(s).length).toBe(MOUSE_FEATURES.length - 3)
  dispatch(s, { type: 'build/report', report: { ...playtestReport(begin()), tier: s.build.playtest!.tier } })
  expect(s.build.lastTest!.stamped.length).toBe(3)
  plays(12)
  expect(unstamped(s).length).toBe(1)
})
