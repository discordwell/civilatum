// The parrot repeats what a player said into his microphone or typed, and docs/STREAMER.md ("Privacy") promises that no save holds a
// word of it. Chat, the senses and the parrot each hand such words on; anybody who gives one of them a place in the state breaks that.
import { expect, test } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'
import { light } from '../lights'
import { coveredFor } from '.'

test('the parrot has said his words again, and they are nowhere in what is saved', () => {
  const s = createGame(7)
  s.clock.day = 5
  dispatch(s, { type: 'clock/goLive' })
  s.stuff.owned = [{ id: 'parrot', day: 4 }]
  const words = ['chat', 'my', 'zanzibar', 'umbrella']
  dispatch(s, { type: 'stream/heard', words, final: true })
  let spoke = 0
  for (let i = 0; i < 120; i++) {
    step(s)
    for (const ev of drainOutbox(s)) if (ev.type === 'stuff/bird') spoke++
    if (i > 50) expect(JSON.stringify(s)).not.toMatch(/zanzibar|umbrella/i)
  }
  expect(spoke).toBeGreaterThan(0)
})

// A light judges his face, and the page draws nobody where the one of cardboard stands: he held the right one and nobody saw it.
test('while a light asks for his face, the one of cardboard does not stand before it', () => {
  const s = createGame(7)
  s.clock.day = 5
  dispatch(s, { type: 'clock/goLive' })
  s.stuff.owned = [{ id: 'cardboard', day: 4 }]
  for (let i = 0; i < 400 && !coveredFor(s); i++) step(s)
  expect(coveredFor(s)).toBe(true)
  light(s, 'happy', 'bigWin')
  while (s.lights.on) {
    step(s)
    expect(coveredFor(s)).toBe(false)
  }
})
