// Your body as drawn between the sim's ticks: a steady run at the sim's own speed, never past a stop, and through a
// door or up the stairs at once.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { holdOthersStill } from '../../sim/testkit'
import { TICK_SEC } from '../../sim/types'
import { WALK_SPEED } from '../../sim/world'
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
