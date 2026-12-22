// The pace forecast as the bench, the summary and the top bar read it: the day VIBESLOP publishes if the next days go
// at the run's pace (its own average a stream day, or the last day's when faster), read in the score's lines: Early, On
// time, Late, and Late has no end (user, 2026-12-19: "let's not have a time limit or fail state").
import { describe, expect, it } from 'vitest'
import { FEATURE_IDS, TIERS } from '../../builds'
import { dispatch } from '../../sim/core'
import { greenfield } from '../../sim/systems/agents/jobs'
import { TOTAL_POINTS, buildTo, stamp } from '../../sim/systems/build'
import type { BuildDay } from '../../sim/systems/build/types'
import { CLOCK } from '../../sim/systems/clock'
import { newGame, nextDay, playSec, playStream } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { STAMP_DAY, builtLine, forecast, workBetween } from './pace'

const ROON = 'roon' as const

const day = (points: number): BuildDay =>
  ({ points, filed: 0, fixed: 0, stamped: 0, playtests: 0, testSec: 0, tierFrom: 1, tierTo: 1 })

/** Day `n`'s bench, with `points` built over the days before it and `yesterday` of them made yesterday. */
function bench(n: number, points: number, yesterday: number): GameState {
  const s = newGame(5)
  buildTo(s, points)
  s.clock.day = n
  s.build.yesterday = day(yesterday)
  return s
}

