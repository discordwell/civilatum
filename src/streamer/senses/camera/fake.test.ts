import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeCamera } from './fake'
import type { CameraEvent } from './types'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'performance'] })
})
afterEach(() => {
  vi.useRealTimers()
})

function listen(camera: ReturnType<typeof createFakeCamera>) {
  const events: CameraEvent[] = []
  camera.subscribe((e) => events.push(e))
  const of = <T extends CameraEvent['type']>(type: T) =>
    events.filter((e): e is Extract<CameraEvent, { type: T }> => e.type === type)
  return { events, of }
}

describe('the fake camera', () => {
  it('plays its script: the prompt, the download, calibration, then the moods in order with poses', () => {
    const camera = createFakeCamera({
      permission: 'granted',
      steps: [
        { ms: 1000, mood: 'happy', strength: 0.9 },
        { ms: 1000, mood: 'frustrated' },
        { ms: 1000, mood: 'away' },
      ],
    })
    const { of } = listen(camera)
    camera.start()
    vi.advanceTimersByTime(1000 + 2500 + 3000)
    expect(of('status').map((e) => e.status)).toEqual(['asking', 'loading', 'calibrating', 'tracking'])
    expect(of('mood').map((e) => [e.mood, e.strength])).toEqual([
      ['neutral', 0], ['happy', 0.9], ['frustrated', 0.8], ['away', 0],
    ])
    const poses = of('pose')
    // About 30 a second from calibration on.
    expect(poses.length).toBeGreaterThan(5.4 * 28)
    expect(poses.at(-1)?.pose.present).toBe(false)
    expect(camera.snapshot()).toMatchObject({ status: 'tracking', mood: 'away', calibration: 'measured' })
  })

  it('stops sending when stopped, and starts again', () => {
    const camera = createFakeCamera('swings')
    const { events } = listen(camera)
    camera.start()
    vi.advanceTimersByTime(3000)
    camera.stop()
    const sent = events.length
    vi.advanceTimersByTime(3000)
    expect(events.length).toBe(sent + 0)
    expect(camera.snapshot().status).toBe('off')
    camera.start()
    vi.advanceTimersByTime(2000)
    expect(camera.snapshot()).toMatchObject({ status: 'tracking', calibration: 'stored' })
  })

  it('acts out a refusal, an ignored prompt and a browser without support', () => {
    const refused = createFakeCamera('refused')
    refused.start()
    vi.advanceTimersByTime(1000)
    expect(refused.snapshot()).toMatchObject({ status: 'refused', problem: 'denied' })

    const hang = createFakeCamera('hang')
    hang.start()
    vi.advanceTimersByTime(60_000)
    expect(hang.snapshot().status).toBe('asking')
    hang.stop()
    expect(hang.snapshot().status).toBe('off')

    const unsupported = createFakeCamera('unsupported')
    expect(() => unsupported.start()).not.toThrow()
    expect(unsupported.snapshot()).toMatchObject({ status: 'unsupported', problem: 'no-support' })
  })

  it('keeps telling every listener when one of them throws', () => {
    const camera = createFakeCamera('cycle')
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    camera.subscribe(() => {
      throw new Error('a buggy listener')
    })
    const { events } = listen(camera)
    camera.start()
    expect(() => vi.advanceTimersByTime(4000)).not.toThrow()
    expect(events.some((e) => e.type === 'mood')).toBe(true)
    error.mockRestore()
  })
})
