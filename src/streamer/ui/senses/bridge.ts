// The bridge between the player's devices and the game (SPEC 11). It owns the one live instance of each sense, loads
// each library with import() only once the player turns that sense on, and turns its events into the sim's actions:
// stream/voice, stream/heard and stream/face. The switch is the sim's own action, stream/senses: the bridge follows
// senses.config, so a script's act() turns a sense on exactly as the gear check's button does. A refused, missing or
// failed device switches its sense back off with that same action, says why once, and the stream goes on with keys.
//
// Nothing the microphone or camera captures leaves this browser: the libraries process it here, the speech engine is
// the on-device one only, and the bridge passes on words, levels and moods, never audio or video.
import { useSyncExternalStore } from 'react'
import type { CameraEvent, CameraSense, FacePose } from '../../senses/camera/types'
import type { FakeLine } from '../../senses/speech/fake'
import type { SpeechEvent, SpeechSense, SpeechSupport } from '../../senses/speech/types'
import type { Calibration, VoiceEvent, VoiceReading, VoiceSense, VoiceStatus } from '../../senses/voice/types'
import type { PoseInput } from '../../senses/avatar/types'
import type { Mic } from '../../sim/systems/senses/types'
import type { GameEvent } from '../../sim/types'
import { act, getState, onEvents } from '../store'
import { toast } from '../toasts'
import { isDevSession } from '../url'
import { cameraScript, fakeChoice, speechFakeOptions, voiceOutcome, type FakeChoice, type SenseKind } from './fakes'
import { avatarPose, faceAction, heardAction, namesOnScreen, voiceAction, voiceDue, type VoiceSent } from './map'

export type { SenseKind }

/**
 * Where one sense is. off: not on. loading: its library is being fetched. asking: the browser's permission prompt.
 * starting: the device is open and the sense is getting ready (the speech model, the face tracker, the resting face).
 * on: working. refused, unavailable, failed: it could not start, and `says` tells the player why.
 */
export type Phase = 'off' | 'loading' | 'asking' | 'starting' | 'on' | 'refused' | 'unavailable' | 'failed'

export interface SenseStatus {
  phase: Phase
  /** One plain sentence for the player. */
  says: string
  /** A scripted fake stands in for the device. */
  fake: boolean
}

const OFF_SAYS: Record<SenseKind, string> = {
  voice: 'Microphone off.',
  speech: 'Speech recognition off.',
  camera: 'Camera off.',
}

// ---------- the statuses the gear check and the top bar draw ----------

let fakes: FakeChoice = { voice: null, speech: null, camera: null }
let statuses: Record<SenseKind, SenseStatus> = {
  voice: { phase: 'off', says: OFF_SAYS.voice, fake: false },
  speech: { phase: 'off', says: OFF_SAYS.speech, fake: false },
  camera: { phase: 'off', says: OFF_SAYS.camera, fake: false },
}
const listeners = new Set<() => void>()

function setStatus(kind: SenseKind, phase: Phase, says: string): void {
  const was = statuses[kind]
  if (was.phase === phase && was.says === says) return
  statuses = { ...statuses, [kind]: { phase, says, fake: fakes[kind] !== null } }
  for (const l of listeners) l()
}

/** Every sense's status; re-renders the caller when one changes. */
export function useSenses(): Record<SenseKind, SenseStatus> {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => void listeners.delete(l)
    },
    () => statuses,
    () => statuses,
  )
}

export const senseStatus = (kind: SenseKind): SenseStatus => statuses[kind]

const failedPhase = (p: Phase): boolean => p === 'refused' || p === 'unavailable' || p === 'failed'

/** A sense the player cannot use: said once in plain words, as a toast; the gear check keeps saying it. */
const toasted = new Set<string>()
function giveUp(kind: SenseKind, phase: 'refused' | 'unavailable' | 'failed', says: string, instead: string): void {
  setStatus(kind, phase, says)
  const key = `${kind}:${says}`
  if (toasted.has(key)) return
  toasted.add(key)
  toast({ title: says, detail: instead, tone: 'wait' })
}

