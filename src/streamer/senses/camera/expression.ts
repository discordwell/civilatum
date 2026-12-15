// Turns face tracker output into a mood the game can use: happy, frustrated, bored or neutral, or away when no face
// is in view. Pure: no DOM, no timers. Every frame carries its own time, so the same code runs live and over recorded
// frames. Fitted and measured in the face spike (.drafts/streamer/notes/spike-face.md); the numbers below come from it.
import type { FaceMood, Mood } from './types'

/** MediaPipe Face Landmarker's 52 blendshapes, in the order of its output's `index`. */
export const BLENDSHAPES = [
  '_neutral', 'browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'cheekPuff',
  'cheekSquintLeft', 'cheekSquintRight', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight',
  'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight',
  'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight', 'jawForward', 'jawLeft', 'jawOpen', 'jawRight',
  'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel', 'mouthLeft',
  'mouthLowerDownLeft', 'mouthLowerDownRight', 'mouthPressLeft', 'mouthPressRight', 'mouthPucker', 'mouthRight',
  'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'mouthSmileLeft', 'mouthSmileRight',
  'mouthStretchLeft', 'mouthStretchRight', 'mouthUpperUpLeft', 'mouthUpperUpRight', 'noseSneerLeft', 'noseSneerRight',
] as const
export type Blendshape = (typeof BLENDSHAPES)[number]
export const B = Object.fromEntries(BLENDSHAPES.map((n, i) => [n, i])) as Record<Blendshape, number>

/** Head rotation in degrees, in the camera's own unmirrored image. See pose.ts headOf for the signs. */
export type Head = { yaw: number; pitch: number; roll: number }

/** What the tracker saw in one camera frame. `blend` holds the 52 scores in BLENDSHAPES order. */
export type FaceFrame = { t: number; blend: ArrayLike<number>; head: Head } | { t: number; blend: null; head: null }

/** The few signals the classifier reads, each a combination of blendshapes. */
export const FEATURES = [
  'smile', 'cheek', 'browDown', 'browInnerUp', 'browOuterUp', 'frown', 'press', 'sneer', 'upperUp', 'squint',
  'blink', 'wide', 'jawOpen', 'gazeAway', 'gazeDown', 'pitch', 'roll', 'yaw', 'stretch', 'dimple',
] as const
export type Feature = (typeof FEATURES)[number]
export type Features = Record<Feature, number>

const avg = (b: ArrayLike<number>, l: Blendshape, r: Blendshape) => (b[B[l]] + b[B[r]]) / 2

export function features(b: ArrayLike<number>, head: Head): Features {
  return {
    smile: avg(b, 'mouthSmileLeft', 'mouthSmileRight'),
    cheek: avg(b, 'cheekSquintLeft', 'cheekSquintRight'),
    browDown: avg(b, 'browDownLeft', 'browDownRight'),
    browInnerUp: b[B.browInnerUp],
    browOuterUp: avg(b, 'browOuterUpLeft', 'browOuterUpRight'),
    frown: avg(b, 'mouthFrownLeft', 'mouthFrownRight'),
    press: avg(b, 'mouthPressLeft', 'mouthPressRight'),
    sneer: avg(b, 'noseSneerLeft', 'noseSneerRight'),
    upperUp: avg(b, 'mouthUpperUpLeft', 'mouthUpperUpRight'),
    squint: avg(b, 'eyeSquintLeft', 'eyeSquintRight'),
    blink: avg(b, 'eyeBlinkLeft', 'eyeBlinkRight'),
    wide: avg(b, 'eyeWideLeft', 'eyeWideRight'),
    jawOpen: b[B.jawOpen],
    // Both eyes turned the same way, sideways or up: looking off screen.
    gazeAway: Math.max(
      Math.min(b[B.eyeLookOutLeft], b[B.eyeLookInRight]),
      Math.min(b[B.eyeLookInLeft], b[B.eyeLookOutRight]),
      avg(b, 'eyeLookUpLeft', 'eyeLookUpRight'),
    ),
    gazeDown: avg(b, 'eyeLookDownLeft', 'eyeLookDownRight'),
    pitch: head.pitch,
    roll: head.roll,
    yaw: head.yaw,
    stretch: avg(b, 'mouthStretchLeft', 'mouthStretchRight'),
    dimple: avg(b, 'mouthDimpleLeft', 'mouthDimpleRight'),
  }
}

