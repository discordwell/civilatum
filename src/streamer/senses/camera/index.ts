// The camera sense: the player's expression from their webcam, read in this browser and nowhere else.
//
//   const camera = new URLSearchParams(location.search).has('fakeCamera') ? createFakeCamera('cycle') : createCamera()
//   const off = camera.subscribe((e) => { if (e.type === 'mood') ...; if (e.type === 'pose') ... })
//   button.onclick = () => camera.start()   // fire-and-forget: never awaited, never throws
//
// Importing this file loads no tracker: MediaPipe and its 18 MB of wasm and model are fetched by the worker that
// start() creates, from our own site (streamer/face/ next to index.html).
export { createCamera, type CameraOptions } from './camera'
export { createFakeCamera, FAKE_SCRIPTS, type FakeScript, type FakeScriptName, type FakeStep } from './fake'
export { RESTING_POSE } from './pose'
export type {
  Calibration, CameraEvent, CameraProblem, CameraSense, CameraSnapshot, CameraStatus, FaceMood, FacePose, Mood,
} from './types'

// SPEC section 6 (coordinator, 2026-12-14): shown before any device is opened, "in these words or shorter".
export const PRIVACY_NOTICE =
  'Your microphone and camera are processed in this browser. Nothing is recorded or sent anywhere.'
