// The speech sense's pure core: recognition results in, events out.
import { describe, expect, it } from 'vitest'
import { NAMES } from './corpus'
import { createEars } from './ears'
import { DEFAULT_TOPICS } from './match'

describe('two sessions at once', () => {
  it('gives a session that came up mid-line the words the current one holds, for the cue rule', () => {
    // Chrome 158 during a name handover (this round's runs, "shout out to Vexaroth appreciate you"): the current
    // session wrote "Shout out to x" and the session coming up, which missed "shout out", wrote "To vexaroth". The
    // shout-out waited 1.1 s for "appreciate".
    const ears = createEars(NAMES, DEFAULT_TOPICS, 0)
    ears.session(0)
    ears.hear([{ index: 3, text: 'Shout out to x', final: false }], 1000)
    const fired = ears.spot(1, [{ index: 0, text: 'To vexaroth', final: false }], 1500)
    expect(fired.filter((e) => e.type === 'shoutout').map((e) => e.type === 'shoutout' && e.id)).toEqual(['vex'])
  })

  it('lends nothing when the current session is between sentences', () => {
    const ears = createEars(NAMES, DEFAULT_TOPICS, 0)
    ears.session(0)
    ears.hear([{ index: 3, text: 'Shout out to the chat', final: true }], 1000)
    expect(ears.spot(1, [{ index: 0, text: 'Vexaroth is here', final: false }], 1500)).toEqual([])
  })
})
