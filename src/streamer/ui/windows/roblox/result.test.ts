// The Roblox window's report says why each playtest ended, in the engine's own end reason and numbers, and what would
// stamp when it stamped nothing (play3-season: "Playtest over. Nothing filed, nothing stamped." when the storm caught
// the car at t=41 and when the cap ran out 62 m short; play3-first: a first test ended on an unseen 30 s cap). Each
// drive here is a real one, ended by the engine, filed by the sim.
import { describe, expect, it } from 'vitest'
import type { DriveState, Tier } from '../../../builds'
import { botInput } from '../../../builds/bot'
import { quit } from '../../../builds/engine'
import { gateText } from '../../../builds/hudText'
import { keyDriver } from '../../../builds/keyDriver'
import { playtestReport, reportBug } from '../../../builds/playtest'
import { afterPacking, hold, play, type Script } from '../../../builds/testkit'
import { NO_INPUT } from '../../../builds/types'
import { TOTAL_POINTS, buildTo, setBugs, stamp } from '../../../sim/systems/build'
import type { TestResult } from '../../../sim/systems/build/types'
import { act, goLive, newGame } from '../../../sim/testkit'
import type { GameState } from '../../../sim/types'
import { happened } from '../../screens/SummaryScreen'
import { goalLine, lateLine, nextLine, nightLine, whyLine } from './result'

const POINTS: Record<number, number> = { 0: 50, 1: 300, 2: 1000, 3: 2500, 4: 4500, 5: 7000, 6: TOTAL_POINTS }

/** A run built to `tier`, live, with a playtest started and this drive's report filed. */
function filed(tier: Tier, run: () => DriveState, edit?: (s: GameState) => void): { s: GameState; r: TestResult } {
  const s = newGame(9)
  buildTo(s, POINTS[tier]!)
  edit?.(s)
  goLive(s)
  act(s, { type: 'build/playtest' })
  act(s, { type: 'build/report', report: playtestReport(run()) })
  return { s, r: s.build.lastTest! }
}

const drive = (tier: Tier, secs: number, script: Script, opts: Parameters<typeof play>[4] = {}) => () =>
  play(tier, [], secs, script, opts)

