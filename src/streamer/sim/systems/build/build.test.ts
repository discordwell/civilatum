import { describe, expect, it } from 'vitest'
import { BUGS, FEATURES, FEATURE_IDS, botInput, botPlaytest, playtestReport, startPlaytest, step } from '../../../builds'
import type { BugId, FeatureId, PlaytestReport } from '../../../builds'
import { testClock } from '../../../builds/hudText'
import { afterPacking } from '../../../builds/testkit'
import { act, goLive, newGame, playSec } from '../../testkit'
import type { GameEvent, GameState } from '../../types'
import { drainOutbox } from '../../core'
import { resuggest } from '../agents/jobs'
import { windowOf } from '../desk'
import {
  BUGS_OF,
  TOTAL_POINTS,
  addBug,
  buildTo,
  bugsOf,
  featureOpen,
  fixKnown,
  landPoints,
  openFeatures,
  playtestInput,
  publishable,
  setBugs,
  stamp,
  testFeature,
  unfixedBugs,
  unstamped,
} from '.'

const events = (s: GameState): GameEvent[] => drainOutbox(s)

/** Play the build's current tier headless with the builds' own autopilot, and hand the sim its report. */
function playtest(s: GameState, edit?: (r: PlaytestReport) => void): PlaytestReport {
  act(s, { type: 'build/playtest' })
  const pt = s.build.playtest!
  const report = botPlaytest({ tier: pt.tier, seed: pt.seed, bugs: pt.bugs })
  edit?.(report)
  act(s, { type: 'build/report', report })
  return report
}

describe('build points', () => {
  it('fill the first band, then open the next when it is half built (harness.md 2)', () => {
    const s = newGame()
    expect(openFeatures(s)).toEqual(['car'])
    landPoints(s, 'car', 149, 0.6)
    expect(featureOpen(s, 'track')).toBe(false)
    landPoints(s, 'car', 1, 0.6)
    expect(openFeatures(s)).toEqual(['car', 'track', 'blockyWorld'])
  })

  it('spill past a finished feature into the next open one of its department, else the next open one', () => {
    const s = newGame()
    buildTo(s, 1000) // car, track and blockyWorld done: tier 2 opens ramps (Island) and tricks (Functionality)
    landPoints(s, 'ramps', 690, 0.6)
    const out = landPoints(s, 'ramps', 50, 0.6)
    expect(out).toEqual([
      { feature: 'ramps', points: 10 },
      { feature: 'tricks', points: 40 },
    ])
    expect(s.build.points).toBe(1740)
  })

  it('reach a tier: a new build, a tier moment, and the Roblox window shows it', () => {
    const s = newGame()
    goLive(s)
    expect(windowOf(s.desk, 'roblox')).toBeUndefined()
    landPoints(s, 'car', 300, 0.6)
    const ev = playSec(s, 0.1) // events raised between ticks reach the UI when the tick ends
    expect(s.build.tier).toBe(1)
    expect(s.audience.inputs.tier).toBe(1)
    expect(windowOf(s.desk, 'roblox')).toBeDefined()
    expect(ev).toContainEqual({ type: 'build/tier', tier: 1 })
    expect(ev.some((e) => e.type === 'audience/moment' && e.kind === 'tier')).toBe(true)
  })

  it('stop at 10,000: the project cannot be built past its last tier', () => {
    const s = newGame()
    buildTo(s, TOTAL_POINTS - 10)
    landPoints(s, 'menus', 500, 0.6)
    expect(s.build.points).toBe(TOTAL_POINTS)
    expect(s.build.tier).toBe(6)
  })
})

