// The camera sense in the browser: the webcam in, MediaPipe Face Landmarker in a module worker, moods and poses out.
// Nothing captured leaves the page: frames go to our own worker and are dropped there, the worker cannot reach the
// network (offline.ts), and the only thing kept is the resting face, as twenty numbers in this browser's storage.
import { Calibrator, RESTING_FACE_KEY, parseBaseline, serializeBaseline } from './calibration'
import type { FromWorker, ToWorker } from './detect'
import { MoodTracker, POPULATION_BASELINE, type FaceFrame, type Reading, type TrackerOptions } from './expression'
import { RESTING_POSE, poseOf } from './pose'
import { RateGovernor } from './rate'
import type {
  Calibration, CameraEvent, CameraProblem, CameraSense, CameraSnapshot, CameraStatus, FaceMood, FacePose,
} from './types'

const MESSAGES: Record<CameraStatus, string> = {
  off: 'Camera off.',
  asking: 'Waiting for permission to use the camera.',
  loading: 'Starting the face tracker.',
  calibrating: 'Reading your resting face. Relax and look at the screen.',
  tracking: 'Reading your expression.',
  refused: 'The camera could not be opened.',
  unsupported: 'This browser cannot run the face tracker.',
  failed: 'The face tracker stopped.',
}
const PROBLEMS: Record<CameraProblem, { status: CameraStatus; message: string }> = {
  denied: { status: 'refused', message: 'Camera access was refused.' },
  'no-camera': { status: 'refused', message: 'No camera was found.' },
  busy: { status: 'refused', message: 'The camera is in use by another app.' },
  insecure: { status: 'unsupported', message: 'Browsers give the camera only to secure (https) pages.' },
  'no-support': { status: 'unsupported', message: 'This browser cannot run the face tracker.' },
  tracker: { status: 'failed', message: 'The face tracker could not start.' },
  ended: { status: 'failed', message: 'The camera stopped.' },
}

/** getUserMedia's error names, as the browsers spell them, to what the player is told. */
function problemOf(err: unknown): CameraProblem {
  const name = err instanceof Error || err instanceof DOMException ? err.name : ''
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'no-camera'
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') return 'busy'
  return 'denied'
}

function missingSupport(): CameraProblem | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 'no-support'
  if (!window.isSecureContext) return 'insecure'
  if (typeof navigator.mediaDevices?.getUserMedia !== 'function') return 'no-support'
  const tracker = [typeof Worker, typeof OffscreenCanvas, typeof createImageBitmap]
  if (tracker.includes('undefined')) return 'no-support'
  return null
}

const CONSTRAINTS: MediaStreamConstraints = {
  video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' },
  audio: false,
}
/** A frame the worker has not answered in this long is given up on, so one lost message cannot stall the camera. */
const FRAME_TIMEOUT_MS = 2000
/** This many unreadable frames in a row means the tracker is broken (a lost GPU, say). */
const MAX_FRAME_ERRORS = 30
/** How often the drifting resting face is written back to storage. */
const SAVE_EVERY_MS = 30_000

type Storage = Pick<globalThis.Storage, 'getItem' | 'setItem'>

export type CameraOptions = {
  /**
   * The folder on our own site that serves the MediaPipe wasm and the face model, absolute, without a trailing slash.
   * By default `streamer/face` resolved against the page's base URI, since the site lives in a subfolder.
   */
  base?: string
  /** Where the resting face is kept between sessions; null keeps nothing. By default this browser's localStorage. */
  storage?: Storage | null
  /** Overrides for the mood filters (expression.ts DEFAULT_OPTIONS), e.g. `{ big: 0 }` to read without the rule
   * that only a mugged expression counts. */
  tracker?: Partial<TrackerOptions>
}

function defaultStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** The camera sense. Nothing is opened or downloaded until `start()`. */
export function createCamera(options: CameraOptions = {}): CameraSense {
  return new Camera(options)
}

