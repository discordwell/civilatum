import { describe, expect, it } from 'vitest'
import { botInput } from './bot'
import { BUGS } from './bugs'
import { glimpse, goalStamps } from './core'
import { TIERS, buildOfTier } from './ladder'
import { carHolders } from './run'
import { step } from './engine'
import { testClock } from './hudText'
import { playtestReport, reportBug, startPlaytest } from './playtest'
import { afterPacking, play } from './testkit'
import type { BugId, DriveState, PlaytestInput, Tier } from './types'

// A test does not outstay its point (play3-season): a reached goal is safe, a drive with nothing left to find ends itself
// a few seconds after its goal, and one that a filed bug holds for good says it is done.

/** The bot's drive, reporting what it notices when `reports` says so, until it is over. */
function drive(input: PlaytestInput, reports: (s: DriveState) => boolean = () => false, each?: (s: DriveState) => void): DriveState {
  const s = startPlaytest(input)
  for (let i = 0; i < 60 * 240 && s.phase !== 'over'; i++) {
    if (s.phase === 'drive' && reports(s)) reportBug(s)
    step(s, afterPacking(botInput)(s))
    each?.(s)
  }
  return s
}

describe('a reached goal with nothing left to find', () => {
  // play3-season: 2,057 of 2,000 "CLEARED" at 15 s ran on to its 60 s cap, interest falling from 52.8 to 12.6.
  it('Flip Lot with no bug on ends itself 3 s after its goal, its stamps kept', () => {
    const s = drive({ tier: 3, seed: 7, bugs: [] })
    const r = playtestReport(s)
    expect(r).toMatchObject({ endReason: 'goal', goalReached: true })
    expect(r.seconds - r.goalSec!).toBeCloseTo(3, 1)
    expect(r.seconds).toBeLessThan(60)
    expect(r.stamped.length).toBeGreaterThan(0)
  })

  it('Last Exit 1.0 too, at its safe zone', () => {
    const r = playtestReport(drive({ tier: 6, seed: 7, bugs: [] }))
    expect(r).toMatchObject({ endReason: 'goal', goalReached: true })
    expect(r.seconds - r.goalSec!).toBeCloseTo(3, 1)
  })

  it('a bug filed before the test is nothing left to find; one still hidden keeps the drive on to its cap', () => {
    const known = playtestReport(drive({ tier: 3, seed: 7, bugs: ['hornStuck'], known: ['hornStuck'] }))
    expect(known).toMatchObject({ endReason: 'goal', goalReached: true })
    const hidden = playtestReport(drive({ tier: 3, seed: 7, bugs: ['hornStuck'] }))
    expect(hidden).toMatchObject({ endReason: 'time', goalReached: true, seconds: 60 })
  })

  it('every bug on filed in the drive: it ends itself after the goal', () => {
    const s = drive({ tier: 3, seed: 7, bugs: ['hornStuck'] }, (x) => x.found.length === 0 && x.seen.hornStuck !== undefined)
    expect(s.found).toEqual(['hornStuck'])
    expect(s.endReason).toBe('goal')
  })

  it('says on the clock that the stamps are kept, what Esc does, and when it ends itself', () => {
    const words: string[] = []
    const say = (x: DriveState) => {
      const c = testClock(x)
      if (x.phase === 'drive' && x.goalReached && words.at(-1) !== `${c.big} | ${c.small}`) words.push(`${c.big} | ${c.small}`)
    }
    drive({ tier: 3, seed: 7, bugs: ['hornStuck'] }, () => false, say)
    expect(words[0]).toBe('Goal reached | Stamps kept. Esc ends the test')
    words.length = 0
    drive({ tier: 3, seed: 7, bugs: [] }, () => false, say)
    expect(words).toEqual([
      'Goal reached | Stamps kept. Ends in 3 s',
      'Goal reached | Stamps kept. Ends in 2 s',
      'Goal reached | Stamps kept. Ends in 1 s',
    ])
  })
})

