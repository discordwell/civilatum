import { expect, it } from 'vitest'
import { load, loadedAny } from './worldLoad'

// On 2027-01-01 each call had made it anew: whoever had got something ready for it, as the show after Publish does for half a minute, no longer knew it once its window had been opened again, and threw all of that away.
it('a game that is there already is the same one for whoever asks again', async () => {
  const first = await load('bigCheese')
  // Not toBe(first): where that fails it writes down the difference between two whole worlds, and is at it for minutes.
  expect((await load('bigCheese')) === first).toBe(true)
  expect(loadedAny('bigCheese') === first).toBe(true)
}, 180_000)
