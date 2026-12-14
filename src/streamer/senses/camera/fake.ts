// A camera sense with no camera: it plays a scripted run of the same events the real one sends, for tests, for a
// headless browser, and for building the game without sitting in front of a webcam. It keeps the real one's timing
// shape: a permission prompt, the tracker loading, 2.5 s of calibration, then moods and poses about 30 times a second.
import { CALIBRATION_MS } from './calibration'
import { RESTING_POSE } from './pose'
import type {
  Calibration, CameraEvent, CameraProblem, CameraSense, CameraSnapshot, CameraStatus, FaceMood, FacePose, Mood,
} from './types'

export type FakeStep = {
  /** How long the step lasts, ms. */
  ms: number
  mood: FaceMood
  /** How big the expression is, 0..1 (CameraEvent's strength). By default 0.8 for happy and frustrated, 0.7 bored. */
  strength?: number
  /** The mouth moves as if talking. */
  talk?: boolean
  /** Where the head eases to over the step, -1..1 each (FacePose's ranges). */
  turn?: number
  tilt?: number
  nod?: number
}

export type FakeScript = {
  /** What the permission prompt does. Only 'granted' gets as far as the steps. */
  permission: 'granted' | 'refused' | 'hang' | 'unsupported' | 'failed'
  /** Skips calibration, as when this browser kept the player's resting face. */
  stored?: boolean
  /** Played in order once tracking starts, then again from the top. */
  steps: FakeStep[]
}

export const FAKE_SCRIPTS = {
  /** Every mood in turn, with talk, head turns and a spell away from the camera. */
  cycle: {
    permission: 'granted',
    steps: [
      { ms: 2500, mood: 'neutral', talk: true },
      { ms: 3000, mood: 'happy', talk: true, turn: 0.3 },
      { ms: 2000, mood: 'frustrated', nod: 0.2, turn: -0.2 },
      { ms: 3000, mood: 'happy', tilt: -0.3 },
      { ms: 4000, mood: 'bored', tilt: 0.45, nod: 0.3, turn: 0.35 },
      { ms: 2000, mood: 'away' },
    ],
  },
  /** The streamer's ideal: mostly happy with swings to frustrated, already calibrated. */
  swings: {
    permission: 'granted',
    stored: true,
    steps: [
      { ms: 4000, mood: 'happy', strength: 0.9, talk: true },
      { ms: 1500, mood: 'frustrated', strength: 0.7, talk: true },
      { ms: 3000, mood: 'happy', strength: 0.6, talk: true, turn: 0.2 },
      { ms: 1500, mood: 'frustrated', strength: 1, nod: 0.15 },
    ],
  },
  /** The player says no to the prompt. */
  refused: { permission: 'refused', steps: [] },
  /** The player never answers the prompt. */
  hang: { permission: 'hang', steps: [] },
  /** A browser with no camera support. */
  unsupported: { permission: 'unsupported', steps: [] },
  /** The camera opens but the tracker fails to download. */
  failed: { permission: 'failed', steps: [] },
} satisfies Record<string, FakeScript>

export type FakeScriptName = keyof typeof FAKE_SCRIPTS

/** How long the pretend prompt and tracker download take, ms. */
const ASK_MS = 400
const LOAD_MS = 600
const TICK_MS = 1000 / 30

export function createFakeCamera(script: FakeScript | FakeScriptName = 'cycle'): CameraSense {
  return new FakeCamera(typeof script === 'string' ? FAKE_SCRIPTS[script] : script)
}

const MESSAGES: Record<CameraStatus, string> = {
  off: 'Camera off.',
  asking: 'Waiting for permission to use the camera.',
  loading: 'Starting the face tracker.',
  calibrating: 'Reading your resting face. Relax and look at the screen.',
  tracking: 'Reading your expression.',
  refused: 'Camera access was refused.',
  unsupported: 'This browser cannot run the face tracker.',
  failed: 'The face tracker could not start.',
}