class Camera implements CameraSense {
  private readonly listeners = new Set<(e: CameraEvent) => void>()
  private readonly options: CameraOptions
  /** Bumped by every start and stop: a callback from an older run sees a different number and drops its result. */
  private run = 0
  private status: CameraStatus = 'off'
  private problem: CameraProblem | null = null
  private message = MESSAGES.off
  private stream: MediaStream | null = null
  private video: HTMLVideoElement | null = null
  private worker: Worker | null = null
  private workerReady = false
  private delegate: 'GPU' | 'CPU' | null = null
  private tracker: MoodTracker
  private calibrator: Calibrator | null = null
  private calibration: Calibration = 'none'
  private calibrationProgress = 0
  private wantCalibration = false
  private reading: Reading | null = null
  /** The last mood event sent: its mood, strength in tenths, and time. */
  private told: { mood: FaceMood; step: number; at: number } | null = null
  private pose: FacePose = RESTING_POSE
  private governor = new RateGovernor()
  private cap: 30 | 15 = 30
  private inFlight: number | null = null
  private lastSent = -Infinity
  private frameErrors = 0
  private readings: number[] = []
  private savedAt = 0
  private refused = 0

  constructor(options: CameraOptions) {
    this.options = options
    // No resting face until this browser's stored one is loaded or a new one is read: until then a face reads neutral.
    this.tracker = new MoodTracker(null, options.tracker)
  }

  subscribe(listener: (e: CameraEvent) => void) {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }

  snapshot(): CameraSnapshot {
    const now = typeof performance === 'undefined' ? 0 : performance.now()
    const r = this.reading
    return {
      status: this.status,
      problem: this.problem,
      message: this.message,
      mood: r?.mood ?? null,
      confidence: r?.confidence ?? 0,
      strength: r?.strength ?? 0,
      pose: this.pose,
      scores: r?.scores ?? { neutral: 0, happy: 0, frustrated: 0, bored: 0 },
      strengths: r?.strengths ?? { happy: 0, frustrated: 0 },
      energy: r?.energy ?? 0,
      calibration: this.calibration,
      calibrationProgress: this.calibrationProgress,
      readingsPerSecond: this.readings.filter((t) => t > now - 1000).length,
      cap: this.cap,
      preview: this.stream,
      refusedRequests: this.refused,
      delegate: this.delegate,
    }
  }

  start() {
    if (this.status !== 'off' && this.status !== 'refused' && this.status !== 'unsupported' && this.status !== 'failed')
      return
    const run = ++this.run
    const lack = missingSupport()
    if (lack) return this.fail(lack)
    this.setStatus('asking')
    // The tracker downloads while the player answers the prompt; a refusal throws the download away.
    this.startWorker(run)
    let media: Promise<MediaStream>
    try {
      media = navigator.mediaDevices.getUserMedia(CONSTRAINTS)
    } catch (err) {
      media = Promise.reject(err)
    }
    // Never awaited: while the prompt is open this promise may not settle at all, and nothing waits on it.
    media.then(
      (stream) => this.onStream(run, stream),
      (err) => run === this.run && this.fail(problemOf(err)),
    )
  }

  stop() {
    if (this.status === 'off') return
    this.release()
    this.setStatus('off')
  }

  recalibrate() {
    if (this.status === 'tracking' || this.status === 'calibrating') this.beginCalibration()
    else this.wantCalibration = true
  }

  private emit(e: CameraEvent) {
    for (const l of this.listeners) {
      try {
        l(e)
      } catch (err) {
        // A listener's bug stays the listener's: the camera keeps running and the other listeners still hear.
        console.error('camera listener threw', err)
      }
    }
  }

  private setStatus(status: CameraStatus, problem: CameraProblem | null = null) {
    const message = problem ? PROBLEMS[problem].message : MESSAGES[status]
    if (status === this.status && problem === this.problem) return
    this.status = status
    this.problem = problem
    this.message = message
    this.emit({ type: 'status', status, problem, message, at: performance.now() })
  }

