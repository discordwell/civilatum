import { describe, expect, it } from 'vitest'
import { act, goLive, newGame, nextDay, playSec, playStream, playUntil } from '../../testkit'
import { CLOCK, clockLabel, publish, scoreLabel, scoreValue } from '.'

describe('the stream day', () => {
  it('is shown as 12 PM to 12 AM over 360 real seconds', () => {
    expect(clockLabel(0)).toBe('12:00 PM')
    expect(clockLabel(30)).toBe('1:00 PM')
    expect(clockLabel(194)).toBe('6:28 PM')
    expect(clockLabel(359.9)).toBe('11:59 PM')
    expect(clockLabel(360)).toBe('12:00 AM')
  })

  it('goes bench, live, summary, and the next bench', () => {
    const s = newGame()
    expect(s.clock).toMatchObject({ day: 1, phase: 'bench' })
    goLive(s)
    expect(s.clock.phase).toBe('live')
    const events = playUntil(s, () => false)
    expect(s.clock).toMatchObject({ phase: 'summary', endedBy: 'time', sec: CLOCK.liveSec })
    expect(events.map((e) => e.type)).toContain('clock/end')
    nextDay(s)
    expect(s.clock).toMatchObject({ day: 2, phase: 'bench', sec: 0 })
  })

  it('does not run on the bench, in the summary or while paused', () => {
    const s = newGame()
    playSec(s, 10)
    expect(s.clock.sec).toBe(0)
    goLive(s)
    act(s, { type: 'clock/pause', paused: true })
    playUntil(s, () => false, undefined, 5)
    expect(s.clock.sec).toBe(0)
    act(s, { type: 'clock/pause', paused: false })
    playSec(s, 5)
    expect(s.clock.sec).toBeCloseTo(5)
  })

  it('lets the player end the stream early, which is not a dead stream', () => {
    const s = newGame()
    goLive(s)
    playSec(s, 30)
    act(s, { type: 'clock/endStream' })
    expect(s.clock).toMatchObject({ phase: 'summary', endedBy: 'quit', deadStreak: 0 })
  })
})

describe('how a run ends', () => {
  it('is won the moment the game is published, scored by day and time', () => {
    const s = newGame()
    goLive(s)
    playSec(s, 194)
    publish(s)
    playSec(s, 0.1)
    expect(s.clock.phase).toBe('won')
    expect(s.clock.score).toEqual({ day: 1, sec: expect.closeTo(194.1, 5) })
    expect(scoreLabel(s.clock.score!)).toBe('Published on day 1 at 6:28 PM')
    expect(scoreValue({ day: 2, sec: 10 })).toBeLessThan(scoreValue({ day: 3, sec: 0 }))
  })

  // (user, 2026-12-19) "let's not have a time limit or fail state." Regression (build-rules-w3i): three dead streams in
  // a row lost the channel.
  it('is never lost to dead streams, however many come in a row', () => {
    const s = newGame()
    playStream(s) // day 1 cannot die: its interest floor holds the empty frame up
    expect(s.clock.endedBy).toBe('time')
    const ends: string[] = []
    for (let day = 2; day <= 12; day++) {
      nextDay(s)
      const events = playStream(s) // nobody talks and nothing is on air
      ends.push(...events.filter((e) => e.type === 'clock/end' || e.type === 'clock/lost').map((e) => e.type))
      expect(s.clock).toMatchObject({ day, endedBy: 'dead', phase: 'summary', deadStreak: day - 1, lostBy: null })
    }
    expect(ends).toEqual(Array(11).fill('clock/end'))
    nextDay(s)
    goLive(s)
    expect(s.clock).toMatchObject({ day: 13, phase: 'live' })
  })

  it('counts dead streams in a row, and a stream that survives starts the count again', () => {
    const s = newGame()
    playStream(s)
    nextDay(s)
    playStream(s)
    expect(s.clock.deadStreak).toBe(1)
    nextDay(s)
    goLive(s)
    act(s, { type: 'clock/endStream' })
    expect(s.clock.deadStreak).toBe(0)
  })

  // Regression (build-rules-w3i): day 20 ending unpublished lost the season.
  it('has no last day: the days run on unpublished, and day 121 goes live like day 2', () => {
    const s = newGame()
    for (let day = 1; day <= 120; day++) {
      if (day > 1) nextDay(s)
      goLive(s)
      act(s, { type: 'clock/endStream' })
      expect(s.clock).toMatchObject({ day, phase: 'summary', lostBy: null })
    }
    nextDay(s)
    expect(s.clock).toMatchObject({ day: 121, phase: 'bench', sec: 0 })
    goLive(s)
    playSec(s, 10)
    expect(s.clock).toMatchObject({ day: 121, phase: 'live' })
    expect(s.clock.sec).toBeCloseTo(10)
  })
})
