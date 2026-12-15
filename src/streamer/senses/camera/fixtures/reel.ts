// Decodes test-reel.json and stills.json (see check/make-fixture.mjs) into frames the classifier takes. For tests only.
import { B, BLENDSHAPES, type Blendshape, type FaceFrame } from '../expression'
import type { Mood } from '../types'
import stills from './stills.json'
import data from './test-reel.json'

export type ReelSegment = {
  id: number
  kind: 'calib' | 'test'
  set: 'crema' | 'control-stills'
  /** What the actor was asked to show: CREMA-D's angry and disgusted lines are frustrated. */
  truth: Mood
  actor: string | null
  clip: string | null
  frameMs: number
  /** Times start at 0 at the segment's first frame. */
  frames: FaceFrame[]
}

export function loadReel(): ReelSegment[] {
  const shapes = data.shapes.map((s) => B[s as Blendshape])
  const size = shapes.length + 3
  return data.segments.map((s) => {
    const bytes = Uint8Array.from(atob(s.frames), (c) => c.charCodeAt(0))
    const frames: FaceFrame[] = []
    for (let i = 0; i * size < bytes.length; i++) {
      const o = i * size
      const t = i * s.frameMs
      if (bytes.subarray(o, o + size).every((b) => b === 255)) {
        frames.push({ t, blend: null, head: null })
        continue
      }
      const blend = new Float32Array(BLENDSHAPES.length)
      shapes.forEach((b, k) => (blend[b] = bytes[o + k] / 255))
      const head = { yaw: bytes[o + size - 3] - 128, pitch: bytes[o + size - 2] - 128, roll: bytes[o + size - 1] - 128 }
      frames.push({ t, blend, head })
    }
    const kind = s.kind as ReelSegment['kind']
    return { ...s, kind, set: s.set as ReelSegment['set'], truth: s.truth as Mood, frames }
  })
}

export type FullRateClip = {
  /** 'crema' for the actor talking, 'stills' for a bored still. */
  set: 'crema' | 'stills'
  clip: string
  /** The mean time between readings as recorded, about 28 a second. */
  frameMs: number
  /** Every reading, all with a face. Times start at 0. */
  frames: { t: number; blend: Float32Array; head: { yaw: number; pitch: number; roll: number } }[]
}

/** Every reading the spike recorded of actor 1058 talking and of the bored stills MediaPipe finds a face in. */
export function loadFullRate(): FullRateClip[] {
  const shapes = stills.shapes.map((s) => B[s as Blendshape])
  const size = shapes.length + 3
  return stills.segments.map((s) => {
    const bytes = Uint8Array.from(atob(s.frames), (c) => c.charCodeAt(0))
    const values = new DataView(bytes.buffer)
    const at = (i: number, k: number) => values.getInt16((i * size + k) * 2, true)
    const frames: FullRateClip['frames'] = []
    for (let i = 0; (i + 1) * size * 2 <= bytes.length; i++) {
      const blend = new Float32Array(BLENDSHAPES.length)
      shapes.forEach((b, k) => (blend[b] = at(i, k) / 10_000))
      const head = { yaw: at(i, size - 3) / 100, pitch: at(i, size - 2) / 100, roll: at(i, size - 1) / 100 }
      frames.push({ t: i * s.frameMs, blend, head })
    }
    return { set: s.set as FullRateClip['set'], clip: s.clip as string, frameMs: s.frameMs, frames }
  })
}
