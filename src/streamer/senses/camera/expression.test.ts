import { describe, expect, it } from 'vitest'
import {
  B, BLENDSHAPES, MoodTracker, POPULATION_BASELINE, baselineOf, features, strengthOf,
  type Baseline, type Blendshape, type FaceFrame,
} from './expression'
import { loadFullRate, loadReel, type FullRateClip, type ReelSegment } from './fixtures/reel'
import type { FaceMood } from './types'

const reel = loadReel()
const crema = reel.filter((s) => s.set === 'crema')
const restingFace = (s: ReelSegment) =>
  baselineOf(s.frames.flatMap((f) => (f.blend ? [features(f.blend, f.head)] : [])))

/**
 * Plays the recorded reel through a tracker the way the camera met it: a second of covered camera, an actor's resting
 * face read from their calibration clip, then their lines one after another. Returns every test frame's label.
 */
function playReel(tracker: MoodTracker) {
  const out: { segment: ReelSegment; at: number; mood: FaceMood }[] = []
  let t = 0
  for (const s of crema) {
    if (s.kind === 'calib') {
      for (let k = 0; k < 15; k++, t += 66.7) tracker.push({ t, blend: null, head: null })
      tracker.calibrate(restingFace(s))
    }
    for (const f of s.frames) {
      const mood = tracker.push({ ...f, t: t + f.t }).mood ?? 'away'
      if (s.kind === 'test') out.push({ segment: s, at: f.t, mood })
    }
    t += s.frames.length * s.frameMs
  }
  return out
}

/** Labels that show for under a second between two stretches of the same other label, per minute of footage. */
function blipsPerMinute(labels: FaceMood[], frameMs: number) {
  const runs: { mood: FaceMood; frames: number }[] = []
  for (const mood of labels) {
    const last = runs.at(-1)
    if (last?.mood === mood) last.frames++
    else runs.push({ mood, frames: 1 })
  }
  let blips = 0
  for (let i = 1; i < runs.length - 1; i++)
    if (runs[i].frames * frameMs < 1000 && runs[i - 1].mood === runs[i + 1].mood) blips++
  return blips / ((labels.length * frameMs) / 60_000)
}

/** A synthetic face: every shape at 0.02 unless set, lids at 0.1. */
function face(set: Partial<Record<Blendshape, number>> = {}) {
  const b = new Float32Array(BLENDSHAPES.length)
  BLENDSHAPES.forEach((n, i) => (b[i] = set[n] ?? 0.02))
  b[B.eyeBlinkLeft] = b[B.eyeBlinkRight] = set.eyeBlinkLeft ?? 0.1
  return b
}
const STRAIGHT = { yaw: 0, pitch: 0, roll: 0 }
const SMILE = { mouthSmileLeft: 0.85, mouthSmileRight: 0.85, eyeSquintLeft: 0.5, eyeSquintRight: 0.5 }

/** Feeds `ms` of frames at `hz` and returns the mood after each. */
function hold(t: MoodTracker, from: number, ms: number, blend: Float32Array | null, hz = 30) {
  const moods: (FaceMood | null)[] = []
  for (let at = from; at < from + ms; at += 1000 / hz)
    moods.push(t.push(blend ? { t: at, blend, head: STRAIGHT } : { t: at, blend: null, head: null }).mood)
  return moods
}