  private fail(problem: CameraProblem) {
    this.release()
    this.setStatus(PROBLEMS[problem].status, problem)
  }

  /** Lets go of the camera, the worker and every pending callback. */
  private release() {
    this.run++
    this.saveRestingFace()
    for (const track of this.stream?.getTracks() ?? []) track.stop()
    this.stream = null
    if (this.video) this.video.srcObject = null
    this.video = null
    this.worker?.terminate()
    this.worker = null
    this.workerReady = false
    this.delegate = null
    this.frameErrors = 0
    this.calibrator = null
    this.inFlight = null
    this.reading = null
    this.told = null
    this.pose = RESTING_POSE
    this.readings = []
  }

  private startWorker(run: number) {
    let worker: Worker
    try {
      worker = new Worker(new URL('./tracker.worker.ts', import.meta.url), { type: 'module' })
    } catch {
      return this.fail('tracker')
    }
    this.worker = worker
    worker.onmessage = (e: MessageEvent<FromWorker>) => run === this.run && this.onWorker(e.data)
    worker.onerror = (e) => {
      e.preventDefault()
      if (run === this.run) this.fail('tracker')
    }
    const base = this.options.base ?? new URL('streamer/face', document.baseURI).href
    worker.postMessage({ type: 'init', base } satisfies ToWorker)
  }

  private onStream(run: number, stream: MediaStream) {
    if (run !== this.run) {
      // Stopped, or started again, while the prompt was open: let this camera go at once.
      for (const track of stream.getTracks()) track.stop()
      return
    }
    this.stream = stream
    for (const track of stream.getVideoTracks())
      track.addEventListener('ended', () => run === this.run && this.fail('ended'))
    const video = document.createElement('video')
    video.muted = true
    video.playsInline = true
    video.srcObject = stream
    video.play().catch(() => {})
    this.video = video
    if (this.workerReady) this.beginTracking()
    else this.setStatus('loading')
    this.pump(run, video)
    this.watchFrames(run)
  }

  private onWorker(m: FromWorker) {
    if (m.type === 'ready') {
      this.workerReady = true
      this.delegate = m.delegate
      if (this.stream) this.beginTracking()
    } else if (m.type === 'error') this.fail('tracker')
    else if (m.type === 'blocked') this.refused++
    else if (m.type === 'frame-error') {
      this.inFlight = null
      if (++this.frameErrors >= MAX_FRAME_ERRORS) this.fail('tracker')
    } else if (m.type === 'detection') {
      this.frameErrors = 0
      const { t, blend, head } = m.d
      this.onDetection(blend && head ? { t, blend, head } : { t, blend: null, head: null })
    }
  }

  /** The camera and the tracker are both up: read the resting face, unless this session or this browser has one. */
  private beginTracking() {
    if (this.wantCalibration) return this.beginCalibration()
    if (this.calibration === 'measured' || this.calibration === 'stored') return this.setStatus('tracking')
    const stored = this.loadRestingFace()
    if (!stored) return this.beginCalibration()
    this.tracker.calibrate(stored)
    this.calibration = 'stored'
    this.setStatus('tracking')
  }

  private beginCalibration() {
    this.wantCalibration = false
    // Moods read while the player is asked to relax would be measured from a face that is being replaced: a face reads
    // neutral until the new one is in, as the fake's does.
    this.tracker.calibrate(null)
    this.calibrator = new Calibrator()
    this.calibration = 'measuring'
    this.calibrationProgress = 0
    this.setStatus('calibrating')
  }

  /** Sends camera frames to the worker, one at a time, at most `cap` a second. */
  private pump(run: number, video: HTMLVideoElement) {
    const next = () => {
      if (run !== this.run) return
      this.sendFrame(run, video)
      // requestVideoFrameCallback fires once per new camera frame; where it is missing, a timer polls at 60 Hz.
      if (typeof video.requestVideoFrameCallback === 'function') video.requestVideoFrameCallback(next)
      else setTimeout(next, 16)
    }
    next()
  }

