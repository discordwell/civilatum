// The camera sense alone, at ?game=streamer&only=senses-camera: the live camera (mirrored, never sent anywhere), the
// readings, the mood with its confidence, calibration, readings a second, and a canvas animation beside it whose frame
// rate shows what the tracker costs the game.
//
// URL: fake=cycle|swings|refused|hang|unsupported|failed runs on the scripted fake instead of a camera, and start=1
// starts the fake without a click (a real camera always waits for one). big=<0..1> sets how big an expression must be
// to count (0 reads with the fitted classifier alone). `window.cameraPart` holds the sense and the animation's frame
// times, for scripted checks (check/measure.mjs).
import { useEffect, useMemo, useRef, useState } from 'react'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource-variable/martian-mono'
import { createCamera } from './camera'
import { createFakeCamera, FAKE_SCRIPTS, type FakeScriptName } from './fake'
import { PRIVACY_NOTICE } from './index'
import type { CameraEvent, CameraSense, CameraSnapshot, FaceMood, FacePose } from './types'
import './part.css'

type Logged = { at: number; text: string; kind: 'mood' | 'status' }

const MOOD_WORD: Record<FaceMood, string> = {
  happy: 'Happy', frustrated: 'Frustrated', bored: 'Bored', neutral: 'Neutral', away: 'No face in view',
}
const CALIBRATION_WORD: Record<CameraSnapshot['calibration'], string> = {
  none: 'not yet',
  measuring: 'reading your resting face',
  measured: 'your resting face, read just now',
  stored: 'your resting face, kept from last time',
  population: 'a typical resting face (yours was never steady)',
}

function readParams(search: string) {
  const q = new URLSearchParams(search)
  const fake = q.get('fake')
  return {
    fake: fake !== null && fake in FAKE_SCRIPTS ? (fake as FakeScriptName) : fake !== null ? ('cycle' as const) : null,
    start: q.get('start') === '1',
    big: q.has('big') ? Number(q.get('big')) : undefined,
  }
}

declare global {
  interface Window {
    cameraPart?: { sense: CameraSense; frameTimes: () => number[] }
  }
}