/** What the keyboard does instead, for each sense that will not start. */
export const INSTEAD: Record<SenseKind, string> = {
  voice: 'Talk with the Say box instead: mash keys into it and press Enter.',
  speech: 'The microphone still works as a meter: point at a name and talk to shout it out.',
  camera: 'Your face is on the keys instead: = grins, - rages.',
}

// ---------- the live senses ----------

let voice: VoiceSense | null = null
let speech: SpeechSense | null = null
let camera: CameraSense | null = null
/** The microphone track speech listens on: clones of the voice meter's, owned here. */
let shared: MediaStream | null = null
let pose: FacePose | null = null
let lastVoice: VoiceSent = { at: 0, talking: false, yell: false }
/** Bumped whenever a sense is switched, so a start that finishes after a stop backs out. */
const generation: Record<SenseKind, number> = { voice: 0, speech: 0, camera: 0 }
/** Lines a script asked the speech fake to say. */
const fakeSaid: FakeLine[] = []
/** The highest reading's level while the latest voice calibration listened: whether the microphone brought sound. */
let calibrationLoudest = 0

const live = (kind: SenseKind): boolean => {
  const p = statuses[kind].phase
  return p === 'loading' || p === 'asking' || p === 'starting' || p === 'on'
}

/** The sim's config, lowered to what the devices can do. The sim says what the player gets; nothing else does. */
function lower(mic: Mic, camera: boolean): void {
  const c = getState().senses.config
  if (c.mic !== mic || c.camera !== camera) act({ type: 'stream/senses', mic, camera })
}

/** The voice meter's readings as microphone reports: ten a second, and at once when talk or a yell starts or stops. */
function onVoice(e: VoiceEvent): void {
  if (e.type === 'status') return voiceStatus(e.status)
  if (e.type !== 'reading') return
  const r: VoiceReading = e.reading
  if (voice?.calibration().phase === 'listening') calibrationLoudest = Math.max(calibrationLoudest, r.level)
  const now = performance.now()
  if (!voiceDue(lastVoice, r, now)) return
  lastVoice = { at: now, talking: r.talking, yell: r.yelling }
  act(voiceAction(r))
}

function voiceStatus(st: VoiceStatus): void {
  if (st.kind === 'asking') setStatus('voice', 'asking', 'Waiting for permission to use the microphone.')
  else if (st.kind === 'running') {
    setStatus('voice', 'on', st.source === 'fake' ? 'A scripted voice is talking.' : 'Listening to your voice level.')
    if (getState().senses.config.mic === 'speech') void startSpeech()
  } else if (st.kind === 'unavailable') {
    stopVoice()
    giveUp('voice', st.reason === 'denied' ? 'refused' : st.reason === 'unsupported' ? 'unavailable' : 'failed',
      st.message, INSTEAD.voice)
    lower('off', getState().senses.config.camera)
  }
}

async function startVoice(): Promise<void> {
  const g = ++generation.voice
  setStatus('voice', 'loading', 'Loading the voice meter.')
  const lib = await import('../../senses/voice')
  if (g !== generation.voice) return
  voice?.stop()
  const v =
    fakes.voice !== null
      ? lib.createFakeVoice({ script: lib.DEMO_SCRIPT, outcome: voiceOutcome(fakes.voice) })
      : lib.createMicVoice()
  voice = v
  v.subscribe(onVoice)
  void v.start()
}

function stopVoice(): void {
  generation.voice++
  stopSpeech()
  voice?.stop()
  voice = null
  if (live('voice')) setStatus('voice', 'off', OFF_SAYS.voice)
  if (getState().clock.phase === 'live') act({ type: 'stream/voice', speaking: false, level: 0, yell: false })
}

/** Voice calibration's progress, for the gear check: null while the meter is off. */
export function voiceCalibration(): Calibration | null {
  return voice?.calibration() ?? null
}

/** The voice meter's last reading, for the gear check's meter. */
export function voiceReading(): VoiceReading | null {
  return voice?.reading() ?? null
}

/** The highest the level bar reached while the latest voice calibration listened, 0 to 1. */
export const voiceCalibrationLoudest = (): number => calibrationLoudest

