// The voice meter's part page: `?game=streamer&only=senses-voice`. It opens the microphone on a click, shows the live
// meter, the facecam corner's meter at its real size, the calibration, and every event as it arrives.
//
//   &voice=fake               play a script instead of a microphone (&script=talk:2000,quiet:1500,yell:800)
//   &outcome=denied           the fake refuses as a microphone can (denied, no-device, busy, unsupported, ...)
//   &autostart=1              start without a click (the fake; a microphone still wants one in most browsers)
//   &ec=0 &ns=1 &agc=1        the browser's echo cancellation, noise suppression and auto gain for the microphone
//   &calibrate=1              start the "say hi to chat" calibration as soon as the microphone runs
//   &debug=1                  keep every event and hop on window.__voice, for the bench's measurements
import { useEffect, useRef, useState } from 'react'
import { createFakeVoice, DEMO_SCRIPT, parseScript } from './fake'
import { MIC_NOTICE } from './index'
import { createMicVoice, DEFAULT_PROCESSING } from './mic'
import { MicMeter, micState } from './MicMeter'
import type { Calibration, Processing, UnavailableReason, VoiceEvent, VoiceReading, VoiceSense } from './types'
import { useCalibration, useVoiceReading, useVoiceStatus } from './useVoice'
import { VOICE_TUNING } from './meter'
import '@fontsource-variable/archivo/standard.css'
import '@fontsource-variable/martian-mono/standard.css'
import './part.css'

const q = new URLSearchParams(location.search)
const FAKE = q.get('voice') === 'fake'
const DEBUG = q.get('debug') === '1'
const flag = (key: string, fallback: boolean) => (q.has(key) ? q.get(key) !== '0' : fallback)
const HISTORY = 200 // readings: ten seconds

interface Recorder {
  events: { at: number; event: VoiceEvent }[]
  hops: [number, number, number, number][] // [meter ms, dB, pitch Hz or 0, clarity]
  requests: string[]
}
declare global {
  interface Window {
    __voice?: Recorder
  }
}

function makeSense(): VoiceSense {
  if (FAKE) {
    const script = q.get('script')
    const outcome = (q.get('outcome') ?? 'running') as 'running' | UnavailableReason
    return createFakeVoice({ script: script ? parseScript(script) : DEMO_SCRIPT, outcome })
  }
  if (!DEBUG) return createMicVoice()
  const rec: Recorder = (window.__voice = { events: [], hops: [], requests: [] })
  const r = (x: number) => Math.round(x * 100) / 100
  return createMicVoice({ onHop: (hop, atMs) => rec.hops.push([atMs, r(hop.db), r(hop.f0), r(hop.clarity)]) })
}