  private sendFrame(run: number, video: HTMLVideoElement) {
    const now = performance.now()
    if (this.inFlight !== null && now - this.inFlight > FRAME_TIMEOUT_MS) this.inFlight = null
    const worker = this.worker
    if (!worker || !this.workerReady || this.inFlight !== null || video.readyState < 2) return
    if (now - this.lastSent < 1000 / this.cap - 4) return
    this.lastSent = now
    this.inFlight = now
    // The frame is copied into an ImageBitmap and handed to the worker, which closes it once read. A frame that
    // cannot be copied (the camera between frames) is skipped.
    new Promise<ImageBitmap>((resolve) => resolve(createImageBitmap(video))).then(
      (bitmap) => {
        if (run !== this.run) return bitmap.close()
        worker.postMessage({ type: 'frame', bitmap, t: now } satisfies ToWorker, [bitmap])
      },
      () => {
        if (run === this.run) this.inFlight = null
      },
    )
  }

  /** Watches the page's own animation frames: when they run late, readings drop to 15 a second. */
  private watchFrames(run: number) {
    let last: number | null = null
    const loop = (t: number) => {
      if (run !== this.run) return
      if (last !== null) this.governor.frame(t, t - last)
      last = t
      this.cap = this.governor.update(t)
      requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
  }

  private onDetection(frame: FaceFrame) {
    const now = performance.now()
    this.inFlight = null
    this.governor.trip(now, now - frame.t)
    this.readings.push(now)
    while (this.readings.length && this.readings[0] < now - 1000) this.readings.shift()
    if (this.calibrator) {
      const step = this.calibrator.push(frame)
      if (!step.done) this.calibrationProgress = step.progress
      else {
        this.calibrator = null
        this.calibrationProgress = 1
        this.calibration = step.baseline ? 'measured' : 'population'
        this.tracker.calibrate(step.baseline ?? POPULATION_BASELINE)
        if (step.baseline) this.saveRestingFace(true)
        this.setStatus('tracking')
      }
    }
    const r = this.tracker.push(frame)
    this.reading = r
    // While the resting face is read the pose is measured from the frames read so far, which are this player's face. A
    // typical face in its place drew low resting brows as a scowl for the whole calibration.
    const rest = this.tracker.baseline ?? this.calibrator?.estimate()
    if (frame.blend && rest) this.pose = poseOf(frame.blend, frame.head, rest)
    else if (!r.present) this.pose = RESTING_POSE
    this.emit({ type: 'pose', pose: this.pose, at: now })
    this.reportMood(r, now)
    if (now - this.savedAt > SAVE_EVERY_MS) this.saveRestingFace()
  }

  /** A mood event when the mood changes, or when its strength moves a tenth, at most four times a second. */
  private reportMood(r: Reading, now: number) {
    if (r.mood === null) return
    const last = this.told
    const step = Math.round(r.strength * 10)
    if (last && last.mood === r.mood && (last.step === step || now - last.at < 250)) return
    this.told = { mood: r.mood, step, at: now }
    this.emit({
      type: 'mood', mood: r.mood, previous: last?.mood ?? null, confidence: r.confidence, strength: r.strength, at: now,
    })
  }

  private loadRestingFace() {
    try {
      return parseBaseline(this.storage()?.getItem(RESTING_FACE_KEY) ?? null)
    } catch {
      return null
    }
  }

  /** Keeps the resting face, drift and all, once it is the player's own. */
  private saveRestingFace(force = false) {
    const face = this.tracker.baseline
    if (!face || (!force && this.calibration !== 'measured' && this.calibration !== 'stored')) return
    this.savedAt = typeof performance === 'undefined' ? 0 : performance.now()
    try {
      this.storage()?.setItem(RESTING_FACE_KEY, serializeBaseline(face))
    } catch {
      // Storage full or blocked: the next session reads the resting face again.
    }
  }

  private storage() {
    return this.options.storage === undefined ? defaultStorage() : this.options.storage
  }
}