describe('the forecast', () => {
  it('has nothing to say on day 1 before the stream has a pace', () => {
    const s = newGame(5)
    expect(forecast(s)).toBeNull()
    dispatch(s, { type: 'clock/goLive' })
    playSec(s, 30)
    expect(forecast(s)).toBeNull()
  })

  it('paces a player who sped up at yesterday\'s points: 2,000 left at 1,200 a day is days 10 and 11', () => {
    const s = bench(10, 8000, 1200)
    expect(workBetween(0, 8000) / 9).toBeLessThan(1200) // the run's average is slower
    const f = forecast(s)!
    expect(f.perDay).toBeCloseTo(1200)
    // The last point lands two thirds into day 11, and the playtest that stamps the last features needs 156 s of 360.
    expect(f.day).toBe(12)
    stamp(s, FEATURE_IDS)
    expect(forecast(s)!.day).toBe(11) // nothing left to stamp: day 11 itself
  })

  // verify-teach-w3g-r1: read alone, one slow day (the morning after a bench purchase) told the average bot "day 23"
  // on night 5 of a run it published on day 14.
  it('paces the rest at the run\'s own average when yesterday was slower than it', () => {
    const s = bench(6, 3100, 200)
    const run = workBetween(0, 3100) / 5
    const f = forecast(s)!
    expect(f.perDay).toBeCloseTo(run)
    expect(workBetween(3100, TOTAL_POINTS) / run).toBeCloseTo(11.9, 1) // the last point 90% into day 17: stamps on 18
    expect(f.day).toBe(18)
    expect(6 + Math.ceil(workBetween(3100, TOTAL_POINTS) / 200 - 1)).toBeGreaterThan(f.day! + 9) // yesterday's
  })

  // fix-screens-w3i-r3: counted all at the run's average, a guest's day hid what the player changed on it (a second
  // terminal opened that morning read on the next bench as if it had not been).
  it('counts a day a guest came by its visit: that share at the run\'s average, the rest of the day as it went', () => {
    const s = bench(6, 3100, 1500)
    const run = workBetween(0, 3100) / 5
    s.guests.yesterday = { ...s.guests.today, guests: [ROON], visitSec: 180 }
    expect(forecast(s)!.perDay).toBeCloseTo(1500 - (1500 - run) * (180 / CLOCK.liveSec))
    s.guests.yesterday = { ...s.guests.today, guests: [ROON], visitSec: CLOCK.liveSec }
    expect(forecast(s)!.perDay).toBeCloseTo(run) // the guest's tokens all day are a gift, not a pace
    s.guests.yesterday = { ...s.guests.today, guests: [] }
    expect(forecast(s)!.perDay).toBeCloseTo(1500)
  })

  it('reads the day in the clock\'s lines: early, on time, and late however late', () => {
    expect(forecast(bench(3, 6000, 3500))!.word).toBe('early') // day 4
    expect(forecast(bench(7, 6000, 1300))!.word).toBe('onTime') // day 10
    expect(forecast(bench(14, 6000, 700))!.word).toBe('late') // day 19
    const far = forecast(bench(3, 1000, 400))!
    expect(far.day).toBeGreaterThan(CLOCK.lateFrom + 10)
    expect(far.word).toBe('late')
  })

  it('has a forecast with no day and no word while the run has built nothing', () => {
    const f = forecast(bench(5, 0, 0))!
    expect(f.day).toBeNull()
    expect(f.word).toBeNull()
  })

  it('counts a new project\'s boosted points as the work they took: a fast day 1 promises no fast day 2', () => {
    // 300 points made under the boost took the agents a third of the work of 300 points later on.
    const f = forecast(bench(2, 300, 300))!
    expect(f.perDay).toBeCloseTo(300 / 3)
    expect(f.day).toBe(2 + (TOTAL_POINTS - 300) / 100) // the last point at the very end of day 98: the stamps on 99
  })

  it('counts the boost as the sim lands it: the work between two points lands exactly that many', () => {
    for (const [from, to] of [
      [0, 120],
      [0, 300],
      [150, 900],
      [299, 301],
      [400, 1200],
    ] as const) {
      const s = newGame(5)
      buildTo(s, from)
      expect(greenfield(s, workBetween(from, to))).toBeCloseTo(to - from, 6)
    }
    expect(workBetween(0, TIERS[1]!.points)).toBeCloseTo(TIERS[1]!.points / 3)
  })

  it('says built once every point is in, with the stamps left to do', () => {
    const s = bench(9, TOTAL_POINTS, 800)
    const f = forecast(s)!
    expect(f.built).toBe(true)
    expect(f.day).toBe(9)
    const all = FEATURE_IDS.length
    expect(builtLine(s)).toBe(`Every point is in. Stamp the last ${all} features in playtests, then Publish.`)
    stamp(s, FEATURE_IDS.slice(1))
    expect(builtLine(s)).toBe('Every point is in. Stamp the last feature in a playtest, then Publish.')
    // verify-playtest-w3k-r2: a test the stream ended under stamped the last features, and the night and the next
    // bench said "Stamp the last 0 features in playtests, then Publish."
    stamp(s, FEATURE_IDS)
    expect(builtLine(s)).toBe(
      'Every point is in and every feature is stamped. Publish on stream: P in the Roblox window.',
    )
  })

  it('the night summary and the next bench forecast the same day', () => {
    const s = bench(3, 1200, 600)
    playStream(s) // nobody at the keys: the stream builds nothing, and the day is played to its end
    expect(s.clock.phase).toBe('summary')
    buildTo(s, 1900) // as if the stream had made 700, faster than the run's average
    s.build.today.points = 700
    const summary = forecast(s)!
    expect(workBetween(1900, TOTAL_POINTS) / 700).toBeCloseTo(11.57, 2) // the last point 57% into day 15: stamps on 16
    expect(summary.day).toBe(16)
    nextDay(s)
    expect(forecast(s)).toEqual(summary)
  })

  it('a night summary of a day a guest came counts its visit at the run\'s average, and the next bench agrees', () => {
    const s = bench(3, 1200, 600)
    playStream(s)
    buildTo(s, 3200)
    s.build.today.points = 2000
    s.guests.today.guests = [ROON]
    s.guests.today.visitSec = 180
    const run = workBetween(0, 3200) / 3
    const summary = forecast(s)!
    expect(summary.perDay).toBeCloseTo(2000 - (2000 - run) * (180 / CLOCK.liveSec))
    nextDay(s)
    expect(forecast(s)).toEqual(summary)
  })

  it('live, slides from yesterday\'s pace toward today\'s: half a day at twice the rate lands between the two', () => {
    const s = bench(6, 2100, 500)
    const atBench = forecast(s)!
    expect(atBench.perDay).toBeCloseTo(500)
    dispatch(s, { type: 'clock/goLive' })
    s.clock.sec = CLOCK.liveSec / 2
    buildTo(s, 2600)
    s.build.today.points = 500 // half a day at 1,000 a day
    const mid = forecast(s)!
    expect(mid.perDay).toBeCloseTo(500 + 0.5 * 500)
    expect(mid.day!).toBeLessThan(atBench.day!)
  })

  // build-playtest-w3k item 6: the forecast paced the points alone, so it could name a day whose last point left no
  // time for the playtest that stamps the last features, and a day spent stamping read as a slow day. The days of
  // playtests at the end are meant: "honestly if you move towards playtests when your game is actually getting good
  // THIS IS TOTALLY FINE AND GOOD EMERGENT GAMEPLAY" (user, 2026-12-20); the measure, "maybe if it's like 3/8 days
  // that's too much, but 3/15 feels absolutely fine" (user, 2026-12-20). The forecast counts them, and never as slow.
  it('never names a day on which the stamps could not be done', () => {
    const s = bench(12, TOTAL_POINTS, 900)
    expect(forecast(s)!.day).toBe(12) // every point in on the bench: today holds the last playtest
    dispatch(s, { type: 'clock/goLive' })
    s.clock.sec = CLOCK.liveSec - STAMP_DAY * CLOCK.liveSec + 5 // too little of today left for the last build's test
    expect(forecast(s)!.day).toBe(13)
    s.clock.sec = CLOCK.liveSec - STAMP_DAY * CLOCK.liveSec - 5
    expect(forecast(s)!.day).toBe(12)
    expect(STAMP_DAY * CLOCK.liveSec).toBe(156) // Last Exit 1.0: the title, a minute to pack, a 90 s drive
  })

  it('reads a day spent stamping in playtests as the run\'s usual day, not a slow one', () => {
    const plain = bench(6, 3100, 600)
    const stamping = bench(6, 3100, 600)
    stamping.build.yesterday!.testSec = 240 // two thirds of yesterday's stream in playtests
    stamping.build.testSec = 240 // and that was all the run's testing: 13% of its five days
    // Nothing was built while it tested (testPoints 0): each second in a playtest cost a second's building.
    expect(forecast(stamping)!.perDay).toBeCloseTo((600 * (1 - 240 / (5 * CLOCK.liveSec))) / (1 - 240 / CLOCK.liveSec))
    expect(forecast(stamping)!.day!).toBeLessThan(forecast(plain)!.day!)
    // A day that tested less than the run does counts for less: the days ahead will test. Here the run's own average
    // is the floor.
    const light = bench(6, 3100, 600)
    light.build.testSec = 0.3 * 5 * CLOCK.liveSec
    expect(forecast(light)!.perDay).toBeCloseTo(workBetween(0, 3100) / 5)
  })

  // verify-playtest-w3k-r1: careful seed 2730's day 7 spent 199 s in playtests and still made 84% of the run's average
  // day, because the agents build on while the player drives. Read as a day with no building in its tests, it counted
  // 1.84 days' work, and the next bench said day 16 to a run that published on day 21.
  it('counts only what a second of testing has cost this run: agents build on while the player tests', () => {
    const yesterday = 600
    const made = (testPoints: number): GameState => {
      const s = bench(6, 3100, yesterday)
      s.build.yesterday!.testSec = 240
      s.build.testSec = 240
      s.build.testPoints = testPoints
      return s
    }
    const work = workBetween(0, 3100)
    const run = 5 * CLOCK.liveSec
    // Building went on at the same pace through the tests: a day of tests is read as just what it built.
    expect(forecast(made((work * 240) / run))!.perDay).toBeCloseTo(yesterday)
    // At half the run's share of the work in its tests, testing has cost part of a second's building, and the day is
    // evened by that part.
    const s = made((0.5 * work * 240) / run)
    const inside = s.build.testPoints / 240
    const cost = 1 - inside / ((work - s.build.testPoints) / (run - 240))
    expect(cost).toBeGreaterThan(0.4)
    expect(cost).toBeLessThan(0.6)
    expect(forecast(s)!.perDay).toBeCloseTo((yesterday * (1 - (cost * 240) / run)) / (1 - (cost * 240) / CLOCK.liveSec))
    expect(forecast(s)!.perDay).toBeLessThan(forecast(made(0))!.perDay)
  })
})
