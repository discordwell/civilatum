// The hands' side of Deadwatch: what the mouse and the keys do to the engine's input, at any frame rate.
import { describe, expect, it } from 'vitest'
import { Controls, MOUSE_SPEED, RAD_PER_PX, clampSpeed } from './controls'
import { DT, createDeadwatch, step, wrap } from './engine'

/**
 * The view after `sec` seconds of a display at `hz`, the mouse moved `px` a second, the engine stepped at its own rate.
 */
function turned(hz: number, sec: number, px: number, key?: string): number {
  const c = new Controls()
  const s = createDeadwatch({ seed: 1 })
  const from = s.player.yaw
  if (key) c.keyDown(key, false)
  let acc = 0
  for (let i = 0; i < Math.round(sec * hz); i++) {
    c.mouseMoved(px / hz, 0)
    for (acc += 1 / hz; acc >= DT - 1e-9; acc -= DT) step(s, c.next())
  }
  return wrap(s.player.yaw + c.ahead().yaw - from)
}

describe('the mouse', () => {
  it('turns the view by the same angle at 30, 60, 144 and 240 pictures a second', () => {
    for (const hz of [30, 60, 144, 240]) expect(turned(hz, 1, 480), `${hz} Hz`).toBeCloseTo(480 * RAD_PER_PX, 6)
  })

  it('is in the picture at once, before any step: nothing smooths it', () => {
    const c = new Controls()
    c.mouseMoved(10, -4)
    expect(c.ahead().yaw).toBeCloseTo(10 * RAD_PER_PX, 9)
    expect(c.ahead().pitch).toBeCloseTo(4 * RAD_PER_PX, 9)
    const input = c.next()
    expect(input.turn.yaw).toBeCloseTo(10 * RAD_PER_PX, 9)
    expect(c.ahead()).toEqual({ yaw: 0, pitch: 0 })
  })

  it("turns at the player's own speed, set with [ and ] between a tenth and five times", () => {
    const c = new Controls()
    expect(c.keyDown('BracketRight', false)).toBe(true)
    expect(c.speed).toBeCloseTo(1.1, 9)
    c.mouseMoved(100, 0)
    expect(c.next().turn.yaw).toBeCloseTo(110 * RAD_PER_PX, 9)
    for (let i = 0; i < 99; i++) c.keyDown('BracketLeft', true)
    expect(c.speed).toBe(MOUSE_SPEED.least)
    for (const bad of [NaN, Infinity]) expect(clampSpeed(bad)).toBe(MOUSE_SPEED.usual)
    expect(clampSpeed(99)).toBe(MOUSE_SPEED.most)
  })

  it('fires each click once, and where it was aimed, however many come in one picture', () => {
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
      if (input.trigger && !was) shots.push(yaw)
      was = input.trigger
    }
    expect(shots.map((x) => x / RAD_PER_PX)).toEqual([expect.closeTo(100, 6), expect.closeTo(-200, 6)])
    expect(yaw).toBeCloseTo(-150 * RAD_PER_PX, 9)
  })
})

describe('the keys', () => {
  it('turn the view at one speed at any frame rate, and stop at once', () => {
    const at60 = turned(60, 1, 0, 'ArrowRight')
    expect(at60).toBeGreaterThan(1.5)
    for (const hz of [30, 144]) expect(Math.abs(turned(hz, 1, 0, 'ArrowRight') - at60), `${hz} Hz`).toBeLessThan(0.1)
    const c = new Controls()
    c.keyDown('ArrowLeft', false)
    expect(c.next().turn.yaw).toBeLessThan(0)
    c.keyUp('ArrowLeft')
    expect(c.next().turn.yaw).toBe(0)
  })

  it('walk, run and fire with no mouse, and only the shooter\'s own keys are taken from the desk', () => {
    const c = new Controls()
    for (const k of ['KeyW', 'KeyD', 'ShiftLeft', 'Space']) expect(c.keyDown(k, false), k).toBe(true)
    expect(c.next()).toMatchObject({ walk: { fwd: 1, side: 1 }, run: true, trigger: true })
    for (const k of ['KeyT', 'Equal', 'Minus', 'Digit3', 'Tab', 'Escape', 'KeyP', 'Enter', 'Backspace']) expect(c.keyDown(k, false), k).toBe(false)
  })

  it('are let go when the focus leaves: nothing stays held down', () => {
    const c = new Controls()
    c.keyDown('KeyW', false)
    c.keyDown('Space', false)
    c.buttonDown()
    c.mouseMoved(100, 0)
    c.letGo()
    expect(c.next()).toMatchObject({ walk: { fwd: 0, side: 0 }, turn: { yaw: 0, pitch: 0 }, trigger: false })
  })
})