describe('named bugs (builds.md 2.4)', () => {
  it('a feature gets one of its own named bugs of the kind rolled, while it has one left', () => {
    const s = newGame()
    const bug = addBug(s, 'car', 'logic')!
    expect(BUGS[bug]).toMatchObject({ feature: 'car', kind: 'logic' })
    expect(s.build.bugs[bug]).toBe('hidden')
  })

  it('a feature with every bug on gets no worse; one with fixed bugs gets one back', () => {
    const s = newGame()
    for (const b of BUGS_OF.supplies) setBugs(s, [b], 'hidden')
    expect(addBug(s, 'supplies', 'feel')).toBeNull()
    setBugs(s, BUGS_OF.supplies, 'fixed')
    const back = addBug(s, 'supplies', 'logic')
    expect(back).toBe('fuelBackwards')
    expect(s.build.back).toContain('fuelBackwards')
  })

  it('a Tester finds hidden logic bugs only; feel bugs wait for a playtest', () => {
    const s = newGame()
    setBugs(s, ['hornStuck', 'steerInverted', 'wheelsOff', 'cameraStuck'], 'hidden')
    const found = testFeature(s, 'car', 1)
    expect(found.sort()).toEqual(['hornStuck', 'steerInverted'])
    expect(bugsOf(s, 'car', 'known').sort()).toEqual(['hornStuck', 'steerInverted'])
    expect(bugsOf(s, 'car', 'hidden').sort()).toEqual(['cameraStuck', 'wheelsOff'])
  })

  it('fixes hold nine times in ten; the rest come back hidden', () => {
    let held = 0
    let back = 0
    for (let seed = 1; seed <= 400; seed++) {
      const s = newGame(seed)
      setBugs(s, ['hornStuck'], 'known')
      const r = fixKnown(s, 'car')
      held += r.fixed.length
      back += r.back.length
      expect(s.build.bugs.hornStuck).toBe(r.back.length > 0 ? 'hidden' : 'fixed')
    }
    expect(held + back).toBe(400)
    expect(back / 400).toBeGreaterThan(0.05)
    expect(back / 400).toBeLessThan(0.15)
  })
})

describe('a playtest', () => {
  it('runs the current tier with exactly the unfixed bugs its build can show', () => {
    const s = newGame()
    buildTo(s, 1000)
    setBugs(s, ['hornStuck', 'iceRoad'], 'hidden')
    setBugs(s, ['steerInverted'], 'known')
    setBugs(s, ['wheelsOff'], 'fixed')
    setBugs(s, ['bounceDoubles'], 'hidden') // ramps: not in Cone Rally yet
    goLive(s)
    act(s, { type: 'build/playtest' })
    expect(s.build.playtest).toMatchObject({ tier: 2 })
    expect([...s.build.playtest!.bugs].sort()).toEqual(['hornStuck', 'iceRoad', 'steerInverted'])
    expect(s.audience.inputs.playtesting).toBe(true)
    expect(events(s)).toContainEqual(expect.objectContaining({ type: 'build/playtest', tier: 2 }))
  })

  it('files the bugs the player reported, and stamps only finished features with nothing known', () => {
    const s = newGame()
    buildTo(s, 1000)
    setBugs(s, ['hornStuck'], 'hidden')
    goLive(s)
    const r = playtest(s)
    expect(r.goalReached).toBe(true)
    expect(r.bugs).toContainEqual({ id: 'hornStuck', sightings: 1, found: true })
    expect(s.build.bugs.hornStuck).toBe('known')
    // The car showed its bug: no stamp. The track and the world ran clean at 100%: stamped.
    expect(s.build.features.car.stamped).toBe(false)
    expect(s.build.features.track.stamped).toBe(true)
    expect(s.build.features.blockyWorld.stamped).toBe(true)
    expect(s.audience.inputs.playtesting).toBe(false)
  })

  it('stamps nothing that is still being built', () => {
    const s = newGame()
    buildTo(s, 900) // the world is at 200 of 300
    landPoints(s, 'ramps', 100, 0.6) // Cone Rally (tier 2) with the world unfinished
    goLive(s)
    playtest(s)
    expect(s.build.features.track.stamped).toBe(true)
    expect(s.build.features.blockyWorld.stamped).toBe(false)
  })

  it('says "IT\'S BACK" when a fix that did not hold shows again', () => {
    const s = newGame()
    buildTo(s, 300)
    setBugs(s, ['hornStuck'], 'hidden')
    s.build.back.push('hornStuck')
    goLive(s)
    events(s)
    playtest(s)
    const ev = events(s)
    expect(ev).toContainEqual(expect.objectContaining({ type: 'build/report', back: ['hornStuck'] }))
    expect(s.build.back).toEqual([])
  })

  it('takes a stamp away when a bug is found on the feature later', () => {
    const s = newGame()
    buildTo(s, 300)
    goLive(s)
    playtest(s)
    expect(s.build.features.car.stamped).toBe(true)
    setBugs(s, ['hornStuck'], 'hidden')
    testFeature(s, 'car', 1)
    expect(s.build.features.car.stamped).toBe(false)
  })

  it('ignores a report when nothing is being played, and one that comes back after the stream ended under it', () => {
    const s = newGame()
    buildTo(s, 300)
    goLive(s)
    const report = botPlaytest({ tier: 1, seed: 3, bugs: [] })
    act(s, { type: 'build/report', report })
    expect(s.build.features.car.stamped).toBe(false)
    act(s, { type: 'build/playtest' })
    act(s, { type: 'clock/endStream' })
    expect(s.build.playtest).toBeNull()
    act(s, { type: 'build/report', report })
    expect(s.build.lastTest).toMatchObject({ ended: 'stream', stamped: [] })
  })

  // play3-season: tests cut at midnight on days 5 and 11 filed nothing (it read "A playtest the stream ended before its
  // report came back files nothing"), and on day 13 the player skipped one for fear of it.
  it('a playtest the stream ends under keeps what Esc would have kept: the goal reached, its stamps, the bugs filed', () => {
    const s = newGame()
    buildTo(s, 2500) // Flip Lot: its score goal does not end the drive
    setBugs(s, ['hornStuck', 'scoreNegative'], 'hidden')
    goLive(s)
    act(s, { type: 'build/playtest' })
    const pt = s.build.playtest!
    // The drive as the window ran it: hornStuck filed early, the goal reached, then the stream ends under it.
    const sent = [
      { kind: 'gag', t: 2, bug: 'hornStuck', weight: 3 },
      { kind: 'filed', t: 3, bug: 'hornStuck', weight: 1 },
      { kind: 'goal', t: 20, weight: 5 },
      { kind: 'gag', t: 24, bug: 'scoreNegative', weight: 3 },
    ] as const
    for (const moment of sent) act(s, { type: 'build/moment', moment })
    events(s)
    s.clock.sec = 359.95
    const night = playSec(s, 0.2)
    expect(s.clock.phase).toBe('summary')
    expect(s.build.playtest).toBeNull()
    expect(s.build.bugs.hornStuck).toBe('known')
    // The goal came before scoreNegative showed: Flip Lot's own features are stamped; Car showed the horn, so not it.
    const flipLot = ['ramps', 'tricks'] as const
    for (const f of flipLot) expect(s.build.features[f].stamped, f).toBe(true)
    expect(s.build.features.car.stamped).toBe(false)
    expect(s.build.lastTest).toMatchObject({ tier: pt.tier, ended: 'stream', goalReached: true, found: ['hornStuck'] })
    expect(night).toContainEqual(expect.objectContaining({ type: 'build/report', ended: 'stream', found: ['hornStuck'] }))
  })

  it('a playtest the stream ends under before its goal stamps nothing and still files what it found', () => {
    const s = newGame()
    buildTo(s, 300)
    setBugs(s, ['hornStuck'], 'hidden')
    goLive(s)
    act(s, { type: 'build/playtest' })
    act(s, { type: 'build/moment', moment: { kind: 'gag', t: 1, bug: 'hornStuck', weight: 3 } })
    act(s, { type: 'build/moment', moment: { kind: 'filed', t: 2, bug: 'hornStuck', weight: 1 } })
    act(s, { type: 'clock/endStream' })
    expect(s.build.bugs.hornStuck).toBe('known')
    expect(s.build.features.car.stamped).toBe(false)
    expect(s.build.lastTest).toMatchObject({ ended: 'stream', goalReached: false, stamped: [], found: ['hornStuck'] })
  })
})

