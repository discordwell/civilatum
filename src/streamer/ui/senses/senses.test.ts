// Chrome's recognizer writes an odd name down its own way; chat's matcher and the bridge's words are other files.
import { expect, it } from 'vitest'
import { RAINBOW_VIEWERS } from '../../content/chat'
import { RAINBOW_HEARD } from '../../content/rainbowHeard'
import { createGame, dispatch, drainOutbox } from '../../sim/core'
import { CHAT } from '../../sim/systems/chat'
import { heardAction } from './map'

it("a rainbow name said aloud is a shout-out to chat's matcher in each spelling Chrome wrote it down in", () => {
  for (const { id: viewer, name, say } of RAINBOW_VIEWERS)
    for (const { heard } of RAINBOW_HEARD[viewer]?.voices ?? []) {
      const s = createGame(21)
      dispatch(s, { type: 'stream/senses', mic: 'speech', camera: false })
      dispatch(s, { type: 'clock/goLive' })
      s.chat.rainbow = { id: 777, viewer, name, say, text: '', at: 0, until: CHAT.rainbowSec, talk: 0 }
      dispatch(s, heardAction(heard, false)!)
      expect(drainOutbox(s).some((e) => e.type === 'chat/shoutout'), `${viewer}: "${heard}"`).toBe(true)
    }
})
