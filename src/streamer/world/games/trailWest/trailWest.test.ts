import { expect, test } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State } from '../../types'
import { game } from './index'
import type { Run } from './run'
import { CALL, herdOf, reads } from './words'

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

// (two checks of the game, 2026-12-29) Everybody comes to the river with W down, or lets go of it while Greg looks at the water and
// presses it again because nothing moves. That W drove the wagon away under the oxen who wait there, before one could read of E.
test.each([1, 2, 3])('update %i: no W from before one can read of E leaves the herd behind', (level) => {
  const w = buildNow(game.maps!(level))
  // Ticks after the halt at which W goes down again; 0: it was never up.
  for (const again of [0, 40, 100, 160, 220]) {
    const s = create(w, { ride: 'wagon', seed: 3 })
    const r = (s.game = game.begin(s, w, level)) as Run
    let halt = 0
    for (let i = 0; i < 60 * 60 && !reads(r, s, CALL); i++) {
      tick(w, s, { drive: halt && s.tick < halt + again ? 0 : 1 })
      if (!halt && (r.now === 'looks' || r.now === 'sits')) halt = s.tick
    }
    // He reads it, and calls.
    for (let i = 0; i < 60; i++) tick(w, s, { drive: 1 })
    expect(r.now, `W again after ${again}`).toBe('sits')
    for (let i = 0; i < 700 && r.now === 'sits'; i++) tick(w, s, { drive: 1, squeak: i % 60 < 6 && i < 200 })
    expect(r.now).toBe('floats')
    expect(r.tower.length).toBeGreaterThan(3)
  }
})

// (third check of the game, 2026-12-29) Whoever read each joke before he called the next lost all the others: with W down the wagon left
// 2.2 s after the last call, and no line had said that W goes.
test.each([1, 4])('update %i: whoever holds W and calls slowly gets everybody, and then it leaves', (level) => {
  const w = buildNow(game.maps!(level))
  for (const every of [108, 150, 240]) {
    const s = create(w, { ride: 'wagon', seed: 3 })
    const r = (s.game = game.begin(s, w, level)) as Run
    for (let i = 0; i < 60 * 60 && !reads(r, s, CALL); i++) tick(w, s, { drive: 1 })
    const herd = herdOf(r).length
    for (let i = 0; i < every * 14 && r.now === 'sits'; i++) tick(w, s, { drive: 1, squeak: i % every < 6 })
    expect(r.now).toBe('floats')
    expect(r.tower.length, `one call every ${every} ticks`).toBe(herd + 1)
  }
})

// A stranger stood at WEST 103 for 22 seconds while the man sold barrels: W did nothing, and nothing said that only Escape did (2026-12-29).
test('the man who sells the same every second stops nobody for long, and shuts his shop once he is reported', () => {
  const w = buildNow(game.maps!(0))
  const begin = (): { s: State; r: Run } => {
    const s = create(w, { ride: 'wagon', seed: 3, bugs: ['stopEverySecond'] })
    return { s, r: (s.game = game.begin(s, w, 0)) as Run }
  }
  const a = begin()
  let [still, most] = [0, 0]
  for (let i = 0; i < 3600 && a.r.now === 'road'; i++) {
    tick(w, a.s, { drive: 1 })
    still = a.r.goods && Math.abs(a.s.ride.v) < 0.5 ? still + 1 : 0
    most = Math.max(most, still)
  }
  expect(most / 60).toBeLessThan(9)
  expect(a.r.spilt?.n).toBeGreaterThan(8)
  const b = begin()
  for (let i = 0; i < 3600 && (b.r.goods?.n ?? 0) < 6; i++) tick(w, b.s, { drive: 1 })
  expect(b.r.goods?.n).toBe(6)
  b.s.bugs = []
  for (let i = 0; i < 90; i++) tick(w, b.s, { drive: 1 })
  expect(b.r.goods?.n).toBe(1)
})