// verify-playtest-w3k-r1: the clock said "Stamps kept" at the goal of a build whose one open feature was 37% built,
// and the test stamped nothing. The drive is started as the Roblox window starts it (playtestInput), so its words at
// the goal are of what the sim's report will stamp.
describe('the playtest clock at the goal', () => {
  /** Drive the playtest the sim starts with the builds' bot, as the window would; the clock's words at the goal. */
  function atGoal(s: GameState): { said: string | null; stamped: string[] } {
    goLive(s)
    act(s, { type: 'build/playtest' })
    const d = startPlaytest(playtestInput(s, s.build.playtest!))
    const go = afterPacking(botInput)
    let said: string | null = null
    for (let i = 0; i < 60 * 240 && d.phase !== 'over'; i++) {
      step(d, go(d))
      if (said === null && d.phase === 'drive' && d.goalReached) said = testClock(d).small.replace(/\. .*$/, '')
    }
    act(s, { type: 'build/report', report: playtestReport(d) })
    return { said, stamped: s.build.lastTest!.stamped }
  }

  /** A build every earlier feature of which is stamped, with `from` short of `n` points (moved on to `to`). */
  function partly(points: number, from: FeatureId, to: FeatureId, n: number, stamped: number): GameState {
    const s = newGame()
    buildTo(s, points)
    s.build.features[from].done -= n
    s.build.features[to].done += n
    stamp(s, FEATURE_IDS.slice(0, stamped))
    return s
  }

  it('says nothing is to stamp on a build whose open feature is still being built, and nothing stamps', () => {
    // Last Exit (beta) with Damage 37% built, every other feature stamped; Flip Lot with Air Tricks 62% built.
    for (const s of [partly(7000, 'damage', 'weather', 500, 10), partly(2500, 'tricks', 'family', 300, 4)]) {
      expect(atGoal(s)).toEqual({ said: 'Nothing to stamp', stamped: [] })
    }
  })

  it('says a bug showed when the only feature to stamp showed one before the goal, and nothing stamps', () => {
    const s = newGame()
    buildTo(s, 2500)
    stamp(s, FEATURE_IDS.slice(0, 4)) // only Air Tricks is left
    setBugs(s, ['spinForever', 'gravityQuits', 'everythingKickflip'], 'hidden')
    expect(atGoal(s)).toEqual({ said: 'A bug showed: no stamp', stamped: [] })
  })

  it('says the stamps are kept exactly when the report stamps something', () => {
    const s = newGame()
    buildTo(s, 2500)
    stamp(s, FEATURE_IDS.slice(0, 3))
    expect(atGoal(s)).toEqual({ said: 'Stamps kept', stamped: ['ramps', 'tricks'] })
  })
})