describe('the report says why the playtest ended', () => {
  it('the time ran out: how long, and how far of how far, with what would have stamped', () => {
    const { s, r } = filed(1, drive(1, 60, hold(NO_INPUT)))
    expect(r.ended).toBe('time')
    expect(whyLine(r)).toBe('Out of time at 30 s: 0 of 90 m to the green pad.')
    expect(nextLine(r, s)).toBe('Touch the green pad to stamp Car.')
  })

  it('the time ran out after the car fell off the map: says so', () => {
    const { r } = filed(2, drive(2, 80, (x) => ({ ...NO_INPUT, throttle: x.stats.respawns > 0 ? 0 : 1 })))
    expect(r.ended).toBe('time')
    expect(r.falls).toBe(1)
    expect(whyLine(r)).toMatch(/^Out of time at 45 s: \d of 3 gates before the finish\. You fell off the map once\.$/)
  })

  // verify-playtest-w3k-r2: on Cone Rally the HUD counted "GATE 0/3" and the report "1 of 4 gates".
  it('a lap not finished: the gates passed of those before the finish, as the HUD counts them', () => {
    let hud = ''
    const { r } = filed(2, () => {
      const d = play(2, [], 80, botInput, { each: (x) => void (x.lap.passed >= 2 && quit(x)) })
      hud = gateText(d)
      return d
    })
    expect(r).toMatchObject({ ended: 'quit', goalReached: false })
    expect(hud).toBe('2/3')
    expect(whyLine(r)).toMatch(/^You stopped it at \d+ s: 2 of 3 gates before the finish\.$/)
  })

  it('the goal was reached: where and when, and the stamps', () => {
    const { s, r } = filed(1, drive(1, 60, botInput))
    expect(r.ended).toBe('goal')
    expect(whyLine(r)).toMatch(/^You reached the green pad at \d+ s\.$/)
    expect(r.stamped).toEqual(['car'])
    expect(nextLine(r, s)).toBeNull()
  })

  it('the storm caught the car: how far it got', () => {
    const { r } = filed(5, drive(5, 200, afterPacking(hold(NO_INPUT))))
    expect(r.ended).toBe('storm')
    expect(whyLine(r)).toMatch(/^The storm caught you: \d+ of 1,400 m\.$/)
  })

  it('the tank ran dry: how far it got', () => {
    const { r } = filed(4, drive(4, 120, hold({ throttle: 1 }), { setup: (x) => void (x.fuel = 0.002) }))
    expect(r.ended).toBe('fuel')
    expect(whyLine(r)).toMatch(/^Out of gas: 0 of 3 stops, \d+ m from home\.$/)
  })

  it('the player stopped it: when, and how far it got', () => {
    const { r } = filed(1, () => {
      const d = play(1, [], 5, hold({ throttle: 1 }))
      quit(d)
      return d
    })
    expect(r.ended).toBe('quit')
    expect(whyLine(r)).toMatch(/^You stopped it at 5 s: \d+ of 90 m to the green pad\.$/)
  })

  it('a goal that does not end the drive: the goal first, then how the drive ended', () => {
    // A bug left to find (hornStuck, never reported) keeps the drive on past the safe zone to its cap.
    const run = () => play(6, ['hornStuck'], 200, keyDriver({ seed: 2 }), { seed: 2 })
    const { r } = filed(6, run, (x) => setBugs(x, ['hornStuck'], 'hidden'))
    expect(r.goalReached).toBe(true)
    expect(r.ended).toBe('time')
    expect(whyLine(r)).toMatch(/^The safe zone, 1,500 m, at \d+ s, then the time ran out at 90 s\.$/)
  })

  // play3-season: Trail West's stop card held the car at Dry Fork until the cap after its bug was filed.
  it('a filed bug held the car for good: which, where, and that the test is done until it is fixed', () => {
    const card = 'stopEverySecond'
    const run = () =>
      play(4, [card], 120, botInput, { each: (x) => void ((x.card?.reopened ?? 0) > 0 && x.found.length === 0 && reportBug(x)) })
    const { s, r } = filed(4, run, (x) => setBugs(x, [card], 'hidden'))
    expect(r).toMatchObject({ ended: 'held', heldBy: card, found: [card] })
    expect(whyLine(r)).toMatch(/^“A stop card every second” held the car at \d+ s: 1 of 3 stops, \d+ m from home\. Done until it is fixed\.$/)
    expect(nextLine(r, s)).toBe('Fix the filed bugs, then test again.')
  })

  it('the Baseplate: nothing to play yet', () => {
    const { s, r } = filed(0, drive(0, 10, hold(NO_INPUT)))
    expect(whyLine(r)).toBe('There is nothing to play yet: an empty plate.')
    expect(nextLine(r, s)).toBeNull()
  })
})

