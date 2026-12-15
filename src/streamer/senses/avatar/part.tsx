// The face alone, for building and checking it: `?game=streamer&only=senses-avatar`.
// Both sizes the facecam is drawn at, a slider for every pose value, a button per mood and per big reaction (what a
// key press would show), the happy-frustrated-happy sequence and a scripted camera reel. URL parameters set everything, for screenshots:
//   mood=happy|frustrated|bored|neutral   t=<seconds> freezes the idle there   present=0 empties the chair
//   yaw, pitch, roll, eyeL, eyeR, lookX, lookY, browL, browR, furrow, open, smile, frown, pucker, shiftX = <number>
//   talk=<0..1> yell=1   seq=mood|camera plays a script   grid=moods|reactions draws a sheet of faces
import '@fontsource-variable/archivo/standard.css'
import { useEffect, useMemo, useState } from 'react'
import { rigTarget, type Channel } from './rig'
import { CAMERA_REEL, MOOD_SWINGS, REACTIONS, cueAt, type FaceScript } from './script'
import { FACE_MOODS, POSE_FIELDS, POSE_RANGES, type FaceMood, type FaceVoice, type PoseField, type PoseInput } from './types'
import { XqcFace } from './XqcFace'
import './part.css'

const SHORT: Record<string, PoseField> = {
  yaw: 'head.yaw',
  pitch: 'head.pitch',
  roll: 'head.roll',
  eyeL: 'eyes.openScreenLeft',
  eyeR: 'eyes.openScreenRight',
  lookX: 'eyes.lookX',
  lookY: 'eyes.lookY',
  browL: 'brows.raiseScreenLeft',
  browR: 'brows.raiseScreenRight',
  furrow: 'brows.furrow',
  open: 'mouth.open',
  smile: 'mouth.smile',
  frown: 'mouth.frown',
  pucker: 'mouth.pucker',
  shiftX: 'mouth.shiftX',
}
const SHORT_OF = Object.fromEntries(Object.entries(SHORT).map(([k, v]) => [v, k])) as Record<PoseField, string>

type Fields = Partial<Record<PoseField, number>>

/** The pose the sliders describe: only the fields someone set; the rest are left to the idle. */
function inputOf(f: Fields, present: boolean): PoseInput {
  return {
    present,
    head: { yaw: f['head.yaw'], pitch: f['head.pitch'], roll: f['head.roll'] },
    eyes: { openScreenLeft: f['eyes.openScreenLeft'], openScreenRight: f['eyes.openScreenRight'], lookX: f['eyes.lookX'], lookY: f['eyes.lookY'] },
    brows: { raiseScreenLeft: f['brows.raiseScreenLeft'], raiseScreenRight: f['brows.raiseScreenRight'], furrow: f['brows.furrow'] },
    mouth: { open: f['mouth.open'], smile: f['mouth.smile'], frown: f['mouth.frown'], pucker: f['mouth.pucker'], shiftX: f['mouth.shiftX'] },
  }
}

const num = (s: string | null) => (s === null || s.trim() === '' || !Number.isFinite(Number(s)) ? undefined : Number(s))

type Seq = 'mood' | 'camera'
type Grid = 'moods' | 'reactions'
type Start = { mood: FaceMood; fields: Fields; present: boolean; voice: FaceVoice; at?: number; seq: Seq | null; grid: Grid | null }

function fromUrl(): Start {
  const q = new URLSearchParams(location.search)
  const fields: Fields = {}
  for (const [k, v] of q) {
    const f = SHORT[k] ?? POSE_FIELDS.find((p) => p === k)
    const x = num(v)
    if (f && x !== undefined) fields[f] = x
  }
  const seq = q.get('seq')
  const grid = q.get('grid')
  return {
    mood: FACE_MOODS.find((m) => m === q.get('mood')) ?? 'happy',
    fields,
    present: q.get('present') !== '0',
    voice: { talk: num(q.get('talk')) ?? 0, yell: q.get('yell') === '1' },
    at: num(q.get('t')),
    seq: seq === 'mood' || seq === 'camera' ? seq : null,
    grid: grid === 'moods' || grid === 'reactions' ? grid : null,
  }
}

const SCRIPTS: Record<Seq, FaceScript> = { mood: MOOD_SWINGS, camera: CAMERA_REEL }

/** Plays a script: the cue in force, updated when it changes; the face reads the pose itself every frame. */
function useScript(which: Seq | null) {
  const [cue, setCue] = useState(() => (which ? cueAt(SCRIPTS[which], 0) : null))
  const [startedAt, setStartedAt] = useState(() => performance.now())
  useEffect(() => {
    if (!which) return setCue(null)
    const t0 = performance.now()
    setStartedAt(t0)
    const tick = () => {
      const next = cueAt(SCRIPTS[which], (performance.now() - t0) / 1000)
      setCue((c) => (c === next ? c : next))
    }
    tick()
    const iv = setInterval(tick, 100)
    return () => clearInterval(iv)
  }, [which])
  return { cue, startedAt }
}

