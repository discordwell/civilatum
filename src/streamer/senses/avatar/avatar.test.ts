import { describe, expect, it } from 'vitest'
import { paint } from './paint'
import { restingMotion, rigTarget, stepRig, type Rig } from './rig'
import { CAMERA_REEL, MOOD_SWINGS, cueAt } from './script'
import { FACE_MOODS, type FaceMood, type PoseInput } from './types'

/** The rig 30 times a second for `secs` seconds, as a camera-rate caller would see it. */
const samples = (secs: number, at: (t: number) => Rig): Rig[] => {
  const out: Rig[] = []
  for (let i = 0; i < secs * 30; i++) out.push(at(i / 30))
  return out
}
const idle = (mood: FaceMood, secs: number) => samples(secs, (t) => rigTarget(null, mood, {}, t))
const posed = (pose: PoseInput, mood: FaceMood = 'neutral') => rigTarget(pose, mood, {}, 0)
/** The y of a translate(...) at the front of a transform attribute. */
const lift = (transform: string) => Number(/translate\(([-\d.]+) ([-\d.]+)\)/.exec(transform)?.[2])

describe('with only a mood (a keyboard player)', () => {
  it.each(FACE_MOODS)('%s blinks: the eyes shut and open again within ten seconds', (mood) => {
    const eyes = idle(mood, 10).map((r) => r.eyeL)
    const shutAt = eyes.findIndex((e) => e < 0.08)
    expect(shutAt).toBeGreaterThanOrEqual(0)
    expect(Math.max(...eyes.slice(shutAt))).toBeGreaterThan(0.3)
  })

  it.each(FACE_MOODS)('%s never holds the head still for two seconds', (mood) => {
    const rigs = idle(mood, 12)
    for (let i = 0; i + 60 <= rigs.length; i += 30) {
      const window = rigs.slice(i, i + 60)
      const range = (f: (r: Rig) => number) => Math.max(...window.map(f)) - Math.min(...window.map(f))
      expect(range((r) => r.yaw) + range((r) => r.pitch) + range((r) => r.roll)).toBeGreaterThan(1)
    }
  })

  it('happy bursts into a big laugh, frustrated into a full rage, bored into a yawn, and each calms down again', () => {
    const peak: Record<Exclude<FaceMood, 'neutral'>, keyof Rig> = { happy: 'laugh', frustrated: 'rage', bored: 'drop' }
    for (const [mood, ch] of Object.entries(peak) as [FaceMood, keyof Rig][]) {
      const v = idle(mood, 12).map((r) => r[ch])
      const top = v.indexOf(Math.max(...v))
      expect(v[top], `${mood} ${ch}`).toBeGreaterThan(0.95)
      expect(Math.min(...v.slice(top)), `${mood} calms`).toBeLessThan(0.3)
    }
  })

  it('neutral raises one brow now and then', () => {
    expect(Math.max(...idle('neutral', 12).map((r) => r.browL - r.browR))).toBeGreaterThan(0.6)
  })

  it('frustrated leans into the camera, bored sinks into the chair, happy and neutral sit up', () => {
    expect(Math.min(...idle('frustrated', 8).map((r) => r.lean))).toBeGreaterThan(0.8)
    expect(Math.min(...idle('bored', 8).map((r) => r.slump))).toBeGreaterThan(0.75)
    for (const mood of ['happy', 'neutral'] as const) expect(Math.max(...idle(mood, 8).map((r) => r.slump))).toBe(0)
  })
})

