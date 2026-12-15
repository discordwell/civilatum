// The fake plays its script as the same events the real meter sends.
import { describe, expect, it } from 'vitest'
import { createFakeVoice, parseScript } from './fake'
import type { VoiceEvent } from './types'

function run(script: string, ms: number, opts: { calibrate?: boolean } = {}) {
  const fake = createFakeVoice({ script: parseScript(script), loop: false, clock: 'manual' })
  const events: VoiceEvent[] = []
  fake.subscribe((e) => events.push(e))
  void fake.start()
  if (opts.calibrate) fake.calibrate()
  fake.advance(ms)
  const readings = events.flatMap((e) => (e.type === 'reading' ? [e.reading] : []))
  return { fake, events, readings, types: events.filter((e) => e.type !== 'reading').map((e) => e.type) }
}

describe('the fake voice', () => {
  it('parses a script, skipping what it does not know', () => {
    expect(parseScript('talk:2000, quiet:1500,yell:800,hum:300,noise:1000:0.4,talk:x')).toEqual([
      { do: 'talk', ms: 2000, level: undefined },
      { do: 'quiet', ms: 1500 },
      { do: 'yell', ms: 800 },
      { do: 'noise', ms: 1000, level: 0.4 },
    ])
  })

  it('plays talk, a yell and silence as the meter would report them', () => {
    const { types, readings } = run('quiet:500,talk:1000,yell:500,quiet:2000,noise:1000', 5000)
    expect(types).toEqual(['status', 'talk-start', 'yell', 'talk-end'])
    expect(readings).toHaveLength(100) // 20 a second
    const at = (ms: number) => readings.find((r) => r.atMs === ms)!
    expect(at(1000)).toMatchObject({ talking: true, yelling: false })
    expect(at(1800)).toMatchObject({ talking: true, yelling: true })
    expect(at(2500).silentMs).toBe(500)
    expect(at(3500).silentMs).toBe(1500)
    expect(at(4500)).toMatchObject({ talking: false }) // noise is heard, not talk
    expect(at(4500).level).toBeGreaterThan(0)
  })

  it('calibrates after a second and a half of talk', () => {
    const { events, readings } = run('talk:2000,quiet:1000', 3000, { calibrate: true })
    const phases = events.flatMap((e) => (e.type === 'calibration' ? [e.calibration.phase] : []))
    expect(phases[0]).toBe('listening')
    expect(phases.at(-1)).toBe('done')
    expect(readings.at(-1)!.calibrated).toBe(true)
  })

  it('reports a refused microphone plainly, and never runs', async () => {
    const fake = createFakeVoice({ script: parseScript('talk:1000'), outcome: 'denied', clock: 'manual' })
    const status = await fake.start()
    expect(status).toMatchObject({ kind: 'unavailable', reason: 'denied' })
    expect(status.kind === 'unavailable' && status.message.length).toBeGreaterThan(10)
    fake.advance(1000)
    expect(fake.reading()).toBeNull()
  })

  it('stops, and starts again from the top of its script', () => {
    const { fake, events } = run('talk:1000,quiet:1000', 1500)
    fake.stop()
    fake.advance(500)
    const before = events.length
    void fake.start()
    fake.advance(100)
    expect(events.slice(before).map((e) => e.type)).toEqual(['status', 'talk-start', 'reading', 'reading'])
  })
})