// ---------- speech ----------

/** The recognizer's last caption, for the gear check to show that speech hears the player. */
let caption = ''
export const lastCaption = (): string => caption

function onSpeech(e: SpeechEvent): void {
  if (e.type === 'caption') {
    if (e.text.trim()) caption = e.text.trim()
    const a = heardAction(e.text, e.final)
    if (a) act(a)
  } else if (e.type === 'support') speechSupport(e.support)
  else if (e.type === 'listening') {
    if (e.on) setStatus('speech', 'on', 'Listening for names, on this device only.')
    else if (e.why === 'stopped') return
    else {
      const says =
        e.why === 'not-allowed'
          ? 'Speech recognition was refused.'
          : e.why === 'no-microphone'
            ? 'Speech recognition lost the microphone.'
            : e.why === 'not-ready'
              ? 'Speech recognition is not ready on this device.'
              : 'Speech recognition kept stopping.'
      speechFails(e.why === 'not-allowed' ? 'refused' : 'failed', says)
    }
  }
}

function speechSupport(s: SpeechSupport): void {
  if (s.kind === 'downloading')
    setStatus('speech', 'starting', `Downloading the speech model to this browser (about ${mb(s.bytes)}).`)
  else if (s.kind === 'unsupported')
    speechFails(
      'unavailable',
      s.why === 'no-api'
        ? 'This browser has no speech recognition.'
        : 'This browser cannot keep speech recognition on this device.',
    )
}

const mb = (bytes: number): string => `${Math.round(bytes / 1e6)} MB`

/** Speech will not run: the microphone carries on as a meter, and point and talk shouts names out. */
function speechFails(phase: 'refused' | 'unavailable' | 'failed', says: string): void {
  stopSpeech()
  giveUp('speech', phase, says, INSTEAD.speech)
  const c = getState().senses.config
  lower(c.mic === 'speech' ? 'level' : c.mic, c.camera)
}

async function startSpeech(): Promise<void> {
  if (speech && live('speech')) return
  const g = ++generation.speech
  setStatus('speech', 'loading', 'Loading speech recognition.')
  const lib = await import('../../senses/speech')
  if (g !== generation.speech) return
  const sp = fakes.speech !== null ? lib.createFakeSpeech(speechFakeOptions(fakes.speech, fakeSaid)) : lib.createSpeech(lib.browserEnv())
  speech = sp
  sp.subscribe(onSpeech)
  sp.setNames(namesOnScreen(getState()))
  let support = await sp.check()
  if (g !== generation.speech) return
  if (support.kind === 'downloadable') {
    // The download needs the click that turned speech on; the library is local, so the click is still fresh.
    setStatus('speech', 'starting', `Downloading the speech model to this browser (about ${mb(support.bytes)}).`)
    support = await sp.install()
    if (g !== generation.speech) return
    if (support.kind === 'downloadable')
      return speechFails(support.failed === 'refused' ? 'refused' : 'failed', 'The speech model could not download.')
  }
  if (support.kind !== 'ready') return speechSupport(support)
  setStatus('speech', 'starting', 'Starting speech recognition.')
  shared = voice?.shareStream() ?? null
  const track = shared?.getAudioTracks()[0]
  const began = await sp.start(track)
  if (g !== generation.speech || began) return
  // A refusal comes as a 'listening' off event with its reason; this only catches a start that said nothing.
  if (live('speech')) speechFails('failed', 'Speech recognition could not start.')
}

function stopSpeech(): void {
  generation.speech++
  caption = ''
  speech?.stop()
  speech = null
  for (const t of shared?.getTracks() ?? []) t.stop()
  shared = null
  if (live('speech')) setStatus('speech', 'off', OFF_SAYS.speech)
}

// ---------- camera ----------

