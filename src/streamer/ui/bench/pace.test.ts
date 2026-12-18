// The pace forecast as the bench, the summary and the top bar read it: the day VIBESLOP publishes if the next days go
// like the last stream day, said against the season's lines.
import { describe, expect, it } from 'vitest'
import { TIERS } from '../../builds'
import { dispatch } from '../../sim/core'
import { greenfield } from '../../sim/systems/agents/jobs'
import { TOTAL_POINTS, buildTo } from '../../sim/systems/build'
import type { BuildDay } from '../../sim/systems/build/types'
import { CLOCK } from '../../sim/systems/clock'
import { newGame, nextDay, playSec, playStream } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { forecast, workBetween } from './pace'

const day = (points: number): BuildDay => ({ points, filed: 0, fixed: 0, stamped: 0, playtests: 0, tierFrom: 1, tierTo: 1 })

/** Day `n`'s bench, with `points` built and `yesterday` of them made yesterday. */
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

  it('on the bench, paces the rest of the build at yesterday\'s points: 2,000 left at 500 a day is day 4 to day 7', () => {
    const f = forecast(bench(4, 8000, 500))!
    expect(f.perDay).toBeCloseTo(500)
    expect(f.day).toBe(7) // days 4, 5, 6 and 7
    expect(f.word).toBe('onTime')
  })

  it('reads the day against the clock\'s lines: early, on time, late, and past the season', () => {
    expect(forecast(bench(2, 6000, 2000))!.word).toBe('early') // day 3
    expect(forecast(bench(9, 8000, 400))!.word).toBe('late') // day 13
    const past = forecast(bench(3, 1000, 200))!
    expect(past.day).toBeGreaterThan(CLOCK.lastDay)
    expect(past.word).toBe('past')
  })

  it('says never when the last stream built nothing', () => {
    const f = forecast(bench(5, 3000, 0))!
    expect(f.day).toBeNull()
    expect(f.word).toBe('past')
  })

  it('counts a new project\'s boosted points as the work they took, so a fast first day promises no fast second', () => {
    // 300 points made under the boost took the agents a third of the work of 300 points later on.
    const f = forecast(bench(2, 300, 300))!
    expect(f.perDay).toBeCloseTo(300 / 3)
    expect(f.day).toBe(2 + Math.ceil((TOTAL_POINTS - 300) / 100) - 1)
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
    const f = forecast(bench(9, TOTAL_POINTS, 800))!
    expect(f.built).toBe(true)
    expect(f.day).toBe(9)
  })

  it('the night summary and the next bench forecast the same day', () => {
    const s = bench(3, 2000, 600)
    playStream(s) // nobody at the keys: the stream builds nothing, and the day is played to its end
    expect(s.clock.phase).toBe('summary')
    buildTo(s, 2700) // as if the stream had made 700
    s.build.today.points = 700
    const summary = forecast(s)!
    expect(summary.day).toBe(3 + Math.ceil(7300 / 700))
    nextDay(s)
    expect(forecast(s)).toEqual(summary)
  })

  it('live, slides from yesterday\'s pace toward today\'s: half a day at twice the rate lands between the two', () => {
    const s = bench(6, 5000, 500)
    const atBench = forecast(s)!
    dispatch(s, { type: 'clock/goLive' })
    s.clock.sec = CLOCK.liveSec / 2
    buildTo(s, 5500)
    s.build.today.points = 500 // half a day at 1,000 a day
    const mid = forecast(s)!
    expect(mid.perDay).toBeCloseTo(500 + 0.5 * 500)
    expect(mid.day!).toBeLessThan(atBench.day!)
  })
})