function Cam({ size, ...face }: { size: 'big' | 'small' } & Parameters<typeof XqcFace>[0]) {
  return (
    <figure className={`av-cam av-${size}`}>
      <div className="av-cam-body">
        <XqcFace {...face} />
      </div>
      <figcaption>{size === 'big' ? '228 x 200' : '120 x 100'}</figcaption>
    </figure>
  )
}

const REACTION_LABEL: Record<keyof typeof REACTIONS, string> = { laugh: 'Laugh', rage: 'Rage', shock: 'Shock', jawDrop: 'Jaw drop' }

const MOOD_LABEL: Record<FaceMood, string> = { happy: 'Happy', frustrated: 'Frustrated', bored: 'Bored', neutral: 'Neutral' }

function Slider({ field, value, onChange }: { field: PoseField; value: number | undefined; onChange: (v: number | undefined) => void }) {
  const r = POSE_RANGES[field]
  const span = r.max - r.min
  return (
    <label className={`av-slider${value === undefined ? ' idle' : ''}`}>
      <span className="av-slider-name">{SHORT_OF[field]}</span>
      <input
        type="range"
        min={r.min}
        max={r.max}
        step={span > 2 ? 1 : 0.01}
        value={value ?? r.rest}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="av-slider-value">{value === undefined ? 'idle' : span > 2 ? `${value}°` : value.toFixed(2)}</span>
      <button type="button" className="av-x" aria-label={`Leave ${SHORT_OF[field]} to the idle`} onClick={() => onChange(undefined)} disabled={value === undefined}>
        ×
      </button>
    </label>
  )
}

const GROUPS: { name: string; fields: PoseField[] }[] = [
  { name: 'Head', fields: ['head.yaw', 'head.pitch', 'head.roll'] },
  { name: 'Eyes', fields: ['eyes.openScreenLeft', 'eyes.openScreenRight', 'eyes.lookX', 'eyes.lookY'] },
  { name: 'Brows', fields: ['brows.raiseScreenLeft', 'brows.raiseScreenRight', 'brows.furrow'] },
  { name: 'Mouth', fields: ['mouth.open', 'mouth.smile', 'mouth.frown', 'mouth.pucker', 'mouth.shiftX'] },
]

/** The first moment in a mood's idle where a channel is at its height: a laugh, a rage, a yawn. */
function peakOf(mood: FaceMood, ch: Channel): number {
  let best = 0
  let at = 0
  for (let t = 0; t < 20; t += 0.05) {
    const v = rigTarget(null, mood, {}, t)[ch]
    if (v > best + 1e-3) {
      best = v
      at = t
    }
  }
  return Math.round(at * 100) / 100
}

type Tile = { note: string; mood: FaceMood; pose?: PoseInput; voice?: FaceVoice; at: number }

function sheet(kind: Grid): Tile[] {
  if (kind === 'moods')
    return FACE_MOODS.flatMap((mood): Tile[] => [
      { note: `${MOOD_LABEL[mood]}`, mood, at: 0.9 },
      {
        note: `${MOOD_LABEL[mood]}: ${mood === 'happy' ? 'big laugh' : mood === 'frustrated' ? 'rage' : mood === 'bored' ? 'yawn' : 'huh?'}`,
        mood,
        at: peakOf(mood, mood === 'happy' ? 'laugh' : mood === 'frustrated' ? 'rage' : mood === 'bored' ? 'drop' : 'browL'),
      },
    ])
  return CAMERA_REEL.cues.map((c) => ({ note: c.note, mood: c.mood, pose: c.pose, voice: c.voice, at: 1 }))
}

function Sheet({ kind }: { kind: Grid }) {
  const tiles = useMemo(() => sheet(kind), [kind])
  return (
    <main className="av-root av-sheet">
      {tiles.map((t) => (
        <section key={t.note} className="av-tile" data-note={t.note}>
          <h2>{t.note}</h2>
          <div className="av-pair">
            <Cam size="big" mood={t.mood} pose={t.pose} voice={t.voice} at={t.at} />
            <Cam size="small" mood={t.mood} pose={t.pose} voice={t.voice} at={t.at} />
          </div>
        </section>
      ))}
    </main>
  )
}