export default function VoicePart() {
  const [sense] = useState(makeSense)
  const status = useVoiceStatus(sense)
  const reading = useVoiceReading(sense)
  const [processing, setProcessing] = useState<Processing>(() => ({
    echoCancellation: flag('ec', DEFAULT_PROCESSING.echoCancellation),
    noiseSuppression: flag('ns', DEFAULT_PROCESSING.noiseSuppression),
    autoGainControl: flag('agc', DEFAULT_PROCESSING.autoGainControl),
  }))
  const [log, setLog] = useState<VoiceEvent[]>([])
  const history = useRef<VoiceReading[]>([])
  const opened = status.kind !== 'off' || log.length > 0

  useEffect(() => {
    const rec = window.__voice
    return sense.subscribe((event) => {
      rec?.events.push({ at: performance.now(), event })
      if (event.type === 'reading') {
        history.current.push(event.reading)
        if (history.current.length > HISTORY) history.current.shift()
      } else if (!(event.type === 'calibration' && event.calibration.phase === 'listening' && event.calibration.leftMs < VOICE_TUNING.calibrateMaxMs)) {
        // The calibration's progress shows in its own card; the log keeps its start and its result.
        setLog((l) => [event, ...l].slice(0, 80))
      }
    })
  }, [sense])

  const start = async () => {
    const s = await sense.start({ processing })
    if (s.kind === 'running' && flag('calibrate', false)) sense.calibrate()
  }
  useEffect(() => {
    if (flag('autostart', false)) void start()
    return () => sense.stop()
  }, [sense])

  const running = status.kind === 'running'
  return (
    <div className="sv-page">
      <header className="sv-head">
        <div>
          <p className="sv-kicker">Streamer Mode · senses</p>
          <h1>Voice meter</h1>
        </div>
        <span className="sv-chip">{FAKE ? 'Fake voice: scripted' : 'Microphone'}</span>
        <StatusLine status={status} />
      </header>

      <main className="sv-grid">
        <div className="sv-col">
        <section className="sv-card sv-open">
          <h2>Microphone</h2>
          <p className="sv-notice">{MIC_NOTICE}</p>
          <div className="sv-row">
            {running ? (
              <button className="sv-btn" onClick={() => sense.stop()}>
                Stop
              </button>
            ) : (
              <button className="sv-btn sv-btn-go" onClick={start} disabled={status.kind === 'asking'}>
                {status.kind === 'asking' ? 'Waiting for the browser…' : status.kind === 'unavailable' ? 'Try again' : FAKE ? 'Start the fake' : 'Start microphone'}
              </button>
            )}
          </div>
          {status.kind === 'unavailable' && <p className="sv-refused">{status.message}</p>}
          {!FAKE && (
            <fieldset className="sv-proc" disabled={running}>
              <legend>The browser's processing</legend>
              {(
                [
                  ['echoCancellation', 'Echo cancellation', 'takes out smooth game sound, not chiptunes'],
                  ['noiseSuppression', 'Noise suppression', 'can make music read as talk'],
                  ['autoGainControl', 'Auto gain', 'can make normal talk read as yells'],
                ] as const
              ).map(([key, label, why]) => (
                <label key={key}>
                  <input
                    type="checkbox"
                    checked={processing[key]}
                    onChange={(e) => setProcessing({ ...processing, [key]: e.target.checked })}
                  />
                  <span>{label}</span> <em>{why}</em>
                </label>
              ))}
              {running && status.processing && (
                <p className="sv-applied">
                  Applied: echo {onOff(status.processing.echoCancellation)}, noise {onOff(status.processing.noiseSuppression)},
                  gain {onOff(status.processing.autoGainControl)}
                </p>
              )}
            </fieldset>
          )}
          <p className="sv-tip">Headphones keep the game's music out of the microphone.</p>
        </section>

        <CalibrationCard sense={sense} running={running} />
        </div>

        <LiveMeter reading={reading} running={running} history={history.current} />

        <div className="sv-col">
        <section className="sv-card sv-corner">
          <h2>Facecam corner</h2>
          <div className="sv-cam">
            <span className="sv-cam-tag">{!running ? 'Mic off' : reading?.yelling ? 'Yelling' : reading?.talking ? 'Talking' : 'Quiet'}</span>
            <span className="sv-cam-meter">
              <MicMeter reading={reading} off={!running} />
            </span>
          </div>
          <p className="sv-tip">228 by 200, as on the desk. The bars stand at your level against your normal voice.</p>
        </section>

        <section className="sv-card sv-log">
          <h2>
            Events <small>{opened ? `${log.length} shown, readings 20 a second not listed` : 'none yet'}</small>
          </h2>
          <ol>
            {log.map((e, i) => (
              <li key={log.length - i} data-type={e.type}>
                <EventLine event={e} />
              </li>
            ))}
          </ol>
        </section>
        </div>
      </main>
    </div>
  )
}

const onOff = (b: boolean) => (b ? 'on' : 'off')