describe('the classifier on recorded faces (16 held-out actors, 15 readings a second)', () => {
  it('names the expression at least as often as the face spike measured', () => {
    // The fitted classifier alone, without the rule that only a mugged expression counts (tested below).
    const settled = playReel(new MoodTracker(undefined, { big: 0 })).filter((r) => r.at >= 1000)
    const right = settled.filter((r) => r.mood === r.segment.truth).length
    // The spike measured 68.1% of settled frames live in Chrome on this held-out reel, and its classifier scores
    // 70.1% replayed over exactly these fixture frames.
    expect(settled.length).toBeGreaterThan(1300)
    expect(right / settled.length).toBeGreaterThanOrEqual(0.7)
  })

  it("names the expression in most settled frames with the owner's big-expression rule on", () => {
    // The rule reads CREMA-D's acted lines that are not mugged as neutral, by design (SPEC section 6), so this is
    // lower than the classifier alone: 62.0% of these frames, where a tracker that followed the rule perfectly would
    // match 65.5% (next test).
    const settled = playReel(new MoodTracker()).filter((r) => r.at >= 1000)
    const right = settled.filter((r) => r.mood === r.segment.truth).length
    expect(right / settled.length).toBeGreaterThanOrEqual(0.6)
  })

  it("names an expression the face shows big, and reads the others neutral (the owner's rule)", () => {
    // CREMA-D's actors carry much of their anger in the voice: on 22 of these 48 expressive clips the face shows the
    // acted expression big (strengthOf against the actor's resting face, over the 0.5 line) in under half the settled
    // frames, and by the owner's rule those read neutral. A tracker that followed the rule perfectly would match
    // CREMA-D's labels on 65.5% of the settled frames. Here the target is the label where the face shows it big, and
    // neutral elsewhere: 80.4% (79.9% before a mood with no evidence left was let go on time).
    const big = new Map<ReelSegment, boolean>()
    let rest: Baseline | null = null
    for (const s of crema) {
      if (s.kind === 'calib') rest = restingFace(s)
      const { truth } = s
      const base = rest
      if (s.kind !== 'test' || !base || (truth !== 'happy' && truth !== 'frustrated')) continue
      const settled = s.frames.filter((f) => f.t >= 1000)
      const shown = settled.filter((f) => f.blend && strengthOf(features(f.blend, f.head), base)[truth] >= 0.5)
      big.set(s, shown.length >= settled.length / 2)
    }
    const settled = playReel(new MoodTracker()).filter((r) => r.at >= 1000)
    const target = (s: ReelSegment) => (big.get(s) === false ? 'neutral' : s.truth)
    const right = settled.filter((r) => r.mood === target(r.segment)).length
    expect(big.size).toBe(48)
    expect(right / settled.length).toBeGreaterThanOrEqual(0.78)
  })

  it('smooths away flicker that the raw per-frame reading has', () => {
    const smoothed = playReel(new MoodTracker()).map((r) => r.mood)
    const raw = playReel(new MoodTracker(undefined, { fastMs: 1, slowMs: 1, dwellMs: 0, exit: 0.5, bigExit: 0.5 }))
      .map((r) => r.mood)
    const frameMs = crema[1].frameMs
    expect(blipsPerMinute(raw, frameMs)).toBeGreaterThan(30)
    expect(blipsPerMinute(smoothed, frameMs)).toBeLessThan(4)
  })

  it('does not read a yelling mouth as frustrated unless the brows scowl', () => {
    // Every recorded frame of a shouted angry line with the jaw opened wide, with the brows put back at the actor's
    // rest: the mouth of a yell and nothing else. Each actor's yells are read against their own resting face.
    const yells: { rest: Baseline; frames: FaceFrame[] }[] = []
    for (const s of crema) {
      if (s.kind === 'calib') yells.push({ rest: restingFace(s), frames: [] })
      const actor = yells.at(-1)
      if (s.truth !== 'frustrated' || !actor) continue
      for (const f of s.frames) {
        if (!f.blend || f.blend[B.jawOpen] - actor.rest.jawOpen < 0.4) continue
        const blend = Float32Array.from(f.blend)
        blend[B.browDownLeft] = blend[B.browDownRight] = actor.rest.browDown
        blend[B.browInnerUp] = actor.rest.browInnerUp
        blend[B.browOuterUpLeft] = blend[B.browOuterUpRight] = actor.rest.browOuterUp
        actor.frames.push({ ...f, blend })
      }
    }
    expect(yells.reduce((n, y) => n + y.frames.length, 0)).toBeGreaterThan(50)
    // Both with the owner's big-expression rule and with the fitted classifier alone.
    for (const options of [{}, { big: 0 }]) {
      const moods = new Set<FaceMood | null>()
      const scowled = new Set<FaceMood | null>()
      for (const { rest, frames } of yells) {
        const yelling = new MoodTracker(rest, options)
        const scowling = new MoodTracker(rest, options)
        frames.forEach((f, i) => {
          moods.add(yelling.push({ ...f, t: i * 66.7 }).mood)
          const scowl = Float32Array.from(f.blend!)
          scowl[B.browDownLeft] = scowl[B.browDownRight] = 0.7
          scowled.add(scowling.push({ t: i * 66.7, blend: scowl, head: f.head! }).mood)
        })
      }
      expect(moods.has('frustrated')).toBe(false)
      expect(scowled.has('frustrated')).toBe(true)
    }
  })

  it('reads a still face as bored within ten seconds, but not a talking face or a held smile', () => {
    const play = (s: ReelSegment, ms: number) => {
      // Back and forth through the clip's frames, so the loop has no jump.
      const t = new MoodTracker(restingFace(crema[0]))
      const frames = s.frames.filter((f) => f.blend)
      const order = [...frames.keys(), ...[...frames.keys()].reverse()]
      const moods: FaceMood[] = []
      for (let i = 0, at = 0; at < ms; i++, at += s.frameMs)
        moods.push(t.push({ ...frames[order[i % order.length]], t: at }).mood!)
      return moods
    }
    const stillNeutral = reel.find((s) => s.set === 'control-stills' && s.truth === 'neutral')!
    const stillSmile = reel.find((s) => s.set === 'control-stills' && s.truth === 'happy')!
    const bored = play(stillNeutral, 10_000)
    expect(bored.at(-1)).toBe('bored')
    expect(bored.slice(0, Math.round(3000 / stillNeutral.frameMs))).not.toContain('bored')
    expect(play(stillSmile, 20_000)).not.toContain('bored')
    for (const talking of crema.filter((s) => s.kind === 'test' && s.truth === 'neutral'))
      expect(play(talking, 20_000)).not.toContain('bored')
  })
})