export default function AvatarPart() {
  const init = useMemo(fromUrl, [])
  const [mood, setMood] = useState<FaceMood>(init.mood)
  const [fields, setFields] = useState<Fields>(init.fields)
  const [present, setPresent] = useState(init.present)
  const [voice, setVoice] = useState<FaceVoice>(init.voice)
  const [seq, setSeq] = useState<Seq | null>(init.seq)
  const { cue, startedAt } = useScript(seq)
  // A reaction button stands for a key press: its pose for three seconds, then back to the sliders and the idle.
  const [burst, setBurst] = useState<keyof typeof REACTIONS | null>(null)
  useEffect(() => {
    if (!burst) return
    const id = setTimeout(() => setBurst(null), 3000)
    return () => clearTimeout(id)
  }, [burst])
  const at = init.at

  const input = useMemo(() => inputOf(fields, present), [fields, present])
  // A script's pose is read by the face once per frame, the way a camera reader is.
  const scripted = useMemo(
    () => (seq ? () => cueAt(SCRIPTS[seq], (performance.now() - startedAt) / 1000).pose : undefined),
    [seq, startedAt],
  )
  if (init.grid) return <Sheet kind={init.grid} />

  const face = {
    mood: cue?.mood ?? mood,
    pose: seq ? scripted : burst ? { ...REACTIONS[burst], present } : input,
    voice: cue?.voice ?? voice,
    at,
  }
  const set = (f: PoseField, v: number | undefined) => {
    setSeq(null)
    setFields((old) => {
      const next = { ...old }
      if (v === undefined) delete next[f]
      else next[f] = v
      return next
    })
  }
  return (
    <main className="av-root">
      <header className="av-head">
        <h1>This is you</h1>
        <p>
          The cartoon in the facecam. With no pose it plays the mood's idle, as a keyboard player sees it. Each slider you
          move takes over that one value, the way a camera would. A reaction shows for three seconds, as a key press would.
        </p>
      </header>
      <div className="av-layout">
        <section className="av-stage" aria-label="The face at both facecam sizes">
          <div className="av-pair">
            <Cam size="big" {...face} />
            <Cam size="small" {...face} />
          </div>
          <p className="av-now" aria-live="polite">
            {cue ? `Playing: ${cue.note}` : burst ? `${MOOD_LABEL[mood]}, ${REACTION_LABEL[burst].toLowerCase()} for three seconds` : `${MOOD_LABEL[mood]}${Object.keys(fields).length ? ', posed by the sliders' : ', idle'}${present ? '' : ', out of view'}`}
          </p>
        </section>
        <section className="av-controls" aria-label="Pose and mood">
          <div className="av-row" role="group" aria-label="Mood">
            {FACE_MOODS.map((m) => (
              <button
                key={m}
                type="button"
                className="av-btn"
                aria-pressed={!seq && mood === m}
                onClick={() => {
                  setSeq(null)
                  setMood(m)
                }}
              >
                {MOOD_LABEL[m]}
              </button>
            ))}
          </div>
          <div className="av-row">
            <button type="button" className="av-btn av-play" aria-pressed={seq === 'mood'} onClick={() => setSeq(seq === 'mood' ? null : 'mood')}>
              {seq === 'mood' ? 'Stop' : 'Play sequence'}
            </button>
            <button type="button" className="av-btn" aria-pressed={seq === 'camera'} onClick={() => setSeq(seq === 'camera' ? null : 'camera')}>
              {seq === 'camera' ? 'Stop' : 'Camera reel'}
            </button>
            <button
              type="button"
              className="av-btn"
              onClick={() => {
                setSeq(null)
                setFields({})
                setPresent(true)
                setVoice({ talk: 0, yell: false })
              }}
            >
              Reset
            </button>
          </div>
          <div className="av-row" role="group" aria-label="Reactions">
            {(Object.keys(REACTIONS) as (keyof typeof REACTIONS)[]).map((k) => (
              <button
                key={k}
                type="button"
                className="av-btn"
                aria-pressed={burst === k}
                onClick={() => {
                  setSeq(null)
                  setBurst(k)
                }}
              >
                {REACTION_LABEL[k]}
              </button>
            ))}
          </div>
          <label className="av-check">
            <input type="checkbox" checked={present} onChange={(e) => setPresent(e.target.checked)} /> Face in view
          </label>
          {GROUPS.map((g) => (
            <fieldset key={g.name} className="av-group">
              <legend>{g.name}</legend>
              {g.fields.map((f) => (
                <Slider key={f} field={f} value={fields[f]} onChange={(v) => set(f, v)} />
              ))}
            </fieldset>
          ))}
          <fieldset className="av-group">
            <legend>Voice</legend>
            <label className="av-slider">
              <span className="av-slider-name">talk</span>
              <input type="range" min={0} max={1} step={0.01} value={voice.talk ?? 0} onChange={(e) => setVoice((v) => ({ ...v, talk: Number(e.target.value) }))} />
              <span className="av-slider-value">{(voice.talk ?? 0).toFixed(2)}</span>
            </label>
            <label className="av-check">
              <input type="checkbox" checked={voice.yell ?? false} onChange={(e) => setVoice((v) => ({ ...v, yell: e.target.checked }))} /> Yell
            </label>
          </fieldset>
        </section>
      </div>
    </main>
  )
}
