// Cuts the test fixtures from the face spike's recordings of its held-out test reel: what MediaPipe read, frame by
// frame, from 16 CREMA-D actors it was never fitted on (calibration clip, then neutral, happy, angry and disgusted
// lines), plus two stills cut from those clips. Every second recorded frame (15 a second, the rate the camera falls
// to on a slow machine), and only the blendshapes the classifier and the pose read, each as one byte.
// The second fixture keeps every recorded frame (about 28 a second) of the bored stills and one actor talking, at the
// spike's full precision, since a still face's tracker jitter is smaller than a byte's step and its pattern from one
// reading to the next is what a reading-rate bug feeds on.
//   node src/streamer/senses/camera/check/make-fixture.mjs [spike folder]
//   -> src/streamer/senses/camera/fixtures/test-reel.json, src/streamer/senses/camera/fixtures/stills.json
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

// The stills fixture. Each value is a little-endian int16: blendshapes times 10,000, head angles in hundredths of a
// degree. A still's first 400 ms are dropped: the tracker re-finding the face after the covered camera jumps there.
const STILL_SKIP_MS = 400
const STILL_KEEP_MS = 2500
const fullRate = []
const talking = segments.find((s) => s.set === 'crema' && s.kind === 'calib' && s.actor === '1058')
for (const s of [talking, ...segments.filter((s) => s.set === 'stills')]) {
  let recs = (bySeg.get(s.id) ?? []).filter((r) => r.blend && r.head)
  if (s.set === 'stills') {
    const t0 = recs[0]?.t ?? 0
    recs = recs.filter((r) => r.t - t0 >= STILL_SKIP_MS && r.t - t0 < STILL_SKIP_MS + STILL_KEEP_MS)
  }
  // MediaPipe finds no face in Bored_Man (a profile, head thrown back), and cannot hold the one in Bored_girl (its
  // mesh swings by tens of degrees from frame to frame): neither says anything about a still face.
  if (recs.length < 20 || s.clip === 'Bored_girl.jpg') continue
  const bytes = Buffer.alloc(recs.length * (index.length + 3) * 2)
  recs.forEach((r, i) => {
    const o = i * (index.length + 3) * 2
    const values = [...index.map((b) => r.blend[b] * 10_000), r.head.yaw * 100, r.head.pitch * 100, r.head.roll * 100]
    values.forEach((v, k) => bytes.writeInt16LE(Math.round(v), o + k * 2))
  })
  const ms = (recs.at(-1).t - recs[0].t) / (recs.length - 1)
  fullRate.push({ id: s.id, set: s.set, truth: s.truth, actor: s.actor ?? null, clip: s.clip ?? null,
    frameMs: +ms.toFixed(2), frames: bytes.toString('base64') })
}
const stillsPath = join(here, '../fixtures/stills.json')
writeFileSync(stillsPath, JSON.stringify({
  about: 'MediaPipe Face Landmarker 1.4.0 readings, every frame (about 28 a second), of the face spike held-out ' +
    'test reel: actor 1058 talking (CREMA-D, ODbL 1.0 + DbCL 1.0, Cao et al. 2014) and the bored stills from ' +
    'Wikimedia Commons (licences in the spike footage/sources.json), each still from 400 ms after it appeared, for ' +
    '2.5 s. Each frame: the shapes below as little-endian int16 of v * 10000, then yaw, pitch and roll as int16 of ' +
    'degrees * 100. Made by check/make-fixture.mjs.',
  shapes: SHAPES,
  segments: fullRate,
}) + '\n')
console.log(`${fullRate.length} segments -> ${stillsPath} (${readFileSync(stillsPath).length} bytes)`)
