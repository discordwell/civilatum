// Your body as drawn between the sim's ticks: a steady run at the sim's own speed, never past a stop, and through a
// door or up the stairs at once.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { holdOthersStill } from '../../sim/testkit'
import { TICK_SEC } from '../../sim/types'
import { WALK_SPEED } from '../../sim/world'
import { advance, newTicks, rateOf, takeEarly } from '../ticks'
import { timeScaleOf } from '../typing/pace'
import { followStep, startFollow } from './body'
import type { Follow } from './body'

/** Standing in the middle of the room, day 1. */
function standing() {
  const s = createGame(2)
  holdOthersStill(s)
  dispatch(s, { type: 'clock/startDay' })
  s.player.view = 'room'
  s.player.x = 20
  return s
}

describe('the drawn body', () => {
  it('runs at the sim’s speed between its ticks, a tick behind, and stops where the sim stops', () => {
    const s = standing()
    let f: Follow = startFollow(s, 0)
    dispatch(s, { type: 'player/walk', dir: 1 })
    const drawn: number[] = []
    let now = 0
    // 60 frames a second; the sim steps every 100 ms, as the store's ticker does.
    for (let frame = 0; frame < 90; frame++) {
      now = frame * (1000 / 60)
      if (frame % 6 === 0) step(s, TICK_SEC)
      if (frame === 60) dispatch(s, { type: 'player/walk', dir: 0 })
      f = followStep(f, s, now)
      drawn.push(f.body.x)
    }
    // While running: every frame moves forward by about the sim's speed over a frame, never back, never a hop.
    const per = (WALK_SPEED / 60) * 1.0001
    for (let i = 8; i < 60; i++) {
      const d = drawn[i]! - drawn[i - 1]!
      expect(d, `frame ${i}`).toBeGreaterThan(0)
      expect(d, `frame ${i}`).toBeLessThanOrEqual(per + 1e-9)
    }
    expect(f.body.moving).toBe(false)
    expect(f.body.x).toBeCloseTo(s.player.x, 6)
    expect(Math.max(...drawn)).toBeLessThanOrEqual(s.player.x + 1e-9)
    expect(f.body.facing).toBe(1)
  })

  // Regression (round 3 check): typing the words, an arrow waited up to 0.93 s for the sim's next tick (at the first
  // build's scale, 0.111). The store now
  // takes that tick on the press and runs a little slower after it (ui/ticks.ts); the body must start on the press
  // and run on without a stall through the longer ticks.
  it('typing the words, starts on the press and runs on without a stall while the early tick is repaid', () => {
    const scale = timeScaleOf('type')
    for (const pressAt of [3, 31, 50]) {
      const s = standing()
      const ticks = newTicks()
      const tickMs = () => (TICK_SEC * 1000) / rateOf(ticks, scale)
      let f: Follow = startFollow(s, 0, tickMs())
      const drawn: number[] = []
      // A walk of 0.9 in-game seconds (45 paces from 20), long enough to repay the early tick, short of the room's end.
      const release = pressAt + Math.round((0.9 / scale) * 60)
      for (let frame = 0; frame < release + 120; frame++) {
        const now = frame * (1000 / 60)
        for (let n = advance(ticks, 1 / 60, scale); n > 0; n--) step(s, TICK_SEC)
        if (frame === pressAt) {
          dispatch(s, { type: 'player/walk', dir: 1 })
          if (takeEarly(ticks, scale)) step(s, TICK_SEC) // store quicken
        }
        if (frame === release) dispatch(s, { type: 'player/walk', dir: 0 })
        f = followStep(f, s, now, tickMs())
        drawn.push(f.body.x)
      }
      // Moving within a mashing tick of the press (0.1 s, 6 frames), at once when the next tick was further off.
      const first = drawn.findIndex((x, i) => i > pressAt && x > 20)
      expect(first - pressAt, `pressed at frame ${pressAt}`).toBeLessThanOrEqual(7)
      for (let i = first; i < release; i++) expect(drawn[i]! - drawn[i - 1]!, `frame ${i}`).toBeGreaterThan(0)
      for (let i = 1; i < drawn.length; i++) expect(drawn[i]!).toBeGreaterThanOrEqual(drawn[i - 1]! - 1e-9)
      expect(f.body.x).toBeCloseTo(s.player.x, 6)
      expect(f.body.moving).toBe(false)
    }
  })

  it('up from a laptop and on the way, walks out of the chair rather than appearing a step out of it', () => {
    const s = standing()
    s.player.view = 'work'
    s.player.x = 12
    dispatch(s, { type: 'player/walk', dir: 1 })
    step(s, TICK_SEC)
    expect(s.player.view).toBe('room')
    let f = startFollow(s, 0)
    expect(f.body).toMatchObject({ x: 12, moving: true, facing: 1 })
    f = followStep(f, s, 50)
    expect(f.body.x).toBeCloseTo(12 + (s.player.x - 12) / 2, 6)
    // Standing still there, it is just where the sim has you.
    dispatch(s, { type: 'player/walk', dir: 0 })
    expect(startFollow(s, 0).body).toMatchObject({ x: s.player.x, moving: false })
  })

  it('is there at once through a door, and faces the laptop it sits at', () => {
    const s = standing()
    let f = startFollow(s, 0)
    s.player.view = 'hallway'
    s.player.x = 100
    f = followStep(f, s, 16)
    expect(f.body).toMatchObject({ place: 'hallway', x: 100, moving: false })
    s.player.view = 'work'
    s.player.x = 12
    f = followStep(startFollow(s, 0), s, 16)
    expect(f.body.facing).toBe(-1)
    s.player.view = 'home'
    s.player.x = 88
    expect(followStep(startFollow(s, 0), s, 16).body.facing).toBe(1)
  })
})
