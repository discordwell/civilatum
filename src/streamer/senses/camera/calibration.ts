// Reading the player's resting face, and keeping it between sessions as numbers. Pure apart from the storage it is
// handed. No image is ever kept: a resting face is twenty numbers (the median of each feature).
import { FEATURES, baselineOf, features, type Baseline, type FaceFrame, type Features } from './expression'

/** How much face-in-view time the resting face is read over. */
export const CALIBRATION_MS = 2500
/** Past this without a steady 2.5 s, a typical resting face stands in. */
export const GIVE_UP_MS = 15_000
/** A head that turns or nods this far, in degrees, starts the reading over: that is not a resting face. */
const STEADY_DEG = 15

export type CalibrationStep = { done: false; progress: number } | { done: true; baseline: Baseline | null }

/** Collects a resting face from the frames it is shown. A frame without a face pauses it. */
export class Calibrator {
  private frames: Features[] = []
  private faceMs = 0
  private startedAt: number | null = null
  private lastFaceT: number | null = null

  push(frame: FaceFrame): CalibrationStep {
    this.startedAt ??= frame.t
    if (frame.blend !== null) {
      const f = features(frame.blend, frame.head)
      const first = this.frames[0]
      if (first && (Math.abs(f.yaw - first.yaw) > STEADY_DEG || Math.abs(f.pitch - first.pitch) > STEADY_DEG)) {
        this.frames = []
        this.faceMs = 0
      }
      // A gap in the frames counts for at most 200 ms, so a stalled camera does not finish the reading.
      if (this.frames.length && this.lastFaceT !== null) this.faceMs += Math.min(200, frame.t - this.lastFaceT)
      this.frames.push(f)
      this.lastFaceT = frame.t
    } else this.lastFaceT = null
    if (this.faceMs >= CALIBRATION_MS && this.frames.length >= 10)
      return { done: true, baseline: baselineOf(this.frames) }
    if (frame.t - this.startedAt >= GIVE_UP_MS) return { done: true, baseline: null }
    return { done: false, progress: Math.min(1, this.faceMs / CALIBRATION_MS) }
  }

  /** The resting face as far as it has been read: the median of the steady frames so far, or null before any. */
  estimate(): Baseline | null {
    return this.frames.length ? baselineOf(this.frames) : null
  }
}

/** Where the resting face is kept in this browser (the `streamer/` prefix SPEC section 9 gives Streamer Mode). */
export const RESTING_FACE_KEY = 'streamer/camera/resting-face'

export function serializeBaseline(b: Baseline): string {
  return JSON.stringify({ v: 1, face: Object.fromEntries(FEATURES.map((k) => [k, +b[k].toFixed(4)])) })
}

/** The stored resting face, or null when there is none or it is not one this version wrote. */
export function parseBaseline(text: string | null): Baseline | null {
  if (!text) return null
  try {
    const data: unknown = JSON.parse(text)
    if (typeof data !== 'object' || data === null || !('v' in data) || data.v !== 1 || !('face' in data)) return null
    const face = data.face as Record<string, unknown>
    const out = {} as Baseline
    for (const k of FEATURES) {
      const x = face?.[k]
      if (typeof x !== 'number' || !Number.isFinite(x)) return null
      out[k] = x
    }
    return out
  } catch {
    return null
  }
}