describe('when it stamped nothing, the report says what would, or why nothing can yet', () => {
  it('a feature still being built: how far it is', () => {
    const { s, r } = filed(1, drive(1, 60, hold(NO_INPUT)), (x) => void (x.build.features.car.done = 270))
    expect(nextLine(r, s)).toBe('Nothing to stamp yet: Car is 90% built.')
  })

  it('a filed bug on the feature: fix it first', () => {
    const { s, r } = filed(1, drive(1, 60, hold(NO_INPUT)), (x) => setBugs(x, ['wheelsOff'], 'known'))
    expect(nextLine(r, s)).toBe('Fix the filed bugs, then test again.')
  })

  it('every feature of the build stamped already', () => {
    const { s, r } = filed(1, drive(1, 60, hold(NO_INPUT)), (x) => stamp(x, ['car']))
    expect(nextLine(r, s)).toBe('Every feature of CAR GAME (1) is stamped.')
  })

  it('the goal reached with a bug of the feature on screen and not reported: no stamp, and why', () => {
    const { s, r } = filed(1, () => play(1, ['hornStuck'], 60, botInput), (x) => setBugs(x, ['hornStuck'], 'hidden'))
    expect(r.goalReached).toBe(true)
    expect(r.stamped).toEqual([])
    // verify-playtest-w3k-r1: it named neither the bug nor the key that files one.
    expect(nextLine(r, s)).toBe('Car showed a bug, so no stamp: “The horn never stops”. Press B when a bug shows to file it.')
  })

  // verify-playtest-w3k-r2: a stand-still test and a quit at 3 s on CAR GAME, each with "The car is the size of a
  // building" on screen, both said "Touch the green pad to stamp Car.": the pad stamps nothing while that bug shows.
  it('the goal not reached and a bug of the feature showed, not reported: the bug and the key, not the goal', () => {
    const huge = (x: GameState) => setBugs(x, ['hugeCar'], 'hidden')
    const line =
      'Car showed a bug, so no stamp: “The car is the size of a building”. Press B when a bug shows to file it.'
    const still = filed(1, () => play(1, ['hugeCar'], 60, hold(NO_INPUT)), huge)
    expect(still.r).toMatchObject({ ended: 'time', goalReached: false, missed: ['hugeCar'] })
    expect(nextLine(still.r, still.s)).toBe(line)
    const stopped = filed(1, () => {
      const d = play(1, ['hugeCar'], 3, hold(NO_INPUT))
      quit(d)
      return d
    }, huge)
    expect(stopped.r).toMatchObject({ ended: 'quit', goalReached: false, missed: ['hugeCar'] })
    expect(nextLine(stopped.r, stopped.s)).toBe(line)
  })

  it('a feature spoiled by a bug, others clean, the goal not reached: the bug for the one, the goal for the rest', () => {
    const { s, r } = filed(3, () => play(3, ['hugeCar'], 10, hold(NO_INPUT)), (x) => {
      setBugs(x, ['hugeCar'], 'hidden')
      stamp(x, ['track', 'blockyWorld'])
    })
    expect(r).toMatchObject({ goalReached: false, missed: ['hugeCar'] })
    expect(nextLine(r, s)).toBe(
      'Car showed a bug, so no stamp: “The car is the size of a building”. Press B when a bug shows to file it. ' +
        'Score 2,000 points to stamp Ramps and Air Tricks.',
    )
  })
})

/** A run built to `tier` and live, before any playtest. */
function before(tier: Tier, edit?: (s: GameState) => void): GameState {
  const s = newGame(9)
  buildTo(s, POINTS[tier]!)
  edit?.(s)
  goLive(s)
  return s
}

// play3-first: the first build's goal was said only after the test ("Nothing filed, nothing stamped.").
describe('before the drive, the window says the goal, its cap and what it stamps', () => {
  it('the first build: the green pad stamps the car', () => {
    expect(goalLine(before(1))).toBe('Touch the green pad within 30 s to stamp Car.')
  })

  it('a feature not yet built, or a filed bug: the goal, and why nothing stamps yet', () => {
    expect(goalLine(before(1, (x) => void (x.build.features.car.done = 270)))).toBe(
      'Touch the green pad within 30 s. Nothing to stamp yet: Car is 90% built.',
    )
    expect(goalLine(before(1, (x) => setBugs(x, ['wheelsOff'], 'known')))).toBe(
      'Touch the green pad within 30 s. Nothing stamps until the filed bugs are fixed.',
    )
  })

  // verify-playtest-w3k-r1: Trail West promised its three stops over a filed stop card that holds the car at the first.
  it('a filed bug that holds the car before the goal: the goal, and that nothing stamps until it is fixed', () => {
    expect(goalLine(before(4, (x) => setBugs(x, ['stopEverySecond'], 'known')))).toBe(
      'Make all 3 stops within 90 s. The filed bug “A stop card every second” holds the car, so nothing stamps until it is fixed.',
    )
    expect(goalLine(before(6, (x) => setBugs(x, ['pauseSoftlock'], 'known')))).toBe(
      'Reach the safe zone, 1,500 m, within 90 s. The filed bug “Pausing locks the game” holds the car, so nothing stamps until it is fixed.',
    )
    // Hidden, it is not known to hold anything yet: the goal stands.
    expect(goalLine(before(4, (x) => setBugs(x, ['stopEverySecond'], 'hidden')))).toMatch(/^Make all 3 stops within 90 s to stamp /)
    // After a test the player stopped, the report says to fix it first, not to make the stops.
    const { s, r } = filed(4, drive(4, 20, afterPacking(botInput)), (x) => setBugs(x, ['stopEverySecond'], 'known'))
    expect(nextLine(r, s)).toBe('Fix the filed bugs, then test again.')
  })

  it('each goal in its own words, and nothing on the Baseplate or a build stamped through', () => {
    expect(goalLine(before(2))).toMatch(/^Drive one lap through the gates within 45 s to stamp /)
    expect(goalLine(before(3))).toMatch(/^Score 2,000 points within 60 s to stamp /)
    expect(goalLine(before(4))).toMatch(/^Make all 3 stops within 90 s to stamp /)
    // verify-playtest-w3k-r1: "to stamp The Family and Supplies and Stops".
    expect(goalLine(before(4, (x) => stamp(x, ['car', 'track', 'blockyWorld', 'ramps', 'tricks', 'longRoad'])))).toBe(
      'Make all 3 stops within 90 s to stamp The Family plus Supplies and Stops.',
    )
    expect(goalLine(before(6))).toMatch(/^Reach the safe zone, 1,500 m, within 90 s to stamp /)
    expect(goalLine(before(0))).toBeNull()
    expect(goalLine(before(1, (x) => stamp(x, ['car'])))).toBeNull()
  })
})

