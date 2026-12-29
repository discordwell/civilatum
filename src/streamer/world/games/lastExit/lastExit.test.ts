import { expect, test } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State } from '../../types'
import { lastExit as game } from './index'
import type { Trip } from './state'

// The wagon is the engine's (ride/), and this game takes it out of its hands five times: the drive, the handbrake, the storm, the
// canyon, the end. A change in either can leave it standing somewhere for good, and nobody would see it before a player does.

const drive = (level: number, hands: 'bot' | 'nobody', minutes: number): Trip => {
  const w = buildNow(game.maps!(level))
  let s = create(w, { ride: game.ride, seed: 5 + level })
  s.game = game.begin(s, w, level)
  // To the goal, and through its ending.
  let after = 0
  for (let i = 0; i < 3600 * minutes && after < game.linger! * 60 + 60; i++) {
    if (game.goal(s.game as Trip, s).done) after++
    const key: Input = hands === 'bot' ? game.bot(s.game as Trip, s, w) : {}
    step(w, s, game.input!(s.game as Trip, s, w, key))
    game.step(s.game as Trip, s, w, key)
    // A reload in the middle of it changes nothing.
    if (i % 1500 === 0) s = JSON.parse(JSON.stringify(s)) as State
  }
  expect(s.ride.at.every(Number.isFinite)).toBe(true)
  const r = s.game as Trip
  expect(game.goal(r, s).done, `level ${level}, ${hands}: ${r.phase} at ${r.way}`).toBe(true)
  return r
}

test.each([0, 1, 2, 3, 4])('round %i: the autopilot gets there', (level) => { drive(level, 'bot', 3) })
test('whoever keeps his hands off the keys gets there too: the storm pushes them', () => { drive(0, 'nobody', 6) })
