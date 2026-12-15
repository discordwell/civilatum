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

  it('is lost after three dead streams in a row', () => {
    const s = newGame()
    playStream(s) // day 1 cannot die: its interest floor holds the empty frame up
    expect(s.clock.endedBy).toBe('time')
    for (const day of [2, 3, 4]) {
      nextDay(s)
      playStream(s) // nobody talks and nothing is on air
      expect(s.clock).toMatchObject({ day, endedBy: 'dead' })
    }
    expect(s.clock).toMatchObject({ phase: 'lost', lostBy: 'channel', deadStreak: 3 })
  })

  it('forgives a dead stream once a stream survives', () => {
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

  it('is lost when day 20 ends unpublished', () => {
    const s = newGame()
    for (let day = 1; day <= CLOCK.lastDay; day++) {
      if (day > 1) nextDay(s)
      goLive(s)
      act(s, { type: 'clock/endStream' })
    }
    expect(s.clock).toMatchObject({ day: 20, phase: 'lost', lostBy: 'season' })
  })
})
