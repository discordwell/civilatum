// Decodes test-reel.json (see check/make-fixture.mjs) into frames the classifier takes. For tests only.
import { B, BLENDSHAPES, type Blendshape, type FaceFrame } from '../expression'
import type { Mood } from '../types'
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
