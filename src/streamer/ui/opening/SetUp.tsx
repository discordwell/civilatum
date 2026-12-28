// How viewers will see and hear you, set up inside your stream window before the first stream. (user, 2026-12-22)
// "You set up your webcam and microphone (or, if you don't, the game will let you pick a VTuber avatar & TTS so you
// can type and it'll read your 'responses' live to you."
//
// Two choices and a button. It fills whatever window it is put in. A player who only presses Go live is a VTuber who
// types. A device is asked for only once the privacy sentence is on screen, and what it needs from the player (a
// resting face, a big happy one, a big angry one, a hello) is asked here one at a time, by itself. The game needs the
// faces big.
import { useEffect, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { VOICES, voiceCharacter } from '../../senses/tts/cast'
import { CAST, character } from '../../senses/vtuber/cast'
import type { FaceMood, PoseInput } from '../../senses/avatar/types'
import { SENSES } from '../../sim/systems/senses'
import { YouFace } from '../senses/YouFace'
import { CAMERA, MIC, PRIVACY } from '../senses/GearPanel'
import { cameraPose, cameraSnapshot, isFailed, useSenses, voiceCalibration, voiceReading } from '../senses/bridge'
import { hush, sample, speaking, typedVoice } from '../senses/typed'
import { along, setYou, useYou } from '../senses/you'
import { takeBack } from '../keys'
import { sayKey, typedText, useSayLine } from '../say'
import { act, getState, useGame } from '../store'
import './setup.css'

/** A device chosen on an earlier visit is asked for this long after the privacy sentence is up. */
const READ_FIRST_MS = 900

/** A new VTuber shows off: a laugh, a rage, then it watches you. */
const HELLO: { mood: FaceMood; ms: number }[] = [
  { mood: 'happy', ms: 1900 },
  { mood: 'frustrated', ms: 1700 },
]

function useHello(who: string, on: boolean): FaceMood {
  const [mood, setMood] = useState<FaceMood>('neutral')
  useEffect(() => {
    if (!on) return setMood('neutral')
    let at = 250
    const timers = HELLO.map((h) => {
      const t = window.setTimeout(() => setMood(h.mood), at)
      at += h.ms
      return t
    })
    timers.push(window.setTimeout(() => setMood('neutral'), at))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [who, on])
  return mood
}

/** What is being said, and for a moment after: a short line is over before it is read. */
function useLastWords(now: ReturnType<typeof speaking>): ReturnType<typeof speaking> {
  const last = useRef<{ said: NonNullable<ReturnType<typeof speaking>>; at: number } | null>(null)
  if (now) last.current = { said: now, at: performance.now() }
  else if (last.current && performance.now() - last.current.at > 900) last.current = null
  return last.current?.said ?? null
}

/** Re-renders the caller every frame while `on`: for what follows a device or a voice. */
function useFrames(on: boolean): void {
  const [, tick] = useState(0)
  useEffect(() => {
    if (!on) return
    let raf = 0
    const loop = (): void => {
      tick((n) => n + 1)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [on])
}

/** One thing asked of the player, in big words, with how far along it is (0 to 1). */
interface Ask {
  id: string
  words: string
  done?: boolean
  fill?: number
}

/** What the webcam still needs, or null: allowed, a resting face, then the two faces the game lives on, big. */
function cameraAsk(phase: string, seen: { excited: boolean; angry: boolean }): Ask | null {
  const snap = cameraSnapshot()
  const big = (face: 'happy' | 'frustrated'): number => (snap?.strengths[face] ?? 0) / SENSES.bigFace
  if (phase === 'asking') return { id: 'allow-camera', words: 'Say yes to the browser: it wants your webcam' }
  if (phase === 'loading' || phase === 'starting')
    return snap?.calibration === 'measuring'
      ? { id: 'rest', words: 'Look at the screen. Normal face.', fill: snap.calibrationProgress }
      : { id: 'wait-camera', words: 'Finding your face' }
  if (phase !== 'on') return null
  if (!seen.excited) return { id: 'happy', words: 'Now a big happy face. Bigger!', fill: big('happy') }
  if (!seen.angry) return { id: 'angry', words: 'Saw it! Now a big ANGRY one.', fill: big('frustrated') }
  return null
}

/** What the microphone still needs, or null: allowed, then your normal voice. */
function voiceAsk(phase: string): Ask | null {
  if (phase === 'asking') return { id: 'allow-mic', words: 'Say yes to the browser: it wants your microphone' }
  if (phase === 'loading' || phase === 'starting') return { id: 'wait-mic', words: 'Finding your microphone' }
  const cal = voiceCalibration()
  if (phase !== 'on' || !cal || cal.phase === 'done') return null
  return {
    id: 'hi',
    words: cal.phase === 'failed' ? "Didn't catch that. Say hi to chat!" : 'Say hi to chat!',
    fill: cal.phase === 'listening' ? cal.heardMs / cal.needMs : 0,
  }
}

function Toggle(p: { on: boolean; icon: ReactNode; children: string; onPick: () => void; name: string }) {
  const { on, icon, children, onPick, name } = p
  return (
    <button className={`su-pick${on ? ' on' : ''}`} aria-pressed={on} onClick={onPick} data-pick={name}>
      {icon}
      {children}
    </button>
  )
}

const FACE = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <path d="M2.6 6.6 2.4 1.8l3.4 2a6.6 6.6 0 0 1 4.4 0l3.4-2-.2 4.8a5.8 5.8 0 1 1-10.8 0Z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M5.8 8v.6M10.2 8v.6M6 11.2q2 1.5 4 0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
)
const KEYS = (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
    <rect x="1" y="3.5" width="14" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M4 6.5h.1M6.7 6.5h.1M9.3 6.5h.1M12 6.5h.1M5 9.7h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
)

function Arrow({ by, label, onClick, big }: { by: -1 | 1; label: string; onClick: () => void; big?: boolean }) {
  return (
    <button className={`su-arrow${big ? ` big ${by < 0 ? 'prev' : 'next'}` : ''}`} aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={by < 0 ? 'M10.2 3 5.2 8l5 5' : 'M5.8 3l5 5-5 5'} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

export function SetUp({ onReady }: { onReady: () => void }) {
  const s = useGame()
  const me = useYou()
  const st = useSenses()
  const { config, gear } = s.senses
  const webcam = me.see === 'webcam'
  const typing = me.hear === 'type'
  useFrames(config.camera || config.mic !== 'off' || speaking() !== null)

  // ---------- the devices follow the choices ----------
  const wants = useRef(me)
  wants.current = me
  const follow = (): void => {
    const c = getState().senses.config
    const camera = wants.current.see === 'webcam'
    const mic = wants.current.hear === 'mic' ? (c.mic === 'off' ? 'speech' : c.mic) : 'off'
    if (c.camera !== camera || c.mic !== mic) act({ type: 'stream/senses', mic, camera })
  }
  useEffect(() => {
    // Remembered from an earlier visit: the sentence about privacy is read before the browser asks.
    const t = window.setTimeout(follow, READ_FIRST_MS)
    return () => {
      window.clearTimeout(t)
      hush()
    }
  }, [])
  const choose = (next: Partial<typeof me>): void => {
    setYou(next)
    wants.current = { ...wants.current, ...next }
    setNo(null)
    follow()
  }

  // A device that will not start: the other way on takes its place, and says so.
  const [no, setNo] = useState<string | null>(null)
  const noCamera = webcam && isFailed(st.camera)
  const noMic = !typing && isFailed(st.voice)
  useEffect(() => {
    if (noCamera) {
      setYou({ see: 'vtuber' })
      setNo('No webcam, then. Meet the new you.')
    }
    if (noMic) {
      setYou({ hear: 'type' })
      setNo('No microphone, then. You type, a voice says it.')
    }
  }, [noCamera, noMic])

  // ---------- what the devices ask of the player, one thing at a time ----------
  const face = webcam ? cameraAsk(st.camera.phase, gear) : null
  const ask = face ?? (typing ? null : voiceAsk(st.voice.phase))
  // "Say hi to chat" listens once it is on screen, and again for as long as it has not heard enough.
  const calibrate = ask?.id === 'hi' && voiceCalibration()?.phase !== 'listening'
  useEffect(() => {
    if (!calibrate) return
    const t = window.setTimeout(() => act({ type: 'stream/calibrate', sense: 'voice' }), 300)
    return () => window.clearTimeout(t)
  }, [calibrate])
  // Both faces seen: said once, for a moment, however quickly they came.
  const seenBoth = webcam && st.camera.phase === 'on' && gear.excited && gear.angry
  const [praise, setPraise] = useState(false)
  useEffect(() => {
    if (!seenBoth) return setPraise(false)
    setPraise(true)
    const t = window.setTimeout(() => setPraise(false), 3000)
    return () => window.clearTimeout(t)
  }, [seenBoth])

  // ---------- the face ----------
  const hello = useHello(me.vtuber, !webcam)
  const look = useRef({ x: 0, y: 0 })
  const watch = (e: MouseEvent<HTMLElement>): void => {
    const b = e.currentTarget.getBoundingClientRect()
    look.current = { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: ((e.clientY - b.top) / b.height) * 2 - 1 }
  }
  const atYou = (): PoseInput => {
    const { x, y } = look.current
    return { eyes: { lookX: x * 1.2, lookY: -y }, head: { yaw: x * 26, pitch: y * 12 } }
  }
  const camMood: FaceMood = s.senses.expr === 'away' ? 'neutral' : cameraMood(s.senses.camera?.expr)
  const mood = webcam ? (config.camera ? camMood : 'neutral') : hello
  const mic = typing ? null : voiceReading()
  const said = typedVoice()
  const heard = { talk: mic?.talking ? Math.max(0.3, mic.level) : 0, yell: mic?.yelling ?? false }
  const voice = said.talk > 0 ? said : heard
  const saying = useLastWords(speaking())

  const flipFace = (by: -1 | 1): void => choose({ vtuber: along(CAST, me.vtuber, by).id })
  const flipVoice = (by: -1 | 1): void => {
    const v = along(VOICES, me.voice, by)
    choose({ voice: v.id })
    sample(v.line, v.id)
  }
  const goLive = (): void => {
    follow()
    onReady()
  }
  // Left and Right go through the VTubers, Up and Down through the voices. Anything else is typed into the Say box, and Enter
  // has it said; with nothing typed it goes live.
  const { typed } = useSayLine(s)
  const press = useRef<(e: KeyboardEvent) => void>(() => {})
  press.current = (e) => {
    // A button reached with Tab keeps its own keys.
    if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
    const { code, key, altKey: alt, ctrlKey: ctrl, metaKey: meta } = e
    if (takeBack({ code, key, alt, ctrl, meta }, s)) return e.preventDefault()
    if (alt || ctrl || meta) return
    const by = key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1
    if (key === 'Enter') {
      if (e.repeat) return
      if (typedText().trim() === '') goLive()
      else sayKey(key, s)
    } else if (key.startsWith('Arrow')) {
      const face = key === 'ArrowLeft' || key === 'ArrowRight'
      if (e.repeat || (face ? webcam : !typing)) return
      if (face) flipFace(by)
      else flipVoice(by)
    } else if (sayKey(key, s) === null) return
    e.preventDefault()
  }
  useEffect(() => {
    // The login's own Enter, still on its way up as this screen comes, is not this one's.
    const since = performance.now()
    const key = (e: KeyboardEvent): void => void (e.timeStamp > since && press.current(e))
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])

  return (
    <section className="su" data-setup>
      <div className="su-stage" onMouseMove={watch}>
        <YouFace
          key={webcam ? 'me' : me.vtuber}
          className="su-face"
          pose={webcam ? cameraPose : atYou}
          mood={mood}
          voice={voice}
          label="How viewers see you"
        />
        {!webcam && (
          <>
            <Arrow big by={-1} label="The one before" onClick={() => flipFace(-1)} />
            <Arrow big by={1} label="The next one" onClick={() => flipFace(1)} />
            <h1 key={me.vtuber} className="su-name" data-vtuber-name>
              {character(me.vtuber).name}
            </h1>
          </>
        )}
        {saying && (
          <p className={`su-bubble${saying.shout ? ' shout' : ''}`} data-caption>
            {saying.line.slice(0, saying.upto)}
            <i>{saying.line.slice(saying.upto)}</i>
          </p>
        )}
        {ask ? (
          <div key={ask.id} className="su-ask" role="status" data-ask={ask.id}>
            <b>{ask.words}</b>
            {ask.fill !== undefined && (
              <span className="su-fill">
                <i style={{ width: `${Math.round(100 * Math.min(1, ask.fill))}%` }} />
              </span>
            )}
          </div>
        ) : praise ? (
          <div className="su-ask good" role="status" data-ask="seen">
            <b>Saw both. Go that big all stream.</b>
          </div>
        ) : (
          no && (
            <div className="su-ask" role="status" data-ask="no">
              <b>{no}</b>
            </div>
          )
        )}
      </div>

      <div className="su-dock">
        <div className="su-choice">
          <h2>Viewers see</h2>
          <div className="su-picks">
            <Toggle on={webcam} name="webcam" icon={CAMERA} onPick={() => choose({ see: 'webcam' })}>
              Webcam
            </Toggle>
            <Toggle on={!webcam} name="vtuber" icon={FACE} onPick={() => choose({ see: 'vtuber' })}>
              VTuber
            </Toggle>
          </div>
        </div>
        <div className="su-choice">
          <h2>
            Viewers hear
            {typing && (
              <span className="su-voice" data-voice={me.voice}>
                <Arrow by={-1} label="The voice before" onClick={() => flipVoice(-1)} />
                <button className="su-voice-name" onClick={() => sample(voiceCharacter(me.voice).line)}>
                  {voiceCharacter(me.voice).name}
                </button>
                <Arrow by={1} label="The next voice" onClick={() => flipVoice(1)} />
              </span>
            )}
          </h2>
          <div className="su-picks">
            <Toggle on={!typing} name="mic" icon={MIC} onPick={() => choose({ hear: 'mic' })}>
              Microphone
            </Toggle>
            <Toggle
              on={typing}
              name="type"
              icon={KEYS}
              onPick={() => {
                choose({ hear: 'type' })
                sample(voiceCharacter(me.voice).line)
              }}
            >
              Type it
            </Toggle>
          </div>
        </div>
        <button className="su-live" onClick={goLive} data-golive>
          Go live
          <kbd className="sm-cap" style={{ visibility: typed === '' ? undefined : 'hidden' }}>
            ↵
          </kbd>
        </button>
        <p className="su-privacy">
          <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
            <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
            <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          {PRIVACY}
        </p>
      </div>
    </section>
  )
}

/** The camera's read as the face wears it before the stream: as it is, whether or not it is big enough to count. */
const cameraMood = (expr: string | undefined): FaceMood =>
  expr === 'happy' || expr === 'frustrated' || expr === 'bored' ? expr : 'neutral'
