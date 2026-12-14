// Cuts the test fixture from the face spike's recordings of its held-out test reel: what MediaPipe read, frame by
// frame, from 16 CREMA-D actors it was never fitted on (calibration clip, then neutral, happy, angry and disgusted
// lines), plus two stills cut from those clips. Every second recorded frame (15 a second, the rate the camera falls
// to on a slow machine), and only the blendshapes the classifier and the pose read, each as one byte.
//   node src/streamer/senses/camera/check/make-fixture.mjs [spike folder]
//   -> src/streamer/senses/camera/fixtures/test-reel.json
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const spike = process.argv[2] ?? join(here, '../../../../../../../.drafts/streamer/spikes/face')
const { records } = JSON.parse(readFileSync(join(spike, 'results/test-records.json'), 'utf8'))
const { segments } = JSON.parse(readFileSync(join(spike, 'footage/build/test.json'), 'utf8'))

// Kept in sync with expression.ts BLENDSHAPES and what features() and poseOf() read. cheekSquint and noseSneer are
// left out: MediaPipe reads 0 for them on every frame, and a missing shape decodes as 0.
const SHAPES = [
  'browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'eyeBlinkLeft',
  'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight', 'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft',
  'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight', 'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft',
  'eyeWideRight', 'jawOpen', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight',
  'mouthPressLeft', 'mouthPressRight', 'mouthSmileLeft', 'mouthSmileRight', 'mouthStretchLeft', 'mouthStretchRight',
  'mouthUpperUpLeft', 'mouthUpperUpRight',
]
const ALL = [
  '_neutral', 'browDownLeft', 'browDownRight', 'browInnerUp', 'browOuterUpLeft', 'browOuterUpRight', 'cheekPuff',
  'cheekSquintLeft', 'cheekSquintRight', 'eyeBlinkLeft', 'eyeBlinkRight', 'eyeLookDownLeft', 'eyeLookDownRight',
  'eyeLookInLeft', 'eyeLookInRight', 'eyeLookOutLeft', 'eyeLookOutRight', 'eyeLookUpLeft', 'eyeLookUpRight',
  'eyeSquintLeft', 'eyeSquintRight', 'eyeWideLeft', 'eyeWideRight', 'jawForward', 'jawLeft', 'jawOpen', 'jawRight',
  'mouthClose', 'mouthDimpleLeft', 'mouthDimpleRight', 'mouthFrownLeft', 'mouthFrownRight', 'mouthFunnel', 'mouthLeft',
  'mouthLowerDownLeft', 'mouthLowerDownRight', 'mouthPressLeft', 'mouthPressRight', 'mouthPucker', 'mouthRight',
  'mouthRollLower', 'mouthRollUpper', 'mouthShrugLower', 'mouthShrugUpper', 'mouthSmileLeft', 'mouthSmileRight',
  'mouthStretchLeft', 'mouthStretchRight', 'mouthUpperUpLeft', 'mouthUpperUpRight', 'noseSneerLeft', 'noseSneerRight',
]
const index = SHAPES.map((s) => ALL.indexOf(s))
if (index.includes(-1)) throw new Error('a blendshape name is misspelled')

const keep = (s) =>
  (s.set === 'crema' && (s.kind === 'calib' || (s.kind === 'test' && s.truth))) || s.set === 'control-stills'
const bySeg = new Map()
for (const r of records) if (typeof r.seg === 'number') (bySeg.get(r.seg) ?? bySeg.set(r.seg, []).get(r.seg)).push(r)

const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))
const deg = (v) => Math.max(-127, Math.min(127, Math.round(v))) + 128
const out = []
for (const s of segments.filter(keep)) {
  const recs = (bySeg.get(s.id) ?? []).filter((_, i) => i % 2 === 0)
  if (recs.length < 2) continue
  // A frame without a face is all 255s.
  const bytes = Buffer.alloc(recs.length * (index.length + 3), 255)
  recs.forEach((r, i) => {
    if (!r.blend || !r.head) return
    const o = i * (index.length + 3)
    index.forEach((b, k) => (bytes[o + k] = byte(r.blend[b])))
    bytes[o + index.length] = deg(r.head.yaw)
    bytes[o + index.length + 1] = deg(r.head.pitch)
    bytes[o + index.length + 2] = deg(r.head.roll)
  })
  const ms = (recs.at(-1).t - recs[0].t) / (recs.length - 1)
  out.push({
    id: s.id, kind: s.kind, set: s.set, truth: s.truth, actor: s.actor ?? null, clip: s.clip ?? null,
    frameMs: +ms.toFixed(2), frames: bytes.toString('base64'),
  })
}
const fixture = {
  about: 'MediaPipe Face Landmarker 1.4.0 readings of the face spike held-out test reel (CREMA-D, ODbL 1.0 + ' +
    'DbCL 1.0, Cao et al. 2014), every second frame. Each frame: the shapes below as round(v * 255), then yaw, ' +
    'pitch and roll as whole degrees + 128; a frame without a face is all 255. Made by check/make-fixture.mjs.',
  shapes: SHAPES,
  segments: out,
}
const path = join(here, '../fixtures/test-reel.json')
writeFileSync(path, JSON.stringify(fixture) + '\n')
const frames = out.reduce((n, s) => n + Buffer.from(s.frames, 'base64').length / (index.length + 3), 0)
console.log(`${out.length} segments, ${frames} frames, ${readFileSync(path).length} bytes -> ${path}`)
