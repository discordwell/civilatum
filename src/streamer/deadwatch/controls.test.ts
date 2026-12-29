// What the engine, the view and the desk rely on in the hands' side of Deadwatch (controls.ts): nothing stays held once
// the focus has gone, and a turn or a shot is the same at any frame rate. (Whose key is whose: ui/keys.test.ts.)
import { describe, expect, it } from 'vitest'
import { Controls, RAD_PER_PX } from './controls'
import { DT, createDeadwatch, step, wrap } from './engine'

/** The view after a second of a display at `hz`, the engine stepped at its own rate. */
function turned(hz: number, px: number, key?: string): number {
  const c = new Controls()
  const s = createDeadwatch({ seed: 1 })
  const from = s.player.yaw
  if (key) c.keyDown(key, false)
  let acc = 0
  for (let i = 0; i < hz; i++) {
    c.mouseMoved(px / hz, 0)
    for (acc += 1 / hz; acc >= DT - 1e-9; acc -= DT) step(s, c.next())
  }
  return wrap(s.player.yaw + c.ahead().yaw - from)
}

describe("Deadwatch's controls", () => {
  it('turn the view as far at 30 pictures a second as at 240, by the mouse and by the keys', () => {
    for (const hz of [30, 60, 144, 240]) expect(turned(hz, 480), `${hz} Hz`).toBeCloseTo(480 * RAD_PER_PX, 6)
    const at60 = turned(60, 0, 'ArrowRight')
    for (const hz of [30, 144]) expect(Math.abs(turned(hz, 0, 'ArrowRight') - at60), `${hz} Hz`).toBeLessThan(0.1)
  })

  it('fire each click once, and where it was aimed, however many come in one picture', () => {
    const c = new Controls()
    c.mouseMoved(100, 0)
    c.buttonDown()
    c.buttonUp()
    c.mouseMoved(-300, 0)
    c.buttonDown()
    c.buttonUp()
    c.mouseMoved(50, 0)
    const shots: number[] = []
    let yaw = 0
    let was = false
    for (let i = 0; i < 6; i++) {
      const input = c.next()
      yaw += input.turn.yaw
      if (input.trigger && !was) shots.push(yaw / RAD_PER_PX)
      was = input.trigger
    }
    expect(shots).toEqual([expect.closeTo(100, 6), expect.closeTo(-200, 6)])
  })

  // Regression (a tester, 2026-12-29): he shouted on the run, W still down, and stood still among the dead.
  it('walk on after a line typed over the match, by the key that is still down', () => {
    const c = new Controls()
    c.keyDown('KeyW', false)
    c.keyDown('KeyD', false)
    c.buttonDown()
    c.freeMouse()
    c.keyUp('KeyD')
    expect(c.next()).toMatchObject({ walk: { fwd: 1, side: 0 }, trigger: false })
  })

  it('hold nothing down once the focus has gone', () => {
    const c = new Controls()
    c.keyDown('KeyW', false)
    c.keyDown('Space', false)
    c.buttonDown()
    c.mouseMoved(100, 0)
    c.letGo()
    expect(c.next()).toMatchObject({ walk: { fwd: 0, side: 0 }, turn: { yaw: 0, pitch: 0 }, trigger: false })
  })
})
