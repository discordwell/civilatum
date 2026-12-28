// The gear check (SPEC 11): each sense's switch, where it is, the privacy sentence before any device opens, the voice
// calibration, the two faces the camera needs to see, and what the keyboard does instead while a sense is off. The
// top bar's microphone and camera icons open it. Every switch is an action
// (stream/senses, stream/calibrate): the bridge follows the sim, so a script turns a sense on the way this button does.
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { VOICES, voiceCharacter } from '../../senses/tts/cast'
import { CAST } from '../../senses/vtuber/cast'
import { SENSES } from '../../sim/systems/senses'
import type { Calibration } from '../../senses/voice/types'
import type { Mic, SensesAction, SensesConfig } from '../../sim/systems/senses/types'
import type { GameState } from '../../sim/types'
import { act, useGame } from '../store'
import { keyCap } from '../KeyCap'
import {
  cameraPose,
  cameraSnapshot,
  isFailed,
  lastCaption,
  useSenses,
  voiceCalibration,
  voiceCalibrationLoudest,
  voiceReading,
} from './bridge'
import type { SenseKind, SenseStatus } from './bridge'
import { YouFace } from './YouFace'
import { sample } from './typed'
import { along, setYou, useYou } from './you'
import './gear.css'

/** SPEC 6: shown before any device is opened, "in these words or shorter". */
export const PRIVACY = 'Your microphone and camera are processed in this browser. Nothing is recorded or sent anywhere.'