// play3-season: tests started late on days 5 and 11 were cut at midnight with no warning.
describe('a test the stream may end first', () => {
  it('says how long the stream has and how long the test can take, only when the stream has less', () => {
    const s = before(1)
    s.clock.sec = 300
    expect(lateLine(s)).toBeNull()
    s.clock.sec = 340
    expect(lateLine(s)).toBe('The stream ends in 20 s: this test needs up to 30.')
    const exit = before(6)
    exit.clock.sec = 250 // the title (6 s), the packing (up to 60) and the drive (90)
    // verify-playtest-w3k-r2: it said 156, but Last Exit 1.0's pause and stop cards stop the drive's clock, and its
    // cap then lets the test stand 30 s more.
    expect(lateLine(exit)).toBe('The stream ends in 110 s: this test needs up to 186.')
    exit.clock.sec = 190
    expect(lateLine(exit)).toBe('The stream ends in 170 s: this test needs up to 186.')
    exit.clock.sec = 170
    expect(lateLine(exit)).toBeNull()
    const beta = before(5) // no menus, so no pause: its packing and its drive
    beta.clock.sec = 250
    expect(lateLine(beta)).toBe('The stream ends in 110 s: this test needs up to 150.')
  })
})

// play3-season: tests cut at midnight filed nothing and nothing said so.
describe('a playtest the stream ended under', () => {
  it('the report says it kept what Esc would, and the night says what that was', () => {
    const s = before(3, (x) => setBugs(x, ['hornStuck'], 'hidden'))
    act(s, { type: 'build/playtest' })
    act(s, { type: 'build/moment', moment: { kind: 'gag', t: 2, bug: 'hornStuck', weight: 3 } })
    act(s, { type: 'build/moment', moment: { kind: 'filed', t: 3, bug: 'hornStuck', weight: 1 } })
    act(s, { type: 'build/moment', moment: { kind: 'goal', t: 20, weight: 5 } })
    s.build.playtest!.sec = 41.2
    act(s, { type: 'clock/endStream' })
    const r = s.build.lastTest!
    expect(whyLine(r)).toBe('The stream ended 41 s into the test: it keeps what it had, as Esc would.')
    // A name with its own "and" (Track and Checkpoints) is not joined by another.
    const line = 'The stream ended during a playtest of Flip Lot: it kept what it had, as Esc would (Track and Checkpoints, Blocky World plus 2 more stamped, 1 bug filed).'
    expect(nightLine(s)).toBe(line)
    expect(happened(s)).toContain(line)
  })

  it('one that had earned nothing says so', () => {
    const s = before(1)
    act(s, { type: 'build/playtest' })
    act(s, { type: 'clock/endStream' })
    expect(nightLine(s)).toBe('The stream ended during a playtest of CAR GAME (1): it had earned nothing yet.')
  })

  it('a day with no test cut short says nothing of it', () => {
    const { s } = filed(1, drive(1, 60, hold(NO_INPUT)))
    act(s, { type: 'clock/endStream' })
    expect(nightLine(s)).toBeNull()
  })
})
