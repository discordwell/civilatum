import { expect, test } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State } from '../../types'
import { game } from './index'
import type { Run } from './run'

// The wagon is the engine's (ride/) on land, and this game's on the river, and is handed over twice. A change in either can
// leave it standing somewhere for good, and nobody would see it before a player does.

const tick = (w: ReturnType<typeof buildNow>, s: State, key: Input): void => {
  const own = game.input!(s.game as Run, s, w, key)
  step(w, s, own)
  game.step(s.game as Run, s, w, own)
}

test.each([0, 1, 2, 3, 4, 6])('update %i: the autopilot reaches the West, and so does whoever only holds W', (level) => {
  const w = buildNow(game.maps!(level))
  for (const hands of ['bot', 'w'] as const) {
    let s = create(w, { ride: 'wagon', seed: 7 + level })
    s.game = game.begin(s, w, level)
    for (let i = 0; i < 60 * 150 && !(s.game as Run).done; i++) {
      tick(w, s, hands === 'bot' ? game.bot(s.game as Run, s, w) : { drive: 1 })
      // A reload in the middle of it changes nothing.
      if (i % 1500 === 0) s = JSON.parse(JSON.stringify(s)) as State
    }
    expect((s.game as Run).done, `${hands}, ${(s.game as Run).now} at ${s.ride.at.map(Math.round)}`).toBe(true)
    expect(s.ride.at.every(Number.isFinite)).toBe(true)
  }
})