function StatusLine({ status }: { status: ReturnType<VoiceSense['status']> }) {
  const text =
    status.kind === 'off'
      ? 'Off'
      : status.kind === 'asking'
        ? 'Asking the browser for the microphone'
        : status.kind === 'running'
          ? status.source === 'fake'
            ? 'Running on the script'
            : status.source === 'shared'
              ? 'Listening to a shared microphone'
              : 'Listening'
          : status.message
  return (
    <p className="sv-status" data-kind={status.kind}>
      <i />
      {text}
    </p>
  )
}

const DB_LO = -80
/** Where a yell starts: over the calibrated normal, or before calibration over the louder of the learned normal and an
 *  ordinary voice (meter.ts). */
const yellDb = (r: VoiceReading) =>
  r.calibrated
    ? r.normalDb + VOICE_TUNING.yellOverDb
    : Math.max(r.normalDb, VOICE_TUNING.defaultNormalDb) + VOICE_TUNING.yellOverUncalibratedDb
const pct = (db: number) => `${Math.max(0, Math.min(100, ((db - DB_LO) / -DB_LO) * 100))}%`

function LiveMeter({ reading, running, history }: { reading: VoiceReading | null; running: boolean; history: VoiceReading[] }) {
  const state = micState(reading, !running)
  const r = reading
  // Sound well over the room that is not talk (typing, music) is named, so nobody wonders why it does not count. It is
  // judged on the peaks of the last 300 ms, not the smoothed level, which takes a second to fall after a line ends.
  const recent = history.slice(-6)
  const heard = state === 'quiet' && r !== null && recent.some((h) => h.peakDb > r.floorDb + 20)
  return (
    <section className="sv-card sv-live" data-state={heard ? 'heard' : state}>
      <h2>Live</h2>
      <div className="sv-big">
        <span className="sv-word">
          {state === 'off' ? 'Off' : state === 'yelling' ? 'Yelling' : state === 'talking' ? 'Talking' : heard ? 'Not a voice' : 'Quiet'}
        </span>
        <span className="sv-sub">
          {!r || state === 'off'
            ? 'Start the microphone to see your voice.'
            : r.talking
              ? `for ${(r.talkMs / 1000).toFixed(1)} s`
              : `silent ${(r.silentMs / 1000).toFixed(1)} s`}
        </span>
      </div>

      <div className="sv-scale" aria-hidden="true">
        <div className="sv-fill" style={{ width: r && running ? pct(r.db) : '0%' }} />
        {r && running && (
          <>
            <span className="sv-mark sv-floor" style={{ left: pct(r.floorDb) }}>
              <b>room</b>
            </span>
            <span className="sv-mark sv-normal" style={{ left: pct(r.normalDb) }}>
              <b>normal</b>
            </span>
            <span className="sv-mark sv-yell" style={{ left: pct(yellDb(r)) }}>
              <b>yell</b>
            </span>
          </>
        )}
      </div>
      <div className="sv-ticks" aria-hidden="true">
        {[-80, -60, -40, -20, 0].map((d) => (
          <span key={d} style={{ left: pct(d) }}>
            {d} dB
          </span>
        ))}
      </div>

      <dl className="sv-nums">
        <div>
          <dt>Level</dt>
          <dd>{r && running ? r.level.toFixed(2) : '–'}</dd>
        </div>
        <div>
          <dt>Over normal</dt>
          <dd>{r && running ? `${r.overNormalDb > 0 ? '+' : ''}${r.overNormalDb.toFixed(1)} dB` : '–'}</dd>
        </div>
        <div>
          <dt>Pitch</dt>
          <dd>{r?.pitchHz && running ? `${r.pitchHz} Hz` : '–'}</dd>
        </div>
        <div>
          <dt>Liveliness</dt>
          <dd>
            <span className="sv-lively">
              <i style={{ width: `${(r && running ? r.liveliness : 0) * 100}%` }} />
            </span>
          </dd>
        </div>
      </dl>

      <svg className="sv-history" viewBox={`0 0 ${HISTORY} 40`} preserveAspectRatio="none" aria-label="The last ten seconds">
        {history.map((h, i) => (
          <rect
            key={i}
            x={HISTORY - history.length + i}
            width={1}
            y={40 - Math.max(1, h.level * 40)}
            height={Math.max(1, h.level * 40)}
            data-state={h.yelling ? 'yelling' : h.talking ? 'talking' : 'quiet'}
          />
        ))}
      </svg>
      <p className="sv-legend">
        <span data-state="talking">talking</span> <span data-state="yelling">yelling</span>{' '}
        <span data-state="quiet">heard, not talk</span> · last 10 s
      </p>
    </section>
  )
}