describe('a still face, recorded at the full reading rate', () => {
  const clips = loadFullRate()
  const talking = clips.find((c) => c.set === 'crema')!
  const rest = baselineOf(talking.frames.map((f) => features(f.blend, f.head)))

  /** Plays `clip` back and forth from `from` for `ms`, every `every`th reading, and returns each mood with its time. */
  function play(tracker: MoodTracker, clip: FullRateClip, from: number, ms: number, every: number) {
    const order = [...clip.frames, ...[...clip.frames].reverse()].filter((_, i) => i % every === 0)
    const out: { at: number; mood: FaceMood }[] = []
    for (let i = 0, at = from; at < from + ms; i++, at += clip.frameMs * every) {
      const f = order[i % order.length]
      out.push({ at, mood: tracker.push({ t: at, blend: f.blend, head: f.head }).mood! })
    }
    return out
  }

  it('reads bored within 12 s of the talking stopping, at 28, 14 and 9 readings a second', () => {
    // Tracker jitter on a still image is new in every reading. Energy read as a speed per reading counted it twice as
    // often at 30 readings a second as at 15, and in Chrome ABoredChild and Fed_up never read bored on a fast machine.
    const late: string[] = []
    for (const still of clips.filter((c) => c.set === 'stills'))
      for (const every of [1, 2, 3]) {
        const tracker = new MoodTracker(rest)
        play(tracker, talking, 0, 4000, every)
        const bored = play(tracker, still, 4000, 12_000, every).find((r) => r.mood === 'bored')
        if (!bored) late.push(`${still.clip} at ${Math.round(1000 / (still.frameMs * every))} a second`)
      }
    expect(late).toEqual([])
  })

  it('never reads the actor talking as bored, at any of those rates', () => {
    for (const every of [1, 2, 3])
      expect(play(new MoodTracker(rest), talking, 0, 20_000, every).map((r) => r.mood)).not.toContain('bored')
  })
})

