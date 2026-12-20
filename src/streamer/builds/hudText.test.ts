import { expect, it } from 'vitest'
import { DT } from './core'
import { step } from './engine'
import { thousands, timeLeft } from './hudText'
import { startPlaytest } from './playtest'
import { afterPacking, hold, play } from './testkit'
import { NO_INPUT } from './types'

it('thousands groups digits the way the HUD always showed them', () => {
  for (const n of [0, 7, 999, 1000, 2000, 12345, 1234567, -250, -12345, 347.4, 999.6]) {
    expect(thousands(n), String(n)).toBe(Math.round(n).toLocaleString('en-US'))
  }
  expect(thousands(-0.4)).toBe('0')
})

it('the playtest clock counts the cap down as the car drives, and a pause spends only the slack the cap allows', () => {
  const car = play(1, [], 10, hold(NO_INPUT))
  expect(timeLeft(car)).toBeCloseTo(20, 1) // CAR GAME's 30 s, 10 s in
  // Last Exit 1.0 can pause: the drive's clock stands while the cap's 30 s of slack run out, then the clock runs down.
  const s = startPlaytest({ tier: 6, seed: 7, bugs: [] })
  const go = afterPacking(hold({ throttle: 1 }))
  while (s.phase !== 'drive' || s.t - s.driveStart < 10) step(s, go(s))
  s.paused = true
  expect(timeLeft(s)).toBeCloseTo(80, 1)
  for (let i = 0; i < 20 / DT; i++) step(s, NO_INPUT)
  expect(timeLeft(s)).toBeCloseTo(80, 1)
  for (let i = 0; i < 20 / DT; i++) step(s, NO_INPUT)
  expect(timeLeft(s)).toBeCloseTo(70, 1)
})
