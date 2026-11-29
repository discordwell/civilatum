import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from './core'
import { busyState } from './fixtures'
import { TICK_SEC } from './types'

function run(s: ReturnType<typeof createGame>, seconds: number) {
  for (let t = 0; t < seconds; t += TICK_SEC) step(s, TICK_SEC)
}

describe('day cycle', () => {
  it('waits at the morning brief, runs a day to bedtime, then starts the next', () => {
    const s = createGame(1)
    expect(s.clock.phase).toBe('brief')
    run(s, 5)
    expect(s.clock.minute).toBe(9 * 60) // the clock does not run during the brief

    dispatch(s, { type: 'clock/startDay' })
    run(s, 600)
    expect(s.clock.phase).toBe('summary')
    expect(s.summary?.day).toBe(1)

    dispatch(s, { type: 'clock/nextDay' })
    expect(s.clock.day).toBe(2)
    expect(s.clock.phase).toBe('brief')
  })

  it('walks you to the hallway: your hands are on nothing on the way', () => {
    const s = createGame(1)
    dispatch(s, { type: 'clock/startDay' })
    dispatch(s, { type: 'player/look', view: 'hallway' })
    expect(s.player.goTo).not.toBeNull()
    run(s, 3)
    expect(s.player).toMatchObject({ view: 'hallway', x: 100, goTo: null, busy: null })
  })

  it('replays identically from the same seed', () => {
    const a = createGame(42)
    const b = createGame(42)
    for (const s of [a, b]) {
      dispatch(s, { type: 'clock/startDay' })
      run(s, 120)
    }
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
})

describe('fixture', () => {
  it('builds a busy mid-game state that ticks without throwing', () => {
    const s = busyState()
    run(s, 30)
    expect(s.clock.phase).toBe('day')
  })
})
