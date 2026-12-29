// The parrot repeats what a player said into his microphone or typed, and docs/STREAMER.md ("Privacy") promises that no save holds a
// word of it. Chat, the senses and the parrot each hand such words on; anybody who gives one of them a place in the state breaks that.
import { expect, test } from 'vitest'
import { createGame, dispatch, drainOutbox, step } from '../../core'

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