function CalibrationCard({ sense, running }: { sense: VoiceSense; running: boolean }) {
  const cal = useCalibration(sense)
  return (
    <section className="sv-card sv-cal" data-phase={cal.phase}>
      <h2>Say hi to chat</h2>
      <p>
        Talk in your normal voice for a couple of seconds, as you would open a stream: <q>hi chat, what's up, welcome in</q>.
        It sets what normal and yelling mean for you.
      </p>
      <button className="sv-btn" onClick={() => sense.calibrate()} disabled={!running || cal.phase === 'listening'}>
        {cal.phase === 'done' || cal.phase === 'failed' ? 'Again' : 'Calibrate'}
      </button>
      <CalibrationState cal={cal} />
    </section>
  )
}

function CalibrationState({ cal }: { cal: Calibration }) {
  if (cal.phase === 'default') {
    return <p className="sv-cal-state">Not yet: until then the meter learns your normal voice as you talk.</p>
  }
  if (cal.phase === 'listening') {
    return (
      <div className="sv-cal-state">
        <div className="sv-progress">
          <i style={{ width: `${Math.min(100, (cal.heardMs / cal.needMs) * 100)}%` }} />
        </div>
        <p>
          Listening: {(cal.heardMs / 1000).toFixed(1)} of {(cal.needMs / 1000).toFixed(1)} s heard, {Math.ceil(cal.leftMs / 1000)} s left.
        </p>
      </div>
    )
  }
  if (cal.phase === 'done') {
    return (
      <p className="sv-cal-state sv-good">
        Your normal voice: {cal.normalDb.toFixed(1)} dB{cal.pitchHz ? ` at ${cal.pitchHz} Hz` : ''}. A yell is{' '}
        {VOICE_TUNING.yellOverDb} dB over it and pitched up.
      </p>
    )
  }
  return (
    <p className="sv-cal-state sv-bad">
      Heard only {(cal.heardMs / 1000).toFixed(1)} s of talk. Try again a little closer to the microphone.
    </p>
  )
}

function EventLine({ event: e }: { event: VoiceEvent }) {
  const t = (ms: number) => (ms / 1000).toFixed(2).padStart(6)
  switch (e.type) {
    case 'talk-start':
      return (
        <>
          <time>{t(e.atMs)}</time> <b>talk-start</b> voice from {t(e.fromMs).trim()} s
        </>
      )
    case 'talk-end':
      return (
        <>
          <time>{t(e.atMs)}</time> <b>talk-end</b> {(e.talkMs / 1000).toFixed(1)} s{e.yelled ? ', with a yell' : ''}
        </>
      )
    case 'yell':
      return (
        <>
          <time>{t(e.atMs)}</time> <b>yell</b> +{e.overNormalDb.toFixed(1)} dB over normal
        </>
      )
    case 'calibration':
      return (
        <>
          <time /> <b>calibration</b> {e.calibration.phase}
          {e.calibration.phase === 'done' ? `: normal ${e.calibration.normalDb} dB` : ''}
        </>
      )
    case 'status':
      return (
        <>
          <time /> <b>status</b> {e.status.kind}
          {e.status.kind === 'unavailable' ? `: ${e.status.reason}` : e.status.kind === 'running' ? `: ${e.status.source}` : ''}
        </>
      )
    case 'reading':
      return null
  }
}