describe('a reached goal is safe', () => {
  // verify-playtest-w3k-r1: the clock said "Stamps kept" where nothing would stamp.
  it('keeps only stampable features, and a bug filed after the goal takes its feature out', () => {
    const s = startPlaytest({ tier: 3, seed: 7, bugs: [], stampable: ['ramps', 'tricks'] })
    for (let i = 0; i < 60 * 120 && !s.goalReached; i++) step(s, botInput(s))
    expect(goalStamps(s)).toEqual(['ramps', 'tricks'])
    expect(testClock(s).small).toMatch(/^Stamps kept\./)
    s.found.push('spinForever', 'bounceDoubles') // an Air Tricks bug and a Ramps bug, filed after the goal
    expect(goalStamps(s)).toEqual([])
    expect(testClock(s).small).toMatch(/^A bug showed: no stamp\./)
    s.stampable = []
    expect(testClock(s).small).toMatch(/^Nothing to stamp\./)
  })

  // A bug that first shows after the goal used to take the stamp of its feature away when the drive ended.
  it('a bug that shows after the goal takes no stamp away', () => {
    // The horn sticks only once the goal is reached: switched on then, and on screen at once.
    const s = startPlaytest({ tier: 3, seed: 7, bugs: [] })
    for (let i = 0; i < 60 * 120 && !s.goalReached; i++) step(s, botInput(s))
    expect(s.goalReached).toBe(true)
    const kept = playtestReport(s).stamped
    expect(kept).toContain('car')
    s.bugs = ['hornStuck']
    glimpse(s, 'hornStuck', s.car.pos)
    expect(s.seen.hornStuck).toBeDefined()
    for (let i = 0; i < 60; i++) step(s, botInput(s))
    expect(playtestReport(s).stamped).toEqual(kept)
  })

  it('a bug that showed before the goal stamps nothing of its feature, as before', () => {
    const s = startPlaytest({ tier: 3, seed: 7, bugs: ['hornStuck'] })
    for (let i = 0; i < 60 * 120 && !s.goalReached; i++) {
      step(s, botInput(s))
      if (i === 60) glimpse(s, 'hornStuck', s.car.pos)
    }
    expect(playtestReport(s).stamped).not.toContain('car')
  })
})

describe('a filed bug that holds the car for good', () => {
  const stopCard: BugId = 'stopEverySecond'
  // play3-season: after "A stop card every second" was filed, the card kept coming back and held the car at Dry Fork
  // until the cap.
  it('Trail West: once the stop card that keeps coming back is filed, the test ends itself and says why', () => {
    const s = drive({ tier: 4, seed: 7, bugs: [stopCard] }, (x) => (x.card?.reopened ?? 0) > 0 && x.found.length === 0)
    const r = playtestReport(s)
    expect(r).toMatchObject({ endReason: 'held', heldBy: stopCard, goalReached: false })
    expect(r.seconds).toBeLessThan(60)
    expect(s.found).toEqual([stopCard])
  })

  it('filed before the test: it ends 2 s after the card first comes back', () => {
    let back = -1
    const s = drive({ tier: 4, seed: 7, bugs: [stopCard], known: [stopCard] }, () => false, (x) => {
      if (back < 0 && (x.card?.reopened ?? 0) > 0) back = x.tick
    })
    expect(s.endReason).toBe('held')
    expect((s.tick - back) / 60).toBeCloseTo(2, 1)
  })

  it('says so on the clock while it lasts', () => {
    const seen = new Set<string>()
    drive({ tier: 4, seed: 7, bugs: [stopCard], known: [stopCard] }, () => false, (x) => {
      if (x.phase === 'drive' && x.closing) seen.add(`${testClock(x).big} | ${testClock(x).small}`)
    })
    expect([...seen]).toContain('Test done | A filed bug holds the car. Ends in 2 s')
  })

  // verify-playtest-w3k-r1: before Play, Trail West promised its three stops over a filed stop card. carHolders is
  // what the window says before Play; a real drive with the bug filed is what happens.
  it.each(TIERS.map((t) => t.tier))('tier %i: the bugs said to hold the car before the goal are the ones that do', (tier) => {
    const cfg = buildOfTier(tier as Tier)
    const holders = carHolders(cfg)
    for (const bug of ['stopEverySecond', 'pauseSoftlock'] as const) {
      if (!cfg.features.includes(BUGS[bug].feature)) continue
      const r = playtestReport(drive({ tier: tier as Tier, seed: 7, bugs: [bug], known: [bug] }))
      expect(r.endReason === 'held' && !r.goalReached, `${cfg.id} ${bug}`).toBe(holders.includes(bug))
    }
  })

  it('a stop card bug not filed yet keeps the test on: there is still something to report', () => {
    const r = playtestReport(drive({ tier: 4, seed: 7, bugs: [stopCard] }))
    expect(r.endReason).toBe('time')
  })

  it('Last Exit 1.0: a filed pause lock ends the test too', () => {
    const lock: BugId = 'pauseSoftlock'
    // P to pause 5 s into the drive, and P again half a second later: the game never notices it was resumed.
    let presses = 0
    let at = 0
    const s = play(6, [lock], 200, (x) => {
      const input = afterPacking(botInput)(x)
      if (x.phase !== 'drive' || x.card || presses >= 2 || x.tick - at < 30 || x.t - x.driveStart < 5) return input
      presses++
      at = x.tick
      return { ...input, pause: true }
    }, { setup: (x) => void (x.known = [lock]) })
    expect(s.softlocked).toBe(true)
    expect(s.endReason).toBe('held')
    expect(playtestReport(s).heldBy).toBe(lock)
  })
})