/** A resting face: the median of each feature over a stretch of frames. */
export type Baseline = Features

export function baselineOf(frames: readonly Features[]): Baseline {
  const out = {} as Baseline
  for (const k of FEATURES) {
    const v = frames.map((f) => f[k]).sort((a, b) => a - b)
    out[k] = v[v.length >> 1] ?? POPULATION_BASELINE[k]
  }
  return out
}

/**
 * A typical resting face: the median of every frame of the 32 dev actors' calibration clips in the face spike
 * (CREMA-D). It stands in until the player's own resting face is read.
 */
export const POPULATION_BASELINE: Baseline = {
  smile: 0.008, cheek: 0, browDown: 0.029, browInnerUp: 0.018, browOuterUp: 0.056, frown: 0, press: 0.056, sneer: 0,
  upperUp: 0.003, squint: 0.229, blink: 0.099, wide: 0.007, jawOpen: 0.03, gazeAway: 0.127, gazeDown: 0.277,
  pitch: -1.8, roll: -0.3, yaw: 0.9, stretch: 0.005, dimple: 0.006,
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
/** How far `x` has risen above `from`, as 0..1 of the way to `to`. */
const ramp = (x: number, from: number, to: number) => clamp01((x - from) / (to - from))

export type Scores = Record<Mood, number>
const ZERO: Scores = { neutral: 0, happy: 0, frustrated: 0, bored: 0 }

/** One class's logit: bias + sum of weight * (feature - resting value). */
export type Weights = { bias: number } & Partial<Features>
/** A three-way softmax over neutral (logit 0), happy and frustrated. */
export type Model = { happy: Weights; frustrated: Weights }

/**
 * Fitted by the face spike (scripts/score.ts fit) on 8,501 frames of 32 dev actors, each measured against their own
 * resting face. It reads only what speech moves little: no jaw, no lip stretch, since CREMA-D's angry lines are
 * shouted. cheekSquint and noseSneer are left out because MediaPipe outputs 0 for them on every frame.
 */
export const MODEL: Model = {
  happy: {
    bias: -2.18, smile: 4.837, squint: 1.539, browDown: -0.099, browInnerUp: 2.293,
    frown: -0.221, press: 1.248, upperUp: 2.24,
  },
  frustrated: {
    bias: -0.644, smile: 0.549, squint: 1.275, browDown: 4.68, browInnerUp: -0.353,
    frown: 0.634, press: -1.273, upperUp: 2.065,
  },
}

/** What a wide-open mouth moves by itself: the lips, the cheeks and with them the eyes' squint. */
const MOUTH_DRIVEN = new Set<Feature>(['smile', 'squint', 'frown', 'press', 'upperUp'])

function logit(w: Weights, f: Features, base: Baseline, gain: (k: Feature) => number = () => 1) {
  let s = w.bias
  for (const k of FEATURES) {
    const wk = w[k]
    if (wk !== undefined) s += wk * gain(k) * (f[k] - base[k])
  }
  return s
}

/** The bored signs a face shows in one frame: drooping lids, a yawn, a head dropped or propped, eyes off screen. */
function boredCues(f: Features, base: Baseline) {
  const d = (k: Feature) => f[k] - base[k]
  const droop = ramp(d('blink'), 0.2, 0.55) * (1 - ramp(d('smile'), 0.1, 0.3))
  const yawn = ramp(f.jawOpen, 0.45, 0.7) * ramp(d('blink') + d('squint'), 0.25, 0.6)
  const headDown = ramp(d('pitch'), 12, 25)
  const headTilt = ramp(Math.abs(d('roll')), 14, 28)
  const away = ramp(d('gazeAway'), 0.25, 0.55)
  return Math.max(yawn, droop, 0.9 * Math.max(headDown, headTilt), 0.8 * away)
}

/** How wide the mouth is open over rest, 0..1: a yell, a laugh, a big "what". */
const openOf = (f: Features, base: Baseline) => ramp(f.jawOpen - base.jawOpen, 0.25, 0.5)

/** The open-mouthed, brows-up face of a streamer yelling at a win, 0..1. Not when the brows scowl. */
function excitedOf(f: Features, base: Baseline) {
  const raise = Math.max(f.browInnerUp - base.browInnerUp, f.browOuterUp - base.browOuterUp)
  const scowl = ramp(f.browDown - base.browDown, 0.15, 0.35)
  return ramp(f.jawOpen - base.jawOpen, 0.3, 0.6) * ramp(raise, 0.15, 0.45) * (1 - scowl)
}

/**
 * Evidence for each mood in one frame, 0..1, measured against a resting face. Happy and frustrated are the fitted
 * softmax; the excited yell counts as happy too, since the model learned happy from smiles only. `stillness` (0..1,
 * how long the face has stayed still) is the main evidence for bored, since the spike's hand-built bored cues found
 * only 2 of 7 bored stills; the cues still count when they are strong.
 */
export function scoresOf(f: Features, base: Baseline, stillness = 0, model: Model = MODEL): Scores {
  // A yell opens the jaw wide and drags the lips and cheeks with it, which the model would read as a snarl. While the
  // mouth is wide open, frustration is read from the brows alone, so a yell is not anger unless the brows say so.
  const open = openOf(f, base)
  const zh = Math.exp(logit(model.happy, f, base))
  const zf = Math.exp(logit(model.frustrated, f, base, (k) => (MOUTH_DRIVEN.has(k) ? 1 - open : 1)))
  const frustrated = zf / (1 + zh + zf)
  const happy = Math.max(zh / (1 + zh + zf), excitedOf(f, base))
  const bored = clamp01(Math.max(stillness, boredCues(f, base)) * (1 - Math.max(happy, frustrated)))
  return { neutral: 0, happy, frustrated, bored }
}

export type Strengths = { happy: number; frustrated: number }

/**
 * How big the expression is, 0..1, measured from the resting face: a polite smile or a slight frown stays small.
 * Happy is the width of the grin, or the excited yell. Frustrated is the brows pulled down, helped by a raised upper
 * lip while the mouth is not yelling. The spike's acted happy lines grin by 0.47 to 0.86 over rest (quartiles), and
 * a grin of 0.45 is half strength here.
 */
export function strengthOf(f: Features, base: Baseline): Strengths {
  const d = (k: Feature) => f[k] - base[k]
  return {
    happy: Math.max(ramp(d('smile') + 0.5 * openOf(f, base) * Math.max(0, d('upperUp')), 0.2, 0.7), excitedOf(f, base)),
    frustrated: ramp(d('browDown') + 0.5 * (1 - openOf(f, base)) * Math.max(0, d('upperUp')), 0.1, 0.5),
  }
}

export type Reading = {
  /** The settled mood; null before the first frame. */
  mood: FaceMood | null
  /** The evidence for the settled mood, 0..1 (1 for away). */
  confidence: number
  /** How big the settled mood's expression is, 0..1: the grin or the scowl, or how bored. 0 for neutral and away. */
  strength: number
  /** The smoothed evidence for each mood, 0..1. */
  scores: Scores
  /** The smoothed size of each expression, 0..1. */
  strengths: Strengths
  /** 0..1: how much the face has been moving lately (see MoodTracker's trackEnergy). */
  energy: number
  /** A face has been in view within the last `lostAfterMs`. */
  present: boolean
  /** When the current mood began. */
  since: number
}

export type TrackerOptions = {
  /** Time constant of the filter on happy and frustrated and their strengths, ms. */
  fastMs: number
  /** Time constant of the filter on bored, ms: bored has to last. */
  slowMs: number
  /** A mood is entered when its smoothed score reaches this, and left when it falls below `exit`. */
  enter: number
  exit: number
  /**
   * Happy and frustrated also need an expression this big (strengthOf) to enter, and keep one over `bigExit` to hold.
   * 0 turns the size test off and leaves the fitted classifier alone.
   */
  big: number
  bigExit: number
  /**
   * A new mood must hold its claim this long before it replaces the current one, ms. It stakes the claim by crossing
   * the entry lines, then keeps it while its score stays over `exit` and its size over `big`.
   */
  dwellMs: number
  /** How long without a face before the reading says away, ms. */
  lostAfterMs: number
  /** Time constant of the resting face's drift toward the player's neutral frames, ms; 0 keeps it fixed. */
  adaptMs: number
  /** Energy under this counts as a still face. */
  stillBelow: number
  /** A face still for the first of these, ms, starts to read bored, and fully so by the second. */
  stillMs: [number, number]
}

/**
 * The spike tuned the filters on its dev reel: 250 ms and a 400 ms dwell cut label blips from 20.9 to 1.4 a minute.
 * Energy was measured on the spike's recorded readings of its dev and test reels at 28, 14 and 9 readings a second,
 * and reads the same at every rate. Its 288 talking clips, each played back and forth for 20 s, stayed above 0.10
 * (median 0.58) and never read bored. The bored stills MediaPipe finds settle at 0.002 to 0.09. A face that stops
 * moving falls under 0.12 within about 3 s and reads bored 8 to 10 s after it stopped, near the 10 s the game gives a
 * keyboard player's face (stream.md section 4). `big` 0.5 is the owner's rule (SPEC section 6): only a mugged
 * expression counts, a grin 0.45 over rest or brows 0.3 down. It reads CREMA-D's acted lines less often than the
 * classifier alone, by design. Lowered to 0.4 it matched their labels more often in Chrome (64% and 62% of settled
 * frames on the two held-out reels, against 62% and 59%), but named the wrong expression more often (7.5% and 9.9% of
 * frames, against 5.4% and 8.6%) and began naming expressions on neutral lines.
 */
export const DEFAULT_OPTIONS: TrackerOptions = {
  fastMs: 250, slowMs: 1200, enter: 0.5, exit: 0.3, dwellMs: 400, lostAfterMs: 600,
  // (user, 2026-12-14) "It should force you to have visibly angry or visibly excited expressions. I'm fine with it
  // making you look a little bit ridiculous while you're playing the damn thing."
  big: 0.5, bigExit: 0.25,
  adaptMs: 60_000, stillBelow: 0.12, stillMs: [1500, 4500],
}

/** A newly seen face starts with this energy, so a face is not called still before it has had time to move. */
const START_ENERGY = 0.25
/** Energy reads the face's motion over this much of the recent past, ms. */
const MOTION_WINDOW_MS = 1000
/** Fewer readings than this in the window say too little about its spread. */
const MOTION_MIN_READINGS = 5
/** Time constant of the filter on energy, ms: it bridges a pause between two sentences. */
const ENERGY_MS = 1500
/** The spread of the motion signals that counts as full energy. Talking faces spread about 0.3 (median). */
const FULL_SPREAD = 0.5

/** What talking, reacting and moving the head change: mouth, brows, and the head's angles in units of 30 degrees. */
const motionOf = (f: Features) => [f.smile, f.browDown, f.browInnerUp, f.jawOpen, f.yaw / 30, f.pitch / 30, f.roll / 30]

/** Follows one player over time: smooths the scores, holds a mood against flicker, and tracks the resting face. */
export class MoodTracker {
  readonly options: TrackerOptions
  /** Null while the player's resting face is unknown (being read): with nothing to measure from, a face is neutral. */
  private base: Baseline | null
  private smooth: Scores = { ...ZERO }
  private size: Strengths = { happy: 0, frustrated: 0 }
  private mood: FaceMood | null = null
  private since = 0
  /** A mood other than the current one, waiting out its dwell to be named. */
  private challenger: { mood: Exclude<Mood, 'neutral'>; at: number } | null = null
  /** When the current mood stopped being the one the evidence wants; null while it still is. */
  private displacedAt: number | null = null
  private lastT: number | null = null
  private lastFace: number | null = null
  /** The motion signals of the readings in the last MOTION_WINDOW_MS. */
  private recent: { t: number; motion: number[] }[] = []
  private energy = 0
  private stillFor = 0

  constructor(baseline: Baseline | null = POPULATION_BASELINE, options: Partial<TrackerOptions> = {}) {
    this.base = baseline && { ...baseline }
    this.options = { ...DEFAULT_OPTIONS, ...options }
  }

  /** The resting face the scores are measured against, or null while it is unknown. It drifts toward neutral frames. */
  get baseline(): Baseline | null {
    return this.base && { ...this.base }
  }

  /**
   * Measures from this resting face from now on, e.g. after a calibration; null while a new one is being read. Either
   * way the mood starts over from neutral (away stays away): what was read against the old face no longer counts.
   */
  calibrate(baseline: Baseline | null) {
    this.base = baseline && { ...baseline }
    this.smooth = { ...ZERO }
    this.size = { happy: 0, frustrated: 0 }
    this.challenger = null
    this.displacedAt = null
    this.stillFor = 0
    if (this.mood !== null && this.mood !== 'away' && this.mood !== 'neutral') {
      this.mood = 'neutral'
      this.since = this.lastT ?? 0
    }
  }

  push(frame: FaceFrame): Reading {
    const o = this.options
    const dt = this.lastT === null ? 0 : Math.max(0, frame.t - this.lastT)
    this.lastT = frame.t
    if (frame.blend === null) {
      if (this.lastFace === null || frame.t - this.lastFace >= o.lostAfterMs) {
        if (this.mood !== 'away') this.since = frame.t
        this.mood = 'away'
        this.smooth = { ...ZERO }
        this.size = { happy: 0, frustrated: 0 }
        this.challenger = null
        this.displacedAt = null
        this.recent = []
        this.energy = 0
        this.stillFor = 0
      }
      return this.reading(frame.t)
    }
    const f = features(frame.blend, frame.head)
    // The face is back only after the reading said away. A gap in the readings with no faceless frame in it is the
    // machine stalling, not the player leaving: the filters and the dwell carry on across it.
    const back = this.lastFace === null || this.mood === 'away'
    this.lastFace = frame.t
    if (back) {
      this.energy = START_ENERGY
      this.recent = []
    }
    this.trackEnergy(f, frame.t, back ? 0 : dt)
    const base = this.base
    if (base === null) {
      // Measured against a typical face instead, a player whose brows rest low would read as a full-strength scowl.
      // Nothing is read as an expression until the player's own resting face is in.
      this.decide(frame.t, back)
      return this.reading(frame.t)
    }
    const raw = scoresOf(f, base, ramp(this.stillFor, o.stillMs[0], o.stillMs[1]))
    const size = strengthOf(f, base)
    const fast = back ? 1 : 1 - Math.exp(-dt / o.fastMs)
    const slow = back ? 1 : 1 - Math.exp(-dt / o.slowMs)
    this.smooth.happy += (raw.happy - this.smooth.happy) * fast
    this.smooth.frustrated += (raw.frustrated - this.smooth.frustrated) * fast
    this.smooth.bored += (raw.bored - this.smooth.bored) * slow
    this.size.happy += (size.happy - this.size.happy) * fast
    this.size.frustrated += (size.frustrated - this.size.frustrated) * fast
    if (o.adaptMs > 0 && Math.max(raw.happy, raw.frustrated, raw.bored) < 0.15) {
      const a = 1 - Math.exp(-dt / o.adaptMs)
      for (const k of FEATURES) base[k] += (f[k] - base[k]) * a
    }
    this.decide(frame.t, back)
    return this.reading(frame.t)
  }

  /**
   * Energy is how widely the motion signals spread over the last second: their standard deviations, summed. A spread
   * does not depend on how many readings a second arrive. A speed per reading did: a still image's tracker jitter is
   * new in every reading, so it counted twice as much at 30 readings a second as at 15, and a still face read as
   * moving on a fast machine.
   */
  private trackEnergy(f: Features, t: number, dt: number) {
    const w = this.recent
    w.push({ t, motion: motionOf(f) })
    while (w[0].t < t - MOTION_WINDOW_MS) w.shift()
    if (dt <= 0 || w.length < MOTION_MIN_READINGS) return
    let spread = 0
    for (let k = 0; k < w[0].motion.length; k++) {
      let mean = 0
      for (const r of w) mean += r.motion[k]
      mean /= w.length
      let square = 0
      for (const r of w) square += (r.motion[k] - mean) ** 2
      spread += Math.sqrt(square / w.length)
    }
    this.energy += (clamp01(spread / FULL_SPREAD) - this.energy) * (1 - Math.exp(-dt / ENERGY_MS))
    const o = this.options
    if (this.energy < o.stillBelow) this.stillFor += dt
    else if (this.energy > o.stillBelow * 1.3) this.stillFor = 0
  }

  /** How big the mood's expression is now. */
  private strength(m: FaceMood | null) {
    return m === 'happy' || m === 'frustrated' ? this.size[m] : m === 'bored' ? this.smooth.bored : 0
  }

  private decide(t: number, back: boolean) {
    const o = this.options
    const s = this.smooth
    // Happy and frustrated count only when the expression is big enough to see across a room.
    const bigEnough = (m: Mood, line: number) => !o.big || (m !== 'happy' && m !== 'frustrated') || this.size[m] >= line
    let lead: Mood = 'neutral'
    for (const m of ['happy', 'frustrated', 'bored'] as const)
      if (s[m] >= o.enter && s[m] > s[lead] && bigEnough(m, o.big)) lead = m
    // While nothing else has entered, a mood keeps its claim as long as its score stays over the exit line: the current
    // mood, and a newcomer waiting out its dwell. Without the newcomer's hold, one frame of the classifier wavering
    // under the entry line restarted the dwell, and a big grin held while talking was not named in 3 s. The size the
    // owner's rule asks for must last the whole dwell, though: only a mood already named keeps it with less.
    const current = this.mood
    const holds = (m: FaceMood | null | undefined, sizeLine: number): m is Mood =>
      (m === 'happy' || m === 'frustrated' || m === 'bored') && s[m] >= o.exit && bigEnough(m, sizeLine)
    const newcomer = this.challenger?.mood
    const want: Mood =
      lead !== 'neutral' ? lead : holds(newcomer, o.big) ? newcomer : holds(current, o.bigExit) ? current : 'neutral'
    if (back || current === null || current === 'away') {
      this.mood = want
      this.since = t
      this.challenger = null
      this.displacedAt = null
      return
    }
    if (want === current) {
      this.challenger = null
      this.displacedAt = null
      return
    }
    // Two clocks, each the dwell long: one for the current mood losing its place, one for a newcomer earning one. With
    // one clock for every challenger, a mood that had lost all its evidence stayed for as long as neutral and another
    // mood kept trading places, each trade restarting the count: in the face spike's footage an angry line read happy
    // for most of a second after the smile had gone, and a scowl that flickered held a grin on screen for good.
    this.displacedAt ??= t
    if (want === 'neutral') this.challenger = null
    else if (this.challenger?.mood !== want) this.challenger = { mood: want, at: t }
    if (this.challenger && t - this.challenger.at >= o.dwellMs) {
      this.mood = this.challenger.mood
      this.since = t
      this.challenger = null
      this.displacedAt = null
    } else if (current !== 'neutral' && t - this.displacedAt >= o.dwellMs) {
      // The current mood is over. A newcomer still waiting keeps its own clock and is named when that runs out.
      this.mood = 'neutral'
      this.since = t
      this.displacedAt = null
    }
  }

  private reading(t: number): Reading {
    const s = this.smooth
    const m = this.mood
    const confidence =
      m === null ? 0 : m === 'away' ? 1 : m === 'neutral' ? 1 - Math.max(s.happy, s.frustrated, s.bored) : s[m]
    return {
      mood: m,
      confidence,
      strength: this.strength(m),
      scores: { ...s },
      strengths: { ...this.size },
      energy: this.energy,
      present: this.lastFace !== null && t - this.lastFace < this.options.lostAfterMs,
      since: this.since,
    }
  }
}