describe("a camera's pose", () => {
  it('drives the values it sets and leaves the rest to the idle', () => {
    const rigs = samples(10, (t) => rigTarget({ mouth: { open: 0.3 } }, 'happy', {}, t))
    expect(new Set(rigs.map((r) => r.open))).toEqual(new Set([0.3]))
    expect(Math.min(...rigs.map((r) => r.eyeL))).toBeLessThan(0.08)
  })

  it('clamps values to their documented ranges and ignores values that are not numbers', () => {
    const r = posed({ head: { yaw: 400, pitch: -400 }, mouth: { open: Number.NaN, smile: 7 } })
    expect([r.yaw, r.pitch, r.smile]).toEqual([45, -30, 1])
    expect(r.open).toBe(rigTarget(null, 'neutral', {}, 0).open)
  })

  it('opened all the way, the jaw drops much further than a real one', () => {
    const chin = (open: number) => {
      const d = paint(posed({ mouth: { open } }), 0).face.d
      return Math.max(...[...d.matchAll(/L126 ([\d.]+)/g)].map((m) => Number(m[1])))
    }
    // A real jaw's range is the first 60% of `open`; the last 40% is the cartoon's.
    expect(chin(1) - chin(0.6)).toBeGreaterThan(3 * (chin(0.6) - chin(0)))
  })

  it('both brows raised all the way leave the head; raised half way they stay on it', () => {
    const brows = (raise: number) => lift(paint(posed({ brows: { raiseScreenLeft: raise, raiseScreenRight: raise } }), 0)['browL-g'].transform)
    expect(brows(0.5)).toBe(0)
    // The brows sit at y 80 and the hairline about 20 above them: twice that is off the face, into the air.
    expect(brows(1)).toBeLessThan(-40)
  })

  it('a scowl with the mouth open turns the whole face red; a scowl with it shut does not', () => {
    const flush = (open: number) => paint(posed({ brows: { furrow: 1 }, mouth: { open } }, 'frustrated'), 0).flush
    expect(Number(flush(0.9).opacity)).toBeGreaterThan(0.8)
    expect(Number(flush(0.9).y)).toBeLessThan(60) // up past the eyes and brows
    expect(Number(flush(0).opacity)).toBe(0)
  })

  it('with no face in view the chair is empty, and the streamer comes back when the face does', () => {
    const settle = (present: boolean, m = restingMotion(posed({ present: !present }))) => {
      for (let i = 0; i < 180; i++) stepRig(m, posed({ present }), 1 / 60)
      return m
    }
    const gone = settle(false)
    expect(paint(gone.at, 3).who.visibility).toBe('hidden')
    expect(paint(settle(true, gone).at, 6).who.visibility).toBe('visible')
  })
})

describe('motion between readings', () => {
  it('follows a jump in the pose smoothly instead of snapping to it', () => {
    const m = restingMotion(posed({ head: { yaw: 0 } }))
    stepRig(m, posed({ head: { yaw: 40 } }), 1 / 60)
    expect(m.at.yaw).toBeLessThan(10)
    for (let i = 0; i < 60; i++) stepRig(m, posed({ head: { yaw: 40 } }), 1 / 60)
    expect(m.at.yaw).toBeCloseTo(40, 0)
  })

  it('the brows bounce as they leave the head', () => {
    const up = posed({ brows: { raiseScreenLeft: 1, raiseScreenRight: 1 } })
    const m = restingMotion(posed({}))
    let most = 0
    for (let i = 0; i < 120; i++) most = Math.max(most, stepRig(m, up, 1 / 60).at.fly)
    expect(most).toBeGreaterThan(1.05)
  })

  it('after a long pause (a hidden tab) it lands on the pose at once', () => {
    const m = restingMotion(posed({ head: { roll: 0 } }))
    stepRig(m, posed({ head: { roll: 30 } }), 2)
    expect(m.at.roll).toBe(30)
  })
})

describe('the scripted fake', () => {
  // (user, 2026-12-14) "the most entertaining is if you cycle between happy and frustrated a lot"
  it('the mood sequence goes happy, frustrated, happy and starts over', () => {
    expect([1, 7, 13, 19].map((t) => cueAt(MOOD_SWINGS, t).mood)).toEqual(['happy', 'frustrated', 'happy', 'happy'])
  })

  it('the camera reel leaves the chair and comes back', () => {
    const away = CAMERA_REEL.cues.findIndex((c) => c.pose?.present === false)
    expect(away).toBeGreaterThan(0)
    expect(CAMERA_REEL.cues.slice(away + 1).some((c) => c.pose?.present === true)).toBe(true)
  })
})