class FakeCamera implements CameraSense {
  private readonly listeners = new Set<(e: CameraEvent) => void>()
  private readonly script: FakeScript
  private readonly loopMs: number
  private timer: ReturnType<typeof setInterval> | null = null
  private startedAt = 0
  /** When the current calibration began, or null when none is running. */
  private calibratingFrom: number | null = null
  /** When the steps began playing. */
  private stepsFrom = 0
  private status: CameraStatus = 'off'
  private problem: CameraProblem | null = null
  private mood: FaceMood | null = null
  private strength = 0
  private pose: FacePose = RESTING_POSE
  private calibration: Calibration = 'none'
  private calibrationProgress = 0
  private talking = false
  private wantCalibration = false

  constructor(script: FakeScript) {
    this.script = script
    this.loopMs = script.steps.reduce((sum, s) => sum + s.ms, 0)
  }

  subscribe(listener: (e: CameraEvent) => void) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  snapshot(): CameraSnapshot {
    const m = this.mood
    const low = m === null ? 0 : 0.05
    const scores: Record<Mood, number> = { neutral: 0, happy: low, frustrated: low, bored: low }
    if (m && m !== 'away' && m !== 'neutral') scores[m] = 0.85
    const strengths = m === null ? { happy: 0, frustrated: 0 } : { happy: 0.1, frustrated: 0.1 }
    if (m === 'happy' || m === 'frustrated') strengths[m] = this.strength
    const running = this.status === 'tracking' || this.status === 'calibrating'
    return {
      status: this.status,
      problem: this.problem,
      message: this.problem === 'denied' ? 'Camera access was refused.' : MESSAGES[this.status],
      mood: m,
      confidence: m === null ? 0 : m === 'away' ? 1 : 0.85,
      strength: this.strength,
      pose: this.pose,
      scores,
      strengths,
      energy: m === null ? 0 : m === 'bored' ? 0.03 : this.talking ? 0.5 : 0.2,
      calibration: this.calibration,
      calibrationProgress: this.calibrationProgress,
      readingsPerSecond: running && m !== null ? 30 : 0,
      cap: 30,
      preview: null,
      refusedRequests: 0,
      delegate: running ? 'GPU' : null,
    }
  }

  start() {
    if (this.status !== 'off' && this.status !== 'refused' && this.status !== 'unsupported' && this.status !== 'failed')
      return
    if (this.script.permission === 'unsupported') return this.setStatus('unsupported', 'no-support')
    this.startedAt = performance.now()
    this.setStatus('asking')
    this.timer = setInterval(() => this.tick(), TICK_MS)
  }

  stop() {
    if (this.status === 'off') return
    this.halt()
    this.setStatus('off')
  }

  recalibrate() {
    if (this.status === 'tracking') this.beginCalibration(performance.now())
    else this.wantCalibration = true
  }

  private halt() {
    if (this.timer !== null) clearInterval(this.timer)
    this.timer = null
    this.mood = null
    this.strength = 0
    this.pose = RESTING_POSE
    this.calibratingFrom = null
  }

  private emit(e: CameraEvent) {
    for (const l of this.listeners) {
      try {
        l(e)
      } catch (err) {
        console.error('camera listener threw', err)
      }
    }
  }

  private setStatus(status: CameraStatus, problem: CameraProblem | null = null) {
    if (status === this.status && problem === this.problem) return
    this.status = status
    this.problem = problem
    const message = problem === 'denied' ? 'Camera access was refused.' : MESSAGES[status]
    this.emit({ type: 'status', status, problem, message, at: performance.now() })
  }

  private beginCalibration(now: number) {
    this.wantCalibration = false
    this.calibratingFrom = now
    this.calibration = 'measuring'
    this.calibrationProgress = 0
    this.setStatus('calibrating')
  }

