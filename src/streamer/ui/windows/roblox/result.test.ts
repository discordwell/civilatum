// The Roblox window's report says why each playtest ended, in the engine's own end reason and numbers, and what would
// stamp when it stamped nothing (play3-season: "Playtest over. Nothing filed, nothing stamped." when the storm caught
// the car at t=41 and when the cap ran out 62 m short; play3-first: a first test ended on an unseen 30 s cap). Each
// drive here is a real one, ended by the engine, filed by the sim.
import { describe, expect, it } from 'vitest'
import type { DriveState, Tier } from '../../../builds'
import { botInput } from '../../../builds/bot'
import { quit } from '../../../builds/engine'
import { keyDriver } from '../../../builds/keyDriver'
import { playtestReport } from '../../../builds/playtest'
import { afterPacking, hold, play, type Script } from '../../../builds/testkit'
import { NO_INPUT } from '../../../builds/types'
import { TOTAL_POINTS, buildTo, setBugs, stamp } from '../../../sim/systems/build'
import type { TestResult } from '../../../sim/systems/build/types'
import { act, goLive, newGame } from '../../../sim/testkit'
import type { GameState } from '../../../sim/types'
import { nextLine, whyLine } from './result'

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
    expect(whyLine(r)).toMatch(/^Out of time at 45 s: \d of \d+ gates\. You fell off the map once\.$/)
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
    const { r } = filed(6, drive(6, 200, keyDriver({ seed: 2 }), { seed: 2 }))
    expect(r.goalReached).toBe(true)
    expect(r.ended).toBe('time')
    expect(whyLine(r)).toMatch(/^The safe zone, 1,500 m, at \d+ s, then the time ran out at 90 s\.$/)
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
    expect(nextLine(r, s)).toBe('Car showed a bug, so no stamp.')
  })
})
