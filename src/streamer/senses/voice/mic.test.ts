// The microphone sense where there is no microphone to be had: it says so, and never throws into the game.
// (Chrome's fake microphone drives the rest of it: bench/measure.mjs.)
import { describe, expect, it } from 'vitest'
import { createMicVoice } from './mic'
import type { VoiceEvent } from './types'

describe('the microphone sense without a microphone API', () => {
  it('reports that it cannot listen, in a sentence, and stops cleanly', async () => {
    const sense = createMicVoice()
    const events: VoiceEvent[] = []
    sense.subscribe((e) => events.push(e))
    const status = await sense.start()
    expect(status).toMatchObject({ kind: 'unavailable', reason: 'unsupported' })
    expect(status.kind === 'unavailable' && status.message).toMatch(/microphone/)
    expect(events.map((e) => e.type)).toEqual(['status'])
    expect(sense.shareStream()).toBeNull()
    sense.stop()
    expect(sense.status()).toEqual({ kind: 'off' })
  })

  it('keeps listening to the others when one listener throws', async () => {
    const sense = createMicVoice()
    const heard: string[] = []
    const quiet = console.error
    console.error = () => {}
    try {
      sense.subscribe(() => {
        throw new Error('a bug in the game')
      })
      sense.subscribe((e) => heard.push(e.type))
      await expect(sense.start()).resolves.toMatchObject({ kind: 'unavailable' })
    } finally {
      console.error = quiet
    }
    expect(heard).toEqual(['status'])
  })
})