describe('publishing', () => {
  it('needs 10,000 points and a clean stamp on every feature', () => {
    const s = newGame()
    buildTo(s, TOTAL_POINTS)
    goLive(s)
    events(s)
    act(s, { type: 'build/publish' })
    expect(s.clock.phase).toBe('live')
    expect(events(s)).toContainEqual({ type: 'build/refused', why: '15 features still need a clean playtest.' })
    // The autopilot does not always drive Last Exit far enough; a player tries again until the run is clean.
    for (let i = 0; i < 8 && unstamped(s).length > 0; i++) playtest(s)
    expect(unstamped(s)).toEqual([])
    expect(publishable(s)).toBe(true)
    act(s, { type: 'build/publish' })
    playSec(s, 0.1)
    expect(s.clock.phase).toBe('won')
    expect(s.build.published).toBe(true)
  })

  // verify-project-w2-r1: the last one read "1 feature still need a clean playtest."
  it('says how many features still need a playtest, the last one in the singular', () => {
    const s = newGame()
    buildTo(s, TOTAL_POINTS)
    goLive(s)
    stamp(s, unstamped(s).slice(1))
    events(s)
    act(s, { type: 'build/publish' })
    expect(events(s)).toContainEqual({ type: 'build/refused', why: '1 feature still needs a clean playtest.' })
  })

  it('is refused below 10,000 points whatever is stamped', () => {
    const s = newGame()
    buildTo(s, 9000)
    goLive(s)
    events(s)
    act(s, { type: 'build/publish' })
    expect(events(s)).toContainEqual({ type: 'build/refused', why: 'VIBESLOP is 90% built.' })
  })
})

describe('the bug table and the features agree', () => {
  it('every feature has at least one named bug, and every unfixed bug a playtest can show belongs to the build', () => {
    for (const f of Object.keys(FEATURES) as (keyof typeof FEATURES)[]) expect(BUGS_OF[f].length).toBeGreaterThan(0)
    const s = newGame()
    buildTo(s, 300)
    setBugs(s, Object.keys(BUGS) as BugId[], 'hidden')
    expect(unfixedBugs(s).every((b) => BUGS[b].feature === 'car')).toBe(true)
  })
})

// play3-season: a fix typed for a bug another job fixed meanwhile was refused with "Nothing left to build.", as if
// the prompt had been about nothing.
describe('a fix typed for a bug fixed meanwhile', () => {
  it('says the bug is fixed already', () => {
    const s = newGame()
    buildTo(s, TOTAL_POINTS)
    setBugs(s, ['hornStuck'], 'known')
    goLive(s)
    const t = s.agents.terminals[0]!
    s.agents.everSent = true // past the run's opening line: the suggestion follows the ticket, the filed bug
    t.event = null
    resuggest(s, t)
    expect(t.prompt.kind).toBe('fix')
    for (const ch of t.prompt.text) act(s, { type: 'agents/key', term: t.id, key: ch })
    setBugs(s, ['hornStuck'], 'fixed')
    events(s)
    act(s, { type: 'agents/send', term: t.id })
    expect(events(s)).toContainEqual({ type: 'agents/refused', term: t.id, why: 'That bug is fixed already. Nothing left to build.' })
  })
})