export default function CameraPart() {
  const params = useMemo(() => readParams(location.search), [])
  const sense = useMemo(() => {
    if (params.fake) return createFakeCamera(params.fake)
    return createCamera(params.big === undefined ? {} : { tracker: { big: params.big } })
  }, [params])
  const [snap, setSnap] = useState(() => sense.snapshot())
  const [log, setLog] = useState<Logged[]>([])
  const frameTimes = useRef<number[]>([])

  useEffect(() => {
    window.cameraPart = { sense, frameTimes: () => frameTimes.current }
    const off = sense.subscribe((e: CameraEvent) => {
      // Poses come 30 a second and strength updates up to 4: the log keeps to changes of mood and status.
      if (e.type === 'pose' || (e.type === 'mood' && e.mood === e.previous)) return
      const text =
        e.type === 'mood' ? `${MOOD_WORD[e.mood]}, strength ${e.strength.toFixed(1)}` : `${e.status}: ${e.message}`
      setLog((l) => [{ at: e.at, text, kind: e.type }, ...l].slice(0, 12))
    })
    let raf = 0
    let lastText = 0
    const loop = (t: number) => {
      // The readings redraw at 15 Hz; the pose face redraws with every animation frame.
      if (t - lastText > 66) {
        lastText = t
        setSnap(sense.snapshot())
      } else setSnap((s) => ({ ...s, pose: sense.snapshot().pose }))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    if (params.fake && params.start) sense.start()
    return () => {
      off()
      cancelAnimationFrame(raf)
      sense.stop()
    }
  }, [sense, params])

  const running = !['off', 'refused', 'unsupported', 'failed'].includes(snap.status)
  return (
    <div className="cam-part">
      <header>
        <h1>Camera sense</h1>
        <p className="cam-notice">{PRIVACY_NOTICE}</p>
        <p className="cam-sub">
          The tracker runs in this tab and cannot reach the network. Your resting face is kept in this browser as twenty
          numbers, never as a picture.
        </p>
        <div className="cam-buttons">
          <button type="button" onClick={() => sense.start()} disabled={running}>
            {snap.status === 'refused' || snap.status === 'failed' ? 'Try the camera again' : 'Turn the camera on'}
          </button>
          <button type="button" onClick={() => sense.stop()} disabled={snap.status === 'off'}>
            Turn it off
          </button>
          <button type="button" onClick={() => sense.recalibrate()} disabled={snap.status !== 'tracking'}>
            Read my resting face again
          </button>
          {params.fake && <span className="cam-fake">fake camera: {params.fake}</span>}
        </div>
        <p className={`cam-status cam-status-${snap.status}`} data-status={snap.status}>
          {snap.message}
        </p>
      </header>
      <main>
        <section className="cam-panel cam-video">
          <h2>Camera (only on this screen)</h2>
          <Preview stream={snap.preview} />
        </section>
        <section className="cam-panel">
          <h2>Mood</h2>
          <div className={`cam-mood cam-mood-${snap.mood ?? 'none'}`} data-mood={snap.mood ?? ''}>
            {snap.mood ? MOOD_WORD[snap.mood] : '-'}
          </div>
          <p className="cam-mood-numbers">
            {snap.mood
              ? `confidence ${Math.round(snap.confidence * 100)}%, strength ${snap.strength.toFixed(2)}`
              : 'no reading yet'}
          </p>
          <h3>How big (must pass the line to count)</h3>
          <Bar name="grin" value={snap.strengths.happy} line={0.5} />
          <Bar name="scowl" value={snap.strengths.frustrated} line={0.5} />
          <h3>Evidence</h3>
          <Bar name="happy" value={snap.scores.happy} line={0.5} />
          <Bar name="frustrated" value={snap.scores.frustrated} line={0.5} />
          <Bar name="bored" value={snap.scores.bored} line={0.5} />
          <Bar name="moving" value={snap.energy} />
          <dl className="cam-facts">
            <dt>Resting face</dt>
            <dd>
              {CALIBRATION_WORD[snap.calibration]}
              {snap.calibration === 'measuring' && ` ${Math.round(snap.calibrationProgress * 100)}%`}
            </dd>
            <dt>Readings</dt>
            <dd data-rate={snap.readingsPerSecond}>
              {snap.readingsPerSecond} a second (cap {snap.cap})
            </dd>
            <dt>Tracker</dt>
            <dd>{snap.delegate ? `${snap.delegate}, in a worker` : 'not loaded'}</dd>
            <dt>Network</dt>
            <dd>
              {snap.refusedRequests ? `nothing sent; refused ${snap.refusedRequests} metrics upload` : 'nothing sent'}
            </dd>
          </dl>
        </section>
        <section className="cam-panel">
          <h2>Pose</h2>
          <PoseFace pose={snap.pose} />
          <PoseTable pose={snap.pose} />
        </section>
        <section className="cam-panel">
          <h2>Game frames</h2>
          <Animation frameTimes={frameTimes} />
        </section>
        <section className="cam-panel cam-log">
          <h2>Events</h2>
          <ol>
            {log.map((l, i) => (
              <li key={`${l.at}-${i}`} className={`cam-log-${l.kind}`}>
                <time>{(l.at / 1000).toFixed(1)} s</time> {l.text}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  )
}

function Preview({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = ref.current
    if (!video) return
    video.srcObject = stream
    if (stream) video.play().catch(() => {})
  }, [stream])
  return (
    <div className="cam-preview">
      <video ref={ref} muted playsInline />
      {!stream && <p>No camera open.</p>}
    </div>
  )
}

function Bar({ name, value, line }: { name: string; value: number; line?: number }) {
  const over = line !== undefined && value >= line
  return (
    <div className="cam-bar">
      <span>{name}</span>
      <i>
        <b style={{ width: `${Math.round(value * 100)}%` }} className={over ? 'cam-over' : ''} />
        {line !== undefined && <em style={{ left: `${line * 100}%` }} />}
      </i>
      <span>{value.toFixed(2)}</span>
    </div>
  )
}

const POSE_ROWS: [keyof FacePose, string][] = [
  ['turn', '-1..1'], ['tilt', '-1..1'], ['nod', '-1..1'], ['mouthOpen', '0..1'], ['smile', '0..1'],
  ['browLeft', '-1..1'], ['browRight', '-1..1'], ['eyeLeft', '0..1'], ['eyeRight', '0..1'],
]

function PoseTable({ pose }: { pose: FacePose }) {
  return (
    <table className="cam-pose">
      <tbody>
        <tr>
          <th>present</th>
          <td>{pose.present ? 'yes' : 'no'}</td>
          <td />
        </tr>
        {POSE_ROWS.map(([k, range]) => (
          <tr key={k}>
            <th>{k}</th>
            <td>{(pose[k] as number).toFixed(2)}</td>
            <td>{range}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** A plain diagram of the pose, to check its numbers and mirroring by eye. The game's cartoon is drawn elsewhere. */
function PoseFace({ pose }: { pose: FacePose }) {
  const eye = (x: number, open: number) => (
    <g>
      <ellipse cx={x} cy={-12} rx={13} ry={Math.max(1.5, 11 * open)} className="cam-eye" />
      {open > 0.25 && <circle cx={x + pose.turn * 6} cy={-12 + pose.nod * 3} r={4} className="cam-pupil" />}
    </g>
  )
  // A lowered brow slants down toward the nose, a raised one lifts.
  const brow = (x: number, side: -1 | 1, v: number) => {
    const y = -34 - v * 10
    const slant = v < 0 ? -v * 8 : 0
    return <line x1={x - 14 * side} y1={y} x2={x + 14 * side} y2={y + slant} className="cam-brow" />
  }
  const w = 22 + pose.smile * 8
  const curve = pose.smile * 14
  const open = pose.mouthOpen * 26
  return (
    <svg viewBox="-100 -100 200 200" className={`cam-face ${pose.present ? '' : 'cam-face-away'}`}>
      <g transform={`translate(${pose.turn * 22} ${pose.nod * 14}) rotate(${pose.tilt * 30})`}>
        <circle r={72} className="cam-head" />
        {eye(-28, pose.eyeLeft)}
        {eye(28, pose.eyeRight)}
        {brow(-28, 1, pose.browLeft)}
        {brow(28, -1, pose.browRight)}
        <path
          d={`M ${-w} 30 Q 0 ${30 + curve * 2} ${w} 30 Q 0 ${30 + curve + open * 2} ${-w} 30 Z`}
          className="cam-mouth"
        />
      </g>
      {!pose.present && (
        <text y={92} textAnchor="middle" className="cam-face-note">
          no face in view
        </text>
      )}
    </svg>
  )
}

/** A stand-in for the game: balls bouncing on a canvas, with the frame rate it keeps while the tracker runs. */
function Animation({ frameTimes }: { frameTimes: React.MutableRefObject<number[]> }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [fps, setFps] = useState({ fps: 0, p95: 0 })
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const balls = Array.from({ length: 24 }, (_, i) => ({
      x: 20 + i * 11, y: 20 + ((i * 37) % 140), vx: 1.3 + (i % 5) * 0.4, vy: 1 + (i % 3),
    }))
    let raf = 0
    let last = 0
    let shown = 0
    const loop = (t: number) => {
      if (last) frameTimes.current.push(t - last)
      if (frameTimes.current.length > 600) frameTimes.current.splice(0, frameTimes.current.length - 600)
      last = t
      const { width: W, height: H } = ctx.canvas
      ctx.fillStyle = '#0a262c'
      ctx.fillRect(0, 0, W, H)
      for (const [i, b] of balls.entries()) {
        b.x += b.vx
        b.y += b.vy
        if (b.x < 8 || b.x > W - 8) b.vx = -b.vx
        if (b.y < 8 || b.y > H - 8) b.vy = -b.vy
        ctx.fillStyle = ['#4fe0a4', '#ff8f3f', '#8fc8ff', '#ffd15c'][i % 4]
        ctx.beginPath()
        ctx.arc(b.x, b.y, 7, 0, Math.PI * 2)
        ctx.fill()
      }
      if (t - shown > 500) {
        shown = t
        const recent = frameTimes.current.slice(-120)
        const sorted = [...recent].sort((a, b) => a - b)
        const mean = recent.reduce((a, b) => a + b, 0) / Math.max(1, recent.length)
        setFps({ fps: mean ? 1000 / mean : 0, p95: sorted[Math.floor(sorted.length * 0.95)] ?? 0 })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [frameTimes])
  return (
    <div className="cam-anim">
      <canvas ref={canvas} width={320} height={180} />
      <p data-fps={fps.fps.toFixed(1)}>
        {fps.fps.toFixed(1)} fps, slowest 5% of frames {fps.p95.toFixed(1)} ms
      </p>
    </div>
  )
}