  private tick() {
    const now = performance.now()
    const elapsed = now - this.startedAt
    const p = this.script.permission
    if (p === 'hang' || elapsed < ASK_MS) return
    if (p === 'refused') {
      this.halt()
      return this.setStatus('refused', 'denied')
    }
    if (this.status === 'asking') this.setStatus('loading')
    if (elapsed < ASK_MS + LOAD_MS) return
    if (p === 'failed') {
      this.halt()
      return this.setStatus('failed', 'tracker')
    }
    if (this.status === 'loading') {
      if (this.script.stored && !this.wantCalibration) {
        this.calibration = 'stored'
        this.stepsFrom = now
        this.setStatus('tracking')
      } else this.beginCalibration(now)
    }
    if (this.calibratingFrom !== null) {
      this.calibrationProgress = Math.min(1, (now - this.calibratingFrom) / CALIBRATION_MS)
      if (this.calibrationProgress < 1) return this.show(now, { ms: CALIBRATION_MS, mood: 'neutral' }, 0)
      this.calibratingFrom = null
      this.calibration = 'measured'
      this.stepsFrom = now
      this.setStatus('tracking')
    }
    if (!this.loopMs) return
    let into = (now - this.stepsFrom) % this.loopMs
    let i = 0
    while (into >= this.script.steps[i].ms) into -= this.script.steps[i++].ms
    const steps = this.script.steps
    this.show(now, steps[i], into / steps[i].ms, steps[(i || steps.length) - 1])
  }

  /** Emits the step's mood when it changes, and a pose `progress` (0..1) of the way through the step. */
  private show(now: number, step: FakeStep, progress: number, before?: FakeStep) {
    const strength = step.strength ?? DEFAULT_STRENGTH[step.mood]
    if (step.mood !== this.mood || strength !== this.strength) {
      const previous = this.mood
      this.mood = step.mood
      this.strength = strength
      const confidence = step.mood === 'away' ? 1 : 0.85
      this.emit({ type: 'mood', mood: step.mood, previous, confidence, strength, at: now })
    }
    this.talking = !!step.talk
    this.pose = poseFor(step, strength, before, progress, now)
    this.emit({ type: 'pose', pose: this.pose, at: now })
  }
}

const DEFAULT_STRENGTH: Record<FaceMood, number> = { happy: 0.8, frustrated: 0.8, bored: 0.7, neutral: 0, away: 0 }

const ease = (a: number, b: number, k: number) => a + (b - a) * (k < 0.3 ? k / 0.3 : 1)

/** A pose that acts the step's mood out, with a slow sway, blinks, and a flapping mouth while talking. */
function poseFor(step: FakeStep, strength: number, before: FakeStep | undefined, progress: number, t: number) {
  if (step.mood === 'away') return RESTING_POSE
  const blink = t % 4200 < 140 ? 0.1 : 1
  const pose: FacePose = {
    present: true,
    turn: ease(before?.turn ?? 0, step.turn ?? 0, progress) + Math.sin(t / 1300) * 0.05,
    tilt: ease(before?.tilt ?? 0, step.tilt ?? 0, progress) + Math.sin(t / 900) * 0.06,
    nod: ease(before?.nod ?? 0, step.nod ?? 0, progress) + Math.sin(t / 1700) * 0.04,
    mouthOpen: step.talk ? 0.15 + 0.4 * Math.abs(Math.sin(t / 95)) : 0,
    smile: 0,
    browLeft: 0,
    browRight: 0,
    eyeLeft: blink,
    eyeRight: blink,
  }
  if (step.mood === 'happy') Object.assign(pose, { smile: 0.3 + 0.7 * strength, browLeft: 0.3, browRight: 0.3 })
  if (step.mood === 'frustrated') Object.assign(pose, { browLeft: -strength, browRight: -0.9 * strength })
  if (step.mood === 'bored') Object.assign(pose, { eyeLeft: 0.45 * blink, eyeRight: 0.45 * blink, browLeft: -0.1 })
  return pose
}