describe('MoodTracker', () => {
  it('says away within a second of the face leaving, at 30 and at 15 readings a second', () => {
    for (const hz of [30, 15]) {
      const t = new MoodTracker()
      hold(t, 0, 1500, face(SMILE), hz)
      const after = hold(t, 1500, 1500, null, hz)
      const firstAway = after.indexOf('away') * (1000 / hz)
      expect(firstAway).toBeGreaterThanOrEqual(0)
      expect(firstAway).toBeLessThan(1000)
      // A frame or two without a face is a blink of the tracker, not the player leaving.
      expect(firstAway).toBeGreaterThan(300)
    }
  })

  it('counts only a mugged expression: a polite smile or a slight frown reads neutral (SPEC section 6)', () => {
    const after = (blend: Float32Array) => {
      const t = new MoodTracker()
      hold(t, 0, 1000, face())
      return hold(t, 1000, 2000, blend).at(-1)
    }
    expect(after(face({ mouthSmileLeft: 0.35, mouthSmileRight: 0.35, eyeSquintLeft: 0.35, eyeSquintRight: 0.35 })))
      .toBe('neutral')
    expect(after(face(SMILE))).toBe('happy')
    expect(after(face({ browDownLeft: 0.2, browDownRight: 0.2 }))).toBe('neutral')
    expect(after(face({ browDownLeft: 0.7, browDownRight: 0.7 }))).toBe('frustrated')
    // The open-mouthed, brows-up yell at a win is excited too.
    expect(after(face({ jawOpen: 0.75, browInnerUp: 0.6, browOuterUpLeft: 0.5, browOuterUpRight: 0.5 }))).toBe('happy')
  })

  it('reports how big the expression is', () => {
    const t = new MoodTracker()
    hold(t, 0, 1000, face())
    hold(t, 1000, 1500, face(SMILE))
    const grin = t.push({ t: 2500, blend: face(SMILE), head: STRAIGHT })
    const wider = face({ ...SMILE, mouthSmileLeft: 0.6, mouthSmileRight: 0.6 })
    hold(t, 2533, 1500, wider)
    const smaller = t.push({ t: 4033, blend: wider, head: STRAIGHT })
    expect(grin.mood).toBe('happy')
    expect(grin.strength).toBeGreaterThan(0.9)
    expect(smaller.mood).toBe('happy')
    expect(smaller.strength).toBeLessThan(grin.strength)
    expect(hold(t, 4066, 3000, face()).at(-1)).toBe('neutral')
    expect(t.push({ t: 7100, blend: face(), head: STRAIGHT }).strength).toBe(0)
  })

  it('does not jump to a new mood on the first frame after the readings stall', () => {
    // A busy machine can hold the tracker's readings back for most of a second while the face never left. Seen in
    // Chrome under load: frustrated, happy, frustrated within 0.1 s.
    const t = new MoodTracker()
    hold(t, 0, 1500, face(SMILE))
    const scowl = face({ browDownLeft: 0.8, browDownRight: 0.8 })
    const after = [t.push({ t: 2200, blend: scowl, head: STRAIGHT }).mood, ...hold(t, 2233, 300, face(SMILE))]
    expect(after).not.toContain('frustrated')
  })

  it('reads a held smile as happy, and a single-frame grimace not at all', () => {
    const t = new MoodTracker()
    const moods = [...hold(t, 0, 1000, face()), ...hold(t, 1000, 34, face(SMILE)), ...hold(t, 1034, 1000, face())]
    expect(new Set(moods)).toEqual(new Set(['neutral']))
    expect(hold(t, 2034, 1500, face(SMILE)).at(-1)).toBe('happy')
  })

  it('names a big grin held while talking, though its evidence dips for a few frames every 300 ms', () => {
    // A newcomer mood used to restart its 400 ms dwell whenever its score fell under the entry line for one frame, so
    // this grin, big all the while, was never named in 3 s. It keeps its claim while its score is over the exit line.
    const t = new MoodTracker()
    hold(t, 0, 1000, face())
    const grin = (s: number) => face({ mouthSmileLeft: s, mouthSmileRight: s, eyeSquintLeft: 0.4, eyeSquintRight: 0.4 })
    const moods: (FaceMood | null)[] = []
    for (let i = 0, at = 1000; at < 4000; i++, at += 1000 / 30)
      moods.push(t.push({ t: at, blend: grin(i % 9 < 6 ? 0.7 : 0.3), head: STRAIGHT }).mood)
    const named = moods.indexOf('happy') * (1000 / 30)
    expect(named).toBeGreaterThanOrEqual(400)
    expect(named).toBeLessThan(1000)
  })

  it('lets a grin go within a second of it ending, though a scowl flickers on and off meanwhile', () => {
    // The dwell kept one clock for every challenger: neutral, the flickering scowl, then neutral again each restarted it,
    // and the grin stayed on screen for good. In the face spike's footage an angry line read happy for most of a second
    // after the actor's smile had gone.
    const t = new MoodTracker()
    hold(t, 0, 1000, face())
    expect(hold(t, 1000, 1500, face(SMILE)).at(-1)).toBe('happy')
    const scowl = face({ browDownLeft: 0.8, browDownRight: 0.8 })
    const moods: (FaceMood | null)[] = []
    for (let i = 0, at = 2500; at < 5500; i++, at += 1000 / 30)
      moods.push(t.push({ t: at, blend: i % 12 < 6 ? scowl : face(), head: STRAIGHT }).mood)
    const gone = moods.findIndex((m) => m !== 'happy')
    expect(gone).toBeGreaterThan(0)
    expect(gone * (1000 / 30)).toBeLessThan(1000)
    // A scowl that never lasts the dwell is not named either.
    expect(new Set(moods.slice(gone))).toEqual(new Set(['neutral']))
  })

  it('does not name a half smile that flashes to a big grin for a frame or two at a time', () => {
    // The owner's rule must hold for the whole dwell: a size that only touches the big line is not a mugged face.
    const t = new MoodTracker()
    hold(t, 0, 1000, face())
    const grin = (s: number) => face({ mouthSmileLeft: s, mouthSmileRight: s, eyeSquintLeft: 0.4, eyeSquintRight: 0.4 })
    const moods = new Set<FaceMood | null>()
    for (let i = 0, at = 1000; at < 4000; i++, at += 1000 / 30)
      moods.add(t.push({ t: at, blend: grin(i % 8 < 2 ? 0.85 : 0.4), head: STRAIGHT }).mood)
    expect(moods).toEqual(new Set(['neutral']))
  })

  it('reads a face as neutral until it has a resting face, and starts over from neutral with a new one', () => {
    // Measured against a typical face, these resting brows are a full-strength scowl. Before the player's own resting
    // face is read there is nothing to measure them from.
    const lowBrows = face({ browDownLeft: 0.55, browDownRight: 0.55, mouthUpperUpLeft: 0.2, mouthUpperUpRight: 0.2 })
    const t = new MoodTracker(null)
    expect(new Set(hold(t, 0, 3000, lowBrows))).toEqual(new Set(['neutral']))
    expect(t.push({ t: 3000, blend: lowBrows, head: STRAIGHT }).strength).toBe(0)
    t.calibrate(baselineOf(Array.from({ length: 30 }, () => features(lowBrows, STRAIGHT))))
    expect(new Set(hold(t, 3033, 3000, lowBrows))).toEqual(new Set(['neutral']))
    // A mood read against the old face ends with it.
    hold(t, 6066, 1500, face({ browDownLeft: 0.95, browDownRight: 0.95 }))
    expect(t.push({ t: 7566, blend: face(), head: STRAIGHT }).mood).toBe('frustrated')
    t.calibrate(null)
    expect(t.push({ t: 7600, blend: face(), head: STRAIGHT }).mood).toBe('neutral')
  })

  it('reads a resting scowl as neutral once that face is its resting face', () => {
    const resting = face({ browDownLeft: 0.55, browDownRight: 0.55, mouthUpperUpLeft: 0.2, mouthUpperUpRight: 0.2 })
    expect(hold(new MoodTracker(POPULATION_BASELINE), 0, 2000, resting).at(-1)).toBe('frustrated')
    const calibrated = new MoodTracker(baselineOf(Array.from({ length: 30 }, () => features(resting, STRAIGHT))))
    expect(hold(calibrated, 0, 2000, resting).at(-1)).toBe('neutral')
  })
})