function onCamera(e: CameraEvent): void {
  if (e.type === 'pose') {
    pose = e.pose
    return
  }
  if (e.type === 'mood') {
    act(faceAction(e.mood, e.strength))
    return
  }
  switch (e.status) {
    case 'asking':
      return setStatus('camera', 'asking', e.message)
    case 'loading':
    case 'calibrating':
      return setStatus('camera', 'starting', e.message)
    case 'tracking':
      return setStatus('camera', 'on', e.message)
    case 'off':
      return
    case 'refused':
    case 'unsupported':
    case 'failed':
      stopCamera()
      giveUp('camera', e.status === 'unsupported' ? 'unavailable' : e.status, e.message, INSTEAD.camera)
      lower(getState().senses.config.mic, false)
  }
}

async function startCamera(): Promise<void> {
  const g = ++generation.camera
  setStatus('camera', 'loading', 'Loading the face tracker.')
  const lib = await import('../../senses/camera')
  if (g !== generation.camera) return
  camera?.stop()
  const c = fakes.camera !== null ? lib.createFakeCamera(cameraScript(fakes.camera)) : lib.createCamera()
  camera = c
  c.subscribe(onCamera)
  c.start()
}

function stopCamera(): void {
  generation.camera++
  camera?.stop()
  camera = null
  pose = null
  if (live('camera')) setStatus('camera', 'off', OFF_SAYS.camera)
}

/** The camera's latest pose for the cartoon, once per drawn frame; null while the camera is not reading a face. */
export function cameraPose(): PoseInput | null {
  return pose && statuses.camera.phase === 'on' ? avatarPose(pose) : null
}

/** The camera's smoothed expression sizes and calibration, for the gear check's meters. */
export function cameraSnapshot(): ReturnType<CameraSense['snapshot']> | null {
  return camera?.snapshot() ?? null
}

// ---------- following the sim ----------

/**
 * Open what the config says is on and close the rest. Safe to call at any time and again. `may` says which senses may
 * open now: all of them after the player switched, only the fakes when the page loads.
 */
function follow(may: (kind: SenseKind) => boolean = () => true): void {
  const c = getState().senses.config
  const wantVoice = c.mic !== 'off'
  // A sense still loading counts as open: switched off then, its start backs out when the library arrives.
  if (wantVoice && !live('voice') && may('voice')) void startVoice()
  else if (!wantVoice && (voice || live('voice'))) stopVoice()
  if (c.mic !== 'speech' && (speech || live('speech'))) stopSpeech()
  else if (c.mic === 'speech' && !live('speech') && statuses.voice.phase === 'on' && may('speech')) void startSpeech()
  if (c.camera && !live('camera') && may('camera')) void startCamera()
  else if (!c.camera && (camera || live('camera'))) stopCamera()
}

function onGame(ev: GameEvent): void {
  switch (ev.type) {
    case 'stream/configured':
      return follow()
    case 'stream/calibrating':
      if (ev.sense === 'voice') {
        calibrationLoudest = 0
        voice?.calibrate()
      } else camera?.recalibrate()
      return
    case 'chat/rainbow':
    case 'chat/rainbowLeft':
    case 'chat/shoutout':
      speech?.setNames(namesOnScreen(getState()))
      return
  }
}

/**
 * Starts the bridge: call once from the app. A saved run comes back with every real device closed, so the sim is told
 * they are off until the player turns them on again; a scripted fake starts as the config says. Returns the stop.
 */
export function installSenses(choice: FakeChoice = fakeChoice()): () => void {
  fakes = choice
  const c = getState().senses.config
  // A dev page keeps its state's config as it is (a fixture draws a microphone that is on) and opens no device.
  if (!isDevSession()) lower(c.mic !== 'off' && fakes.voice === null ? 'off' : c.mic, c.camera && fakes.camera !== null)
  follow((kind) => fakes[kind] !== null)
  const off = onEvents(onGame)
  const w = (typeof window === 'undefined' ? {} : window) as { streamer?: Record<string, unknown> }
  if (w.streamer) w.streamer.senses = SCRIPT_API
  return () => {
    off()
    stopVoice()
    stopCamera()
  }
}

/** For scripts: the speech fake says a line; the statuses as they stand. */
export const SCRIPT_API = {
  say(text: string): void {
    fakeSaid.push({ at: 0, text })
  },
  status: (): Record<SenseKind, SenseStatus> => statuses,
}

export const isFailed = (s: SenseStatus): boolean => failedPhase(s.phase)
