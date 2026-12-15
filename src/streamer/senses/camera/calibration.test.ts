import { describe, expect, it } from 'vitest'
import { CALIBRATION_MS, Calibrator, GIVE_UP_MS, parseBaseline, serializeBaseline } from './calibration'
import { B, BLENDSHAPES, POPULATION_BASELINE, type FaceFrame } from './expression'

function frame(t: number, set: { browDown?: number; yaw?: number } = {}): FaceFrame {
  const blend = new Float32Array(BLENDSHAPES.length).fill(0.05)
  blend[B.browDownLeft] = blend[B.browDownRight] = set.browDown ?? 0.05
  return { t, blend, head: { yaw: set.yaw ?? 0, pitch: 0, roll: 0 } }
}

/** Pushes frames at 30 a second until the calibrator finishes or `ms` pass. */
function run(c: Calibrator, from: number, ms: number, make: (t: number) => FaceFrame) {
  for (let t = from; t < from + ms; t += 33.3) {
    const step = c.push(make(t))
    if (step.done) return { at: t - from, baseline: step.baseline }
  }
  return null
}

describe('Calibrator', () => {
  it('reads the resting face from 2.5 s of a steady face', () => {
    const done = run(new Calibrator(), 0, 5000, (t) => frame(t, { browDown: 0.3 }))
    expect(done?.at).toBeGreaterThanOrEqual(CALIBRATION_MS - 40)
    expect(done?.at).toBeLessThan(CALIBRATION_MS + 100)
    expect(done?.baseline?.browDown).toBeCloseTo(0.3)
  })

  it('waits while no face is in view, and starts over when the head turns away', () => {
    const c = new Calibrator()
    run(c, 0, 1500, (t) => frame(t))
    expect(run(c, 1500, 2000, (t) => ({ t, blend: null, head: null }))).toBeNull()
    // The player turns to look at something else: what came before was not a resting face facing the screen.
    const done = run(c, 3500, 5000, (t) => frame(t, { yaw: 30 }))
    expect(done?.at).toBeGreaterThanOrEqual(CALIBRATION_MS - 40)
  })

  it('gives up after 15 s without a steady 2.5 s, so a typical face stands in', () => {
    const done = run(new Calibrator(), 0, 20_000, (t) => (Math.floor(t / 1000) % 2 ? frame(t) : frame(t, { yaw: 40 })))
    expect(done?.baseline).toBeNull()
    expect(done?.at).toBeGreaterThanOrEqual(GIVE_UP_MS - 40)
  })
})

describe('the stored resting face', () => {
  it('comes back as the numbers that were kept', () => {
    const face = { ...POPULATION_BASELINE, browDown: 0.4321, pitch: -12.5 }
    expect(parseBaseline(serializeBaseline(face))).toEqual(face)
  })

  it('is ignored when missing, broken, from another version, or not all numbers', () => {
    const good = JSON.parse(serializeBaseline(POPULATION_BASELINE))
    for (const text of [
      null, '', 'not json', '[]', '{"v":2,"face":{}}', JSON.stringify({ ...good, v: 2 }),
      JSON.stringify({ v: 1, face: { ...good.face, smile: 'x' } }), JSON.stringify({ v: 1, face: { smile: 0.1 } }),
    ])
      expect(parseBaseline(text)).toBeNull()
  })
})
