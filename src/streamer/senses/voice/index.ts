// The voice meter sense: the microphone as a meter (talking, loudness, yelling, silence, liveliness) with no speech
// model, a fake that plays a script of the same events, and the facecam corner's meter. Load it with import() when
// the player turns the microphone on. Turning these events into the sim's `stream/voice` action is the shell's job.
export type {
  Calibration,
  Processing,
  StartOptions,
  UnavailableReason,
  VoiceEvent,
  VoiceListener,
  VoiceReading,
  VoiceSense,
  VoiceSource,
  VoiceStatus,
} from './types'
export { createMicVoice, DEFAULT_PROCESSING, type MicOptions } from './mic'
export { createFakeVoice, DEMO_SCRIPT, parseScript, type FakeOptions, type FakeStep, type FakeVoice } from './fake'
export { MicMeter, micState, type MicMeterProps, type MicState } from './MicMeter'
export { useCalibration, useVoiceReading, useVoiceStatus } from './useVoice'
export { VOICE_TUNING } from './meter'

/** Shown before the microphone opens (SPEC section 6: "in these words or shorter"; this page has no camera). */
export const MIC_NOTICE = 'Your microphone is processed in this browser. Nothing is recorded or sent anywhere.'
