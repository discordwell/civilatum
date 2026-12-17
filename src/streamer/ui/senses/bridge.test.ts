// The bridge with the libraries' fakes behind it, as `?voice=fake&speech=fake&camera=fake` puts them: the sim's own
// action switches each sense on, its events reach the sim as actions, and a refusal falls back to keys.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { step } from '../../sim/core'
import { TICK_SEC } from '../../sim/types'
import { act, getState, newGame } from '../store'
import { SCRIPT_API, installSenses, senseStatus, voiceCalibration, voiceCalibrationLoudest } from './bridge'
import type { FakeChoice } from './fakes'

const toasts: string[] = []
vi.mock('../toasts', async (orig) => {
  const real = await orig<typeof import('../toasts')>()
  return { ...real, toast: (t: { title: string }) => void toasts.push(t.title) }
})

let stop: (() => void) | null = null
const fakes = (o: Partial<FakeChoice>): FakeChoice => ({ voice: null, speech: null, camera: null, ...o })
/** Lets the libraries load (real module loading, outside the fake clock), then plays `ms` of fake time. */
async function run(ms: number): Promise<void> {
  for (let i = 0; i < 4; i++) {
    await vi.dynamicImportSettled()
    await vi.advanceTimersByTimeAsync(ms / 4)
  }
}

beforeEach(() => {
  // The fakes keep time by performance.now() as well as by timers.
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date', 'performance'] })
  newGame(5)
  toasts.length = 0
})
afterEach(() => {
  stop?.()
  stop = null
  vi.useRealTimers()
})

describe('the senses bridge', () => {
  it("opens each sense when the sim's action switches it on, and turns its events into actions", async () => {
    stop = installSenses(fakes({ voice: '', speech: '', camera: 'swings' }))
    act({ type: 'clock/goLive' })
    act({ type: 'stream/senses', mic: 'speech', camera: true })
    await run(3000)
    expect([senseStatus('voice').phase, senseStatus('speech').phase, senseStatus('camera').phase]).toEqual(['on', 'on', 'on'])
    const s = getState()
    expect(s.senses.voice).toMatchObject({ speaking: true }) // the voice meter reports: the demo talks from 1 s
    expect(s.senses.camera).toMatchObject({ expr: 'happy', strength: 0.9 }) // the camera's mood, with its strength
    SCRIPT_API.say('yo quiet waffle')
    await run(2500)
    expect(s.senses.heard.flatMap((h) => h.words)).toEqual(expect.arrayContaining(['kuiet', 'wafle']))
  })

  it('closes a sense the sim switches off', async () => {
    stop = installSenses(fakes({ voice: '', camera: '' }))
    act({ type: 'stream/senses', mic: 'level', camera: true })
    await run(2000)
    act({ type: 'stream/senses', mic: 'off', camera: false })
    await run(100)
    expect([senseStatus('voice').phase, senseStatus('camera').phase]).toEqual(['off', 'off'])
  })

  it('runs the voice calibration the gear check asks for through the sim', async () => {
    stop = installSenses(fakes({ voice: '' }))
    act({ type: 'stream/senses', mic: 'level', camera: false })
    await run(500)
    act({ type: 'stream/calibrate', sense: 'voice' })
    expect(voiceCalibration()?.phase).toBe('listening')
  })

  it('keeps how high the level bar went while the latest calibration listened, from nothing at each start', async () => {
    stop = installSenses(fakes({ voice: '' }))
    act({ type: 'stream/senses', mic: 'level', camera: false })
    await run(500)
    act({ type: 'stream/calibrate', sense: 'voice' })
    expect(voiceCalibrationLoudest()).toBe(0)
    await run(2000) // the demo talks from 1 s
    expect(voiceCalibrationLoudest()).toBeGreaterThan(0.2)
    act({ type: 'stream/calibrate', sense: 'voice' })
    expect(voiceCalibrationLoudest()).toBe(0)
  })

  it('falls back to keys when the camera is refused, says so once, and the stream goes on', async () => {
    stop = installSenses(fakes({ camera: 'refused' }))
    act({ type: 'clock/goLive' })
    act({ type: 'stream/senses', mic: 'off', camera: true })
    await run(1000)
    expect(getState().senses.config.camera).toBe(false)
    expect(senseStatus('camera')).toMatchObject({ phase: 'refused', says: 'Camera access was refused.' })
    act({ type: 'stream/senses', mic: 'off', camera: true })
    await run(1000)
    expect(toasts).toEqual(['Camera access was refused.'])
    act({ type: 'stream/emote', expr: 'happy' })
    step(getState(), TICK_SEC)
    expect(getState().senses.expr).toBe('happy')
    expect(getState().clock.phase).toBe('live')
  })

  it('falls back to the meter and point and talk when speech is unavailable, and to keys when the mic is denied', async () => {
    stop = installSenses(fakes({ voice: '', speech: 'no-api' }))
    act({ type: 'stream/senses', mic: 'speech', camera: false })
    await run(1000)
    expect(getState().senses.config.mic).toBe('level')
    expect(senseStatus('voice').phase).toBe('on')
    expect(senseStatus('speech').phase).toBe('unavailable')
    stop()
    stop = installSenses(fakes({ voice: 'denied' }))
    act({ type: 'stream/senses', mic: 'level', camera: false })
    await run(1000)
    expect(getState().senses.config.mic).toBe('off')
    expect(senseStatus('voice').phase).toBe('refused')
    expect(toasts).toHaveLength(2)
  })
})
