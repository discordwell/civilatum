import { describe, expect, it } from 'vitest'
import { botInput } from './bot'
import { DT } from './core'
import { step } from './engine'
import { inputPlays } from './played'
import { startPlaytest } from './playtest'
import type { Script } from './testkit'
import { NO_INPUT, type DriveInput, type DriveState, type Tier } from './types'

// What the stream reads as a playtest being played (stream/played): the keys did something in the game. A call-out
// (T) counts only then, so mashing with nothing happening in the game says nothing.

const LAST_EXIT_BETA: Tier = 5

/** A Last Exit (beta) playtest on the road, parked: the bot got it through the title and the packing minute. */
function parked(): DriveState {
  const s = startPlaytest({ tier: LAST_EXIT_BETA, seed: 7, bugs: [] })
  while (s.phase !== 'drive') step(s, botInput(s))
  for (let t = 0; t < 60; t++) step(s, NO_INPUT)
  return s
}

const input = (i: Partial<DriveInput>): DriveInput => ({ ...NO_INPUT, ...i })

/** Seconds of the drive in which `script` played, out of `secs`, with the playtest restarted whenever it ends. */
function playedSeconds(script: Script, secs: number): { drive: number; played: number } {
  let s = startPlaytest({ tier: LAST_EXIT_BETA, seed: 7, bugs: [] })
  let drive = 0
  let played = 0
  for (let t = 0; t < secs / DT; t++) {
    if (s.phase === 'over') s = startPlaytest({ tier: LAST_EXIT_BETA, seed: 7 + t, bugs: [] })
    const i = script(s)
    if (s.phase === 'drive' && !s.card) {
      drive += DT
      if (inputPlays(s, i)) played += DT
    }
    step(s, i)
  }
  return { drive, played }
}

describe('a playtest is played when the keys move something', () => {
  it('does not count steering a parked car (verify-keysplay-w3e-r2)', () => {
    const s = parked()
    expect(s.phase).toBe('drive')
    expect(Math.hypot(s.car.vel[0], s.car.vel[2])).toBeLessThan(0.1)
    expect(inputPlays(s, input({ steer: -1, spin: -1 }))).toBe(false)
    expect(inputPlays(s, input({ steer: 1, spin: 1 }))).toBe(false)
  })

  it('counts gas on a parked car, and steering once it moves', () => {
    const s = parked()
    expect(inputPlays(s, input({ throttle: 1, pitch: 1 }))).toBe(true)
    for (let t = 0; t < 60; t++) step(s, input({ throttle: 1, pitch: 1 }))
    expect(inputPlays(s, input({ steer: 1, spin: 1 }))).toBe(true)
  })

  it('counts nothing while the car tumbles, or while the game is paused', () => {
    const s = parked()
    s.car.wrecked = 1
    expect(inputPlays(s, input({ throttle: 1, steer: 1 }))).toBe(false)
    s.car.wrecked = 0
    s.paused = true
    expect(inputPlays(s, input({ throttle: 1, steer: 1 }))).toBe(false)
  })

  it('counts the title and the packing by what they take', () => {
    const s = startPlaytest({ tier: 6, seed: 7, bugs: [] })
    expect(s.phase).toBe('title')
    expect(inputPlays(s, input({ steer: 1 }))).toBe(false)
    expect(inputPlays(s, input({ start: true }))).toBe(true)
    step(s, input({ start: true }))
    expect(s.phase).toBe('pack')
    expect(inputPlays(s, input({ throttle: 1 }))).toBe(false)
    expect(inputPlays(s, input({ pack: 'left' }))).toBe(true)
  })

  it('a minute of steer taps on a car never driven is never play; a minute of driving mostly is', () => {
    // The verifier's steerParkedT: Enter through the packing, then Left or Right for 0.18 s every 1.6 s.
    const tap: Script = (s) => {
      if (s.phase !== 'drive') return input({ start: true, pack: s.phase === 'pack' ? 'done' : null })
      const k = s.tick % 96
      return input(k < 11 ? { steer: k % 2 ? 1 : -1, spin: k % 2 ? 1 : -1 } : {})
    }
    const taps = playedSeconds(tap, 60)
    expect(taps.drive).toBeGreaterThan(40)
    expect(taps.played).toBe(0)

    const drive: Script = (s) => (s.phase !== 'drive' ? tap(s) : input({ throttle: 1, pitch: 1, steer: Math.sin(s.tick / 50) }))
    const driven = playedSeconds(drive, 60)
    expect(driven.played).toBeGreaterThan(driven.drive * 0.9)
  })
})