/** Calls `f` every animation frame while mounted: meters that follow a device without re-rendering React. */
function useFrame(f: () => void): void {
  const ref = useRef(f)
  ref.current = f
  useEffect(() => {
    let raf = 0
    const loop = (): void => {
      ref.current()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
}

function Switch({ on, label, onFlip, disabled }: { on: boolean; label: string; onFlip: () => void; disabled?: boolean }) {
  return (
    <button
      className={`sm-gear-switch${on ? ' on' : ''}`}
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-disabled={disabled}
      onClick={() => !disabled && onFlip()}
      data-switch={label}
    >
      <i />
    </button>
  )
}

/** What the keyboard does while a sense is off: the same as INSTEAD (the toasts' words), with the keys drawn. */
const KEYS_INSTEAD: Record<SenseKind, ReactNode> = {
  voice: (
    <>
      <kbd className="sm-key">{keyCap('chat')}</kbd>, type, <kbd className="sm-key">↵</kbd>: a voice reads it out.
    </>
  ),
  speech: <>Without it, point at a rainbow name and talk to shout it out, or type it in chat.</>,
  camera: (
    <>
      Keys instead: <kbd className="sm-key">=</kbd> grins and <kbd className="sm-key">-</kbd> rages, from any window.
    </>
  ),
}

const TONE: Record<SenseStatus['phase'], 'off' | 'wait' | 'good' | 'bad'> = {
  off: 'off',
  loading: 'wait',
  asking: 'wait',
  starting: 'wait',
  on: 'good',
  refused: 'bad',
  unavailable: 'bad',
  failed: 'bad',
}

function Row(props: {
  kind: SenseKind
  name: string
  icon: ReactNode
  on: boolean
  status: SenseStatus
  onFlip: () => void
  disabled?: boolean
  focus: boolean
  children?: ReactNode
}) {
  const { kind, name, icon, on, status, onFlip, disabled, focus, children } = props
  const tone = TONE[status.phase]
  return (
    <section className={`sm-gear-row${focus ? ' focus' : ''}`} data-sense={kind} data-phase={status.phase}>
      <header>
        <span className="sm-gear-icon">{icon}</span>
        <h3>{name}</h3>
        {status.fake && <span className="sm-gear-fake">scripted</span>}
        <Switch on={on} label={name} onFlip={onFlip} disabled={disabled} />
      </header>
      <p className={`sm-gear-status ${tone}`} role="status">
        {status.says}
        {status.phase === 'refused' && !/allow/i.test(status.says) && ' Allow it for this site in the browser, then switch it on again.'}
      </p>
      {children}
      {!on && <p className="sm-gear-instead">{KEYS_INSTEAD[kind]}</p>}
    </section>
  )
}

/** The microphone's level now, as bars, and the calibration: "say hi to chat" in your normal voice. */
function VoiceExtras({ config, speechOffered }: { config: SensesConfig; speechOffered: boolean }) {
  const fill = useRef<HTMLElement>(null)
  const cal = useRef<HTMLSpanElement>(null)
  // A failed calibration, until the player picks a way on or calibrates again.
  const [failed, setFailed] = useState<Extract<Calibration, { phase: 'failed' }> | null>(null)
  const shown = useRef<Calibration | null>(null)
  useFrame(() => {
    const now = voiceCalibration()
    if (now !== shown.current) {
      shown.current = now
      if (now?.phase === 'failed') setFailed(now)
      else if (now?.phase === 'listening' || now?.phase === 'done') setFailed(null)
    }
    const r = voiceReading()
    if (fill.current) fill.current.style.width = `${Math.round(100 * Math.min(1, r?.level ?? 0))}%`
    if (fill.current) fill.current.classList.toggle('talk', !!r?.talking)
    if (fill.current) fill.current.classList.toggle('yell', !!r?.yelling)
    if (cal.current) cal.current.textContent = calibrationNote(voiceCalibration(), failed !== null)
  })
  return (
    <div className="sm-gear-extras">
      <span className="sm-gear-meter" aria-label="Your voice level">
        <i ref={fill} />
        <b style={{ left: '50%' }} title="Your normal voice" />
        <b className="yell" style={{ left: '92%' }} title="A yell" />
      </span>
      <div className="sm-gear-line">
        <button className="sm-gear-btn" onClick={() => act({ type: 'stream/calibrate', sense: 'voice' })}>
          Say hi to chat
        </button>
        <span className="sm-gear-note" ref={cal} />
      </div>
      {failed && (
        <CalibrationFailed
          failed={failed}
          loudest={voiceCalibrationLoudest()}
          ways={waysOn(config, speechOffered)}
          onPick={() => setFailed(null)}
        />
      )}
    </div>
  )
}

const UNCALIBRATED = 'Not calibrated: yells are judged against an ordinary voice.'

/**
 * The line beside "Say hi to chat". While a failed calibration's notice is up it only names the state: the notice
 * says why, and its "Go on without it" says what going on uncalibrated means (verify-polish-w3e-r1: the line repeated
 * that note word for word).
 */
export function calibrationNote(c: Calibration | null, noticeUp: boolean): string {
  if (!c || c.phase === 'default') return UNCALIBRATED
  if (c.phase === 'listening') {
    const heard = Math.round((100 * c.heardMs) / c.needMs)
    return `Listening: ${heard}% of your normal voice heard.`
  }
  if (c.phase === 'done') return 'Calibrated to your normal voice.'
  return noticeUp ? 'Not calibrated.' : UNCALIBRATED
}

const sec = (ms: number): string => (ms / 1000).toFixed(1)

/** The level bar's fill, from 0 to 1, that shows the microphone brought sound: a fifth of the bar. */
const SOUND_LEVEL = 0.2

/**
 * What a failed calibration heard, in words: "It heard 0.0 s" said nothing a player could act on. With no voice
 * heard, `loudest` (the level bar's highest while it listened) tells a microphone that brought no sound from one
 * whose sound held no voice the meter could follow: a deep voice moved the bar and was asked whether this was the
 * microphone it talks into (verify-polish-w3e-r2).
 */
function heardTooLittle({ heardMs, needMs }: Extract<Calibration, { phase: 'failed' }>, loudest: number): string {
  const deep = 'misses some voices, deep ones most.'
  if (sec(heardMs) !== '0.0') {
    return `It heard ${sec(heardMs)} s of your voice and needs ${sec(needMs)} s. The meter ${deep}`
  }
  return loudest >= SOUND_LEVEL
    ? `Your microphone works, but the meter could not pick out a voice. It ${deep}`
    : `It heard no voice at all: is this the microphone you talk into? The meter also ${deep}`
}

/** A way on from a failed calibration: its button, what it does in a few words, and its action (none: carry on).
 *  Picking any of them closes the notice. */
export interface WayOn {
  label: string
  note: ReactNode
  action: SensesAction | null
}

/** The ways on, in order. Speech is offered while the microphone is a meter and speech has not already failed. */
export function waysOn(config: SensesConfig, speechOffered: boolean): WayOn[] {
  const mic = (to: Mic): SensesAction => ({ type: 'stream/senses', mic: to, camera: config.camera })
  return [
    { label: 'Try again', note: 'Talk the whole time, in your normal voice.', action: { type: 'stream/calibrate', sense: 'voice' } },
    { label: 'Go on without it', note: 'Yells are judged against an ordinary voice.', action: null },
    ...(speechOffered && config.mic === 'level'
      ? [{ label: 'Use speech', note: 'Names by voice hears your words, whatever your voice.', action: mic('speech') }]
      : []),
    {
      label: 'Use the keys',
      note: (
        <>
          The microphone goes off. <kbd className="sm-key">{keyCap('chat')}</kbd> and type: a voice reads it out.
        </>
      ),
      action: mic('off'),
    },
  ]
}

/**
 * "Say hi to chat" heard too little: say so, and the ways on. The meter misses some voices (a bass voice under 75 Hz,
 * notes/voicefix-open-defects.json): a player whose voice it cannot hear must not be stuck here.
 */
export function CalibrationFailed(props: {
  failed: Extract<Calibration, { phase: 'failed' }>
  loudest: number
  ways: WayOn[]
  onPick: () => void
}) {
  const { failed, loudest, ways, onPick } = props
  return (
    <div className="sm-gear-failed" role="alert" data-calibration="failed">
      <p className="sm-gear-status bad">{heardTooLittle(failed, loudest)}</p>
      <ul className="sm-gear-ways">
        {ways.map((w) => (
          <li key={w.label}>
            <button
              className="sm-gear-btn"
              onClick={() => {
                if (w.action) act(w.action)
                onPick()
              }}
            >
              {w.label}
            </button>
            <span className="sm-gear-note">{w.note}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** The recognizer's last caption: say a rainbow name and see it come back, heard on this device. */
function SpeechExtras() {
  const said = useRef<HTMLElement>(null)
  useFrame(() => {
    const text = lastCaption()
    if (said.current && said.current.textContent !== text) said.current.textContent = text || '…'
  })
  return (
    <p className="sm-gear-note sm-gear-heard">
      Say something: <b ref={said}>…</b>
    </p>
  )
}

/** One of the two faces to hit: how big the expression is now, against the line the game counts it at. */
function FaceTarget({ s, which }: { s: GameState; which: 'excited' | 'angry' }) {
  const fill = useRef<HTMLElement>(null)
  const done = which === 'excited' ? s.senses.gear.excited : s.senses.gear.angry
  useFrame(() => {
    const snap = cameraSnapshot()
    const size = snap ? (which === 'excited' ? snap.strengths.happy : snap.strengths.frustrated) : 0
    if (fill.current) fill.current.style.width = `${Math.round(100 * size)}%`
  })
  return (
    <div className={`sm-gear-face ${which}${done ? ' done' : ''}`} data-face={which} data-done={done}>
      <span className="label">
        <i className="tick" aria-hidden="true" />
        {which === 'excited' ? 'Show chat excited' : 'Show chat angry'}
      </span>
      <span className="sm-gear-meter small" aria-hidden="true">
        <i ref={fill} />
        <b style={{ left: `${SENSES.bigFace * 100}%` }} title="Big enough to count" />
      </span>
    </div>
  )
}

function CameraExtras({ s, status }: { s: GameState; status: SenseStatus }) {
  const tracking = status.phase === 'on'
  const ready = s.senses.gear.excited && s.senses.gear.angry
  // The face the camera reads now, big enough to count: while the stream waits its own stands still.
  const { camera } = s.senses
  const mood = camera?.big && camera.expr !== 'away' ? camera.expr : 'neutral'
  return (
    <div className="sm-gear-extras">
      <div className="sm-gear-cam">
        <span className="sm-gear-cartoon">
          <YouFace pose={cameraPose} mood={mood} label="What chat sees" />
        </span>
        <div className="sm-gear-faces">
          <p className="sm-gear-note">
            {ready
              ? 'Ready. Only faces this big count on stream.'
              : 'Pull both faces, big, past the line. A polite smile counts as neutral.'}
          </p>
          <FaceTarget s={s} which="excited" />
          <FaceTarget s={s} which="angry" />
        </div>
      </div>
      <div className="sm-gear-line">
        <button
          className="sm-gear-btn"
          aria-disabled={!tracking}
          onClick={() => tracking && act({ type: 'stream/calibrate', sense: 'camera' })}
        >
          Read my resting face again
        </button>
      </div>
    </div>
  )
}

export const MIC = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)
const WORDS = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M2.5 4.5h11M2.5 8h7.5M2.5 11.5h9" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)
export const CAMERA = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <rect x="1.5" y="3.5" width="9" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="m10.5 7 4-2.2v6.4l-4-2.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
)

/**
 * The gear check. `focus` lights one sense (the top bar's icon that opened it). Fits a 240 px column and grows to the
 * room it has.
 */
export function GearPanel({ focus }: { focus?: SenseKind }) {
  const s = useGame()
  const st = useSenses()
  const c = s.senses.config
  const set = (mic: typeof c.mic, camera: boolean): void => act({ type: 'stream/senses', mic, camera })
  const micOn = c.mic !== 'off'
  return (
    <div className="sm-gear">
      <p className="sm-gear-privacy">
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
          <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        {PRIVACY}
      </p>
      <Row
        kind="voice"
        name="Microphone"
        icon={MIC}
        on={micOn}
        status={st.voice}
        focus={focus === 'voice'}
        onFlip={() => set(micOn ? 'off' : 'level', c.camera)}
      >
        {micOn ? <VoiceExtras config={c} speechOffered={!isFailed(st.speech)} /> : <VoiceFlip />}
      </Row>
      <Row
        kind="speech"
        name="Names by voice"
        icon={WORDS}
        on={c.mic === 'speech'}
        status={c.mic === 'speech' || isFailed(st.speech) ? st.speech : SPEECH_IDLE}
        focus={focus === 'speech'}
        onFlip={() => set(c.mic === 'speech' ? 'level' : 'speech', c.camera)}
      >
        {c.mic === 'speech' && st.speech.phase === 'on' && <SpeechExtras />}
      </Row>
      <Row
        kind="camera"
        name="Camera"
        icon={CAMERA}
        on={c.camera}
        status={st.camera}
        focus={focus === 'camera'}
        onFlip={() => set(c.mic, !c.camera)}
      >
        <FaceFlip />
        {c.camera && <CameraExtras s={s} status={st.camera} />}
      </Row>
    </div>
  )
}

/** One of several, flipped through with arrows. */
function Flip({ name, value, onFlip }: { name: string; value: string; onFlip: (by: -1 | 1) => void }) {
  return (
    <div className="sm-gear-flip" data-flip={name}>
      <span>{name}</span>
      <button aria-label={`${name}: the one before`} onClick={() => onFlip(-1)}>
        ‹
      </button>
      <b>{value}</b>
      <button aria-label={`${name}: the next one`} onClick={() => onFlip(1)}>
        ›
      </button>
    </div>
  )
}

/** The voice that reads what you type, as picked while setting up. */
function VoiceFlip() {
  const { voice } = useYou()
  const flip = (by: -1 | 1): void => {
    const v = along(VOICES, voice, by)
    setYou({ voice: v.id })
    sample(v.line, v.id)
  }
  return <Flip name="Your voice" value={voiceCharacter(voice).name} onFlip={flip} />
}

/** Yourself, or one of the VTubers. A webcam that is on moves whichever it is. */
const LOOKS = [{ id: 'webcam', name: 'Yourself' }, ...CAST]
function FaceFlip() {
  const { see, vtuber } = useYou()
  const at = see === 'webcam' ? 'webcam' : vtuber
  const flip = (by: -1 | 1): void => {
    const { id } = along(LOOKS, at, by)
    setYou(id === 'webcam' ? { see: 'webcam' } : { see: 'vtuber', vtuber: id })
  }
  return <Flip name="You look like" value={LOOKS.find((l) => l.id === at)!.name} onFlip={flip} />
}

/** Speech while it is off: what turning it on does. */
const SPEECH_IDLE: SenseStatus = {
  phase: 'off',
  says: 'Hears rainbow names on this device. Its model downloads once, then works offline.',
  fake: false,
}
