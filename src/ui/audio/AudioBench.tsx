// `?only=audio`: the sound bench, for the humans who tune the sound. The board is laid out like the stereo
// field it controls: work-laptop sounds on the left in the government's beige, home-laptop sounds on the right
// in the terminal's glow, and you in the middle with the music, the game's own stings and the level check.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Button, DevPane, GovWindow, Meter, Panel, Stage, StatusPill, WorldScope, cx } from '../kit'
import type { View } from '../../sim/types'
import { CHECK_NAMES, runAudioChecks } from './check'
import type { AudioReport, SoundCheck } from './check'
import { audioLevels, audioStatus, initAudio, isMuted, onPlayed, playSound, setAudition, setMuted, sfx, useMuted } from './engine'
import { useGame } from '../store'
import { LAPTOP_PAN, musicInputsOf } from './mix'
import type { MusicInputs } from './mix'
import { LAYER_AT, chordAt, musicParams, stepNotes } from './music'
import type { MusicParams, MusicVoice } from './music'
import { SOUNDS, SOUND_IDS } from './sounds'
import type { Side, SoundId, SoundParams } from './sounds'
import './AudioBench.css'

interface Variant {
  label: string
  p: SoundParams
}
const n = (...xs: number[]): Variant[] => xs.map((x) => ({ label: String(x), p: { n: x } }))
const VARIANTS: Partial<Record<SoundId, Variant[]>> = {
  mail: n(1, 2, 3),
  ring: [{ label: 'early', p: { v: 0 } }, { label: 'late', p: { v: 1 } }],
  tick: [{ label: 'tick', p: { n: 0 } }, { label: 'tock', p: { n: 1 } }],
  right: [{ label: 'notetaker', p: { v: 0.6 } }],
  breachStage: n(1, 2, 3, 4),
  promptSpin: [{ label: 'sloppy', p: { v: 0.3 } }, { label: 'perfect', p: { v: 1 } }],
  agentStop: [0, 1, 2, 3].map((x) => ({ label: `${x + 1}`, p: { n: x } })),
  agentDecide: [0, 1, 2].map((x) => ({ label: `${x + 1}`, p: { n: x } })),
  offRails: n(1, 2, 3),
  decisionRight: [{ label: 'punted', p: { v: 0.7 } }],
  decisionWrong: [{ label: 'punted', p: { v: 0.7 } }],
  heatStage: n(1, 2, 3, 4),
  tierUp: n(1, 2, 3, 4, 5),
  moneyIn: [{ label: '$12', p: { v: 0.04 } }, { label: '$260', p: { v: 0.87 } }],
  step: [{ label: 'left foot', p: { n: 0 } }, { label: 'right foot', p: { n: 1 } }],
}

const bySide = (sides: Side[]) => SOUND_IDS.filter((id) => sides.includes(SOUNDS[id].side))
const WORK_SOUNDS = bySide(['work'])
const HOME_SOUNDS = bySide(['home'])
const UI_SOUNDS: SoundId[] = ['key', 'send', 'click', 'deny', 'step', 'door', 'stairs', 'open', 'close']
const GAME_SOUNDS = bySide(['center', 'room', 'hallway']).filter((id) => !UI_SOUNDS.includes(id))

/** Where each side sits in the stereo field, -1..1. */
const PAN: Record<Side, number> = { work: -LAPTOP_PAN, home: LAPTOP_PAN, room: 0, hallway: 0, center: 0 }

const VIEWS: { view: View; label: string; hint: string }[] = [
  { view: 'work', label: 'Work laptop', hint: 'home is muffled' },
  { view: 'room', label: 'Room', hint: 'both a little soft' },
  { view: 'hallway', label: 'Hallway', hint: 'the room is behind a door' },
  { view: 'home', label: 'Home laptop', hint: 'work is muffled' },
]
const PHASES: { phase: MusicInputs['phase']; label: string }[] = [
  { phase: 'brief', label: 'Morning brief' },
  { phase: 'day', label: 'Day' },
  { phase: 'summary', label: 'Night summary' },
  { phase: 'lost', label: 'Run over' },
]
const VOICES: { v: MusicVoice; label: string }[] = [
  { v: 'keys', label: 'keys' },
  { v: 'bass', label: 'bass' },
  { v: 'arp', label: 'arp' },
  { v: 'kick', label: 'kick' },
  { v: 'snare', label: 'snare' },
  { v: 'clap', label: 'clap' },
  { v: 'hat', label: 'hats' },
  { v: 'openhat', label: 'open hat' },
  { v: 'tick', label: 'clock' },
]
const NOTE_NAMES = ['F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B', 'C', 'C♯', 'D', 'E♭', 'E']
const PROG_NAMES: Record<MusicParams['prog'], string> = { day: 'I vi ii V', evening: 'I iii IV iv', drive: 'vi IV I V' }
const BEDTIME = 20 * 60 + 20

const fmtMin = (m: number) => {
  const h = Math.floor(m / 60)
  return `${h % 12 === 0 ? 12 : h % 12}:${String(Math.floor(m % 60)).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
const fmtDb = (db: number) => (db < -99 ? '−∞' : `${db < 0 ? '−' : '+'}${Math.abs(db).toFixed(1)}`)

/** Every bench button is a gesture: the first one wakes the audio. */
function fire(id: SoundId, p?: SoundParams) {
  initAudio()
  playSound(id, SOUNDS[id].side, p)
}

export function AudioBench() {
  const muted = useMuted()
  const [follow, setFollow] = useState(false)
  const [view, setView] = useState<View>('work')
  const [urgency, setUrgency] = useState(0.15)
  const [minute, setMinute] = useState(11 * 60)
  const [tier, setTier] = useState(1)
  const [phase, setPhase] = useState<MusicInputs['phase']>('day')
  const [ringing, setRinging] = useState(false)
  const [callout, setCallout] = useState(false)
  const [report, setReport] = useState<AudioReport | null>(null)
  const [checking, setChecking] = useState(false)

  const inputs: MusicInputs = { phase, urgency, dayFrac: (minute - 540) / (BEDTIME - 540), evening: minute >= 17 * 60, bedtimeIn: BEDTIME - minute, tier }
  // Following the game, the knobs show what the game is feeding the engine.
  const s = useGame()
  const game = musicInputsOf(s)
  const shown = follow
    ? { view: s.player.view, urgency: game.urgency, minute: s.clock.minute, bedtime: s.clock.bedtime, tier: s.project.tier, phase: game.phase, ringing: s.work.meetings.some((m) => m.state === 'ringing'), callout: s.work.meetings.some((m) => m.callout) }
    : { view, urgency, minute, bedtime: BEDTIME, tier, phase, ringing, callout }
  useEffect(() => {
    setAudition(
      follow
        ? null
        : { listener: { view, hallway: view === 'hallway' ? 1 : 0, away: false, paused: false, phase: 'day' }, music: inputs, ringing, ringLate: 0.2, callout },
    )
  })
  useEffect(() => () => setAudition(null), [])

  const runCheck = async () => {
    setChecking(true)
    try {
      const r = await runAudioChecks()
      setReport(r)
      ;(window as unknown as { civAudioReport?: AudioReport }).civAudioReport = r
    } finally {
      setChecking(false)
    }
  }
  useEffect(() => {
    // For end-to-end checks: civAudio.check() renders everything and returns the report; `played` logs every
    // sound the engine starts, with its side.
    const played: { id: SoundId; side: Side; p?: SoundParams }[] = []
    Object.assign(window, { civAudio: { check: runAudioChecks, play: fire, sfx, status: audioStatus, levels: audioLevels, setMuted, isMuted, played } })
    return onPlayed((c) => void played.push({ id: c.id, side: c.side, p: c.p }))
  }, [])

  const byId = useMemo(() => new Map(report?.sounds.map((s) => [s.id, s])), [report])
  const failing = report ? report.sounds.filter((s) => s.problems.length).length + report.checks.filter((c) => !c.ok).length : 0

  return (
    <Stage>
      <WorldScope world="game" fill className="ab">
        <header className="ab-top">
          <div className="ab-title">
            <h1 className="k-hype-num">Sound bench</h1>
            <p>Every sound is synthesized as it plays. Work is your left ear, home your right.</p>
          </div>
          <div className="ab-ears">
            <StereoField />
            <div className="ab-views" role="group" aria-label="Listen from">
              {VIEWS.map((v) => (
                <button key={v.view} type="button" title={v.hint} className={cx('ab-view', `ab-view-${v.view}`, shown.view === v.view && 'ab-on')} disabled={follow} onMouseDown={(e) => e.preventDefault()} onClick={() => (initAudio(), setView(v.view))}>
                  <b>{v.label}</b>
                  <small>{v.hint}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="ab-top-ctl">
            <div className="ab-top-btns">
              <EngineChip />
              <Button size="md" active={muted} onClick={() => (initAudio(), setMuted(!muted))}>
                {muted ? 'Unmute' : 'Mute'}
              </Button>
              <Button size="md" variant="primary" disabled={checking} onClick={() => (initAudio(), void runCheck())}>
                {checking ? 'Rendering…' : 'Run level check'}
              </Button>
            </div>
            <label className="ab-follow">
              <input type="checkbox" checked={follow} onChange={(e) => (initAudio(), setFollow(e.target.checked))} />
              <span>Follow the game: the fixture's view, urgency and meetings drive the mix and the music</span>
            </label>
          </div>
        </header>

        <div className={cx('ab-cols', `ab-at-${shown.view}`)}>
          <GovWindow
            className="ab-work"
            title="Sound Events - Work Laptop (Left Channel) - FIPS Mode"
            status={
              <>
                <span>{WORK_SOUNDS.length} sounds</span>
                <span>Panned {Math.round(LAPTOP_PAN * 100)}% left</span>
                <span>All audio is a federal record.</span>
              </>
            }
          >
            <div className="ab-work-head">
              <span>Sound</span>
              <span>Variants</span>
              <span>Peak</span>
            </div>
            <ul className="ab-list ab-work-list">
              {WORK_SOUNDS.map((id) => (
                <SoundRow key={id} id={id} check={byId.get(id)} />
              ))}
            </ul>
          </GovWindow>

          <div className="ab-mid">
            <Panel title="Music" aside={<PhasePicker phase={shown.phase} setPhase={setPhase} disabled={follow} />} className="ab-music">
              <div className="ab-knobs">
                <Slider label="Urgency" value={shown.urgency} min={0} max={1} step={0.01} disabled={follow} onChange={setUrgency} show={`${Math.round(shown.urgency * 100)}%`} />
                <Slider label="Time" value={shown.minute} min={540} max={shown.bedtime} step={5} disabled={follow} onChange={setMinute} show={fmtMin(shown.minute)} />
                <div className="ab-row2">
                <div className="ab-tier">
                  <span className="ab-knob-label">Tier</span>
                  <div className="ab-seg">
                    {[0, 1, 2, 3, 4, 5].map((t) => (
                      <button key={t} type="button" className={cx(shown.tier === t && 'ab-on')} disabled={follow} onMouseDown={(e) => e.preventDefault()} onClick={() => setTier(t)}>
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="ab-toggles">
                  <Button size="sm" active={shown.ringing} disabled={follow} onClick={() => (initAudio(), setRinging(!ringing))}>
                    Meeting rings
                  </Button>
                  <Button size="sm" active={shown.callout} disabled={follow} onClick={() => (initAudio(), setCallout(!callout))}>
                    Callout clock
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={follow}
                    onClick={() => {
                      const next = Math.min(5, tier + 1)
                      setTier(next)
                      fire('tierUp', { n: next })
                    }}
                  >
                    Tier up!
                  </Button>
                </div>
                </div>
              </div>
              <Sequencer inputs={follow ? game : inputs} />
            </Panel>

            <Panel title="You, the room, the game" aside={`${UI_SOUNDS.length + GAME_SOUNDS.length} sounds, centre`} className="ab-game">
              <div className="ab-chips">
                {[...UI_SOUNDS, ...GAME_SOUNDS].map((id) => (
                  <GameChip key={id} id={id} check={byId.get(id)} />
                ))}
              </div>
            </Panel>

            <Panel
              title="Level check"
              aside={report ? `${report.sounds.length} sounds and ${report.checks.length} stress tests in ${report.ms} ms` : 'renders offline, measures, flags'}
              accent={report ? (report.ok ? 'good' : 'bad') : undefined}
              className="ab-check"
            >
              {report ? (
                <>
                  <p className={cx('ab-verdict', report.ok ? 'ab-pass' : 'ab-fail')}>{report.ok ? 'Everything passes. Nothing clips.' : `${failing} problem${failing === 1 ? '' : 's'}: see the red rows.`}</p>
                  <ul className="ab-checks">
                    {report.checks.map((c) => (
                      <li key={c.name} className={cx(!c.ok && 'ab-bad')} title={c.detail}>
                        <i aria-hidden="true">{c.ok ? '✓' : '✗'}</i>
                        <b>{c.name}</b>
                        <span>{c.short}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <>
                  <p className="ab-empty">Renders every sound offline, measures its peak, length and ear, and stacks the worst moment of the game on the loudest music to prove the limiter holds.</p>
                  <ul className="ab-checks ab-checks-pending">
                    {CHECK_NAMES.map((name) => (
                      <li key={name}>
                        <i aria-hidden="true">·</i>
                        <b>{name}</b>
                        <span>not run</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Panel>
          </div>

          <DevPane
            className="ab-home"
            glow="hype"
            header={
              <>
                <StatusPill tone="hype">right channel</StatusPill>
                <span className="ab-home-title">home laptop</span>
                <span className="ab-home-dim">~/civilatum/sounds</span>
              </>
            }
          >
            <ul className="ab-list ab-home-list">
              {HOME_SOUNDS.map((id) => (
                <SoundRow key={id} id={id} check={byId.get(id)} />
              ))}
            </ul>
          </DevPane>
        </div>
      </WorldScope>
    </Stage>
  )
}

function SoundRow({ id, check }: { id: SoundId; check?: SoundCheck }) {
  const def = SOUNDS[id]
  const vars = VARIANTS[id]
  const bad = check && check.problems.length > 0
  return (
    <li className={cx('ab-row', bad && 'ab-bad')} title={check?.problems.join(', ') || def.when}>
      <button type="button" className="ab-row-play" onMouseDown={(e) => e.preventDefault()} onClick={() => fire(id)}>
        <b>{def.label}</b>
        <small>{def.when}</small>
      </button>
      <span className="ab-vars">
        {vars?.map((v) =>
          def.side === 'work' ? (
            <Button key={v.label} size="sm" onClick={() => fire(id, v.p)}>
              {v.label}
            </Button>
          ) : (
            <button key={v.label} type="button" className="ab-mini" onMouseDown={(e) => e.preventDefault()} onClick={() => fire(id, v.p)}>
              {v.label}
            </button>
          ),
        )}
      </span>
      <Level check={check} />
    </li>
  )
}

function GameChip({ id, check }: { id: SoundId; check?: SoundCheck }) {
  const def = SOUNDS[id]
  const vars = VARIANTS[id]
  const bad = check && check.problems.length > 0
  return (
    <div className={cx('ab-chip', vars && 'ab-chip-wide', bad && 'ab-bad')} title={check?.problems.join(', ') || def.when}>
      <button type="button" className="ab-chip-play" onMouseDown={(e) => e.preventDefault()} onClick={() => fire(id)}>
        <b>{def.label}</b>
        {check && <Wave check={check} />}
      </button>
      {vars && (
        <span className="ab-chip-vars">
          {vars.map((v) => (
            <button key={v.label} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => fire(id, v.p)}>
              {v.label}
            </button>
          ))}
        </span>
      )}
    </div>
  )
}

function Level({ check }: { check?: SoundCheck }) {
  if (!check) return <span className="ab-level ab-level-empty">not rendered</span>
  return (
    <span className="ab-level">
      <Wave check={check} />
      <span className="ab-db">
        {fmtDb(check.peakDb)}
        <small>{check.length.toFixed(2)} s</small>
      </span>
    </span>
  )
}

/** The sound's peak envelope, mirrored, with the solo headroom line. */
function Wave({ check }: { check: SoundCheck }) {
  const W = 72
  const H = 20
  const pts = check.wave.map((v, i) => [(i / (check.wave.length - 1)) * W, Math.min(1, v / 0.5) * (H / 2)] as const)
  const top = pts.map(([x, y]) => `${x.toFixed(1)},${(H / 2 - y).toFixed(1)}`).join(' ')
  const bottom = [...pts].reverse().map(([x, y]) => `${x.toFixed(1)},${(H / 2 + y).toFixed(1)}`).join(' ')
  return (
    <svg className="ab-wave" viewBox={`0 0 ${W} ${H}`} width={W} height={H} aria-hidden="true">
      <polygon points={`${top} ${bottom}`} />
    </svg>
  )
}

function Slider({ label, value, min, max, step, show, disabled, onChange }: { label: string; value: number; min: number; max: number; step: number; show: string; disabled?: boolean; onChange: (v: number) => void }) {
  return (
    <label className={cx('ab-slider', disabled && 'ab-off')} style={{ ['--f' as string]: (value - min) / (max - min) } as CSSProperties}>
      <span className="ab-knob-label">{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} onChange={(e) => (initAudio(), onChange(Number(e.target.value)))} />
      <output className="k-hype-num">{show}</output>
    </label>
  )
}

function PhasePicker({ phase, setPhase, disabled }: { phase: MusicInputs['phase']; setPhase: (p: MusicInputs['phase']) => void; disabled: boolean }) {
  return (
    <span className="ab-seg ab-phase">
      {PHASES.map((p) => (
        <button key={p.phase} type="button" className={cx(phase === p.phase && 'ab-on')} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={() => (initAudio(), setPhase(p.phase))}>
          {p.label}
        </button>
      ))}
    </span>
  )
}

/** The engine's live state at animation rate. */
function useFrame<T>(read: () => T): T {
  const [v, setV] = useState(read)
  useEffect(() => {
    let raf = 0
    const loop = () => {
      setV(read())
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return v
}

/** The 16-step pattern the music is playing (or would play), with the playhead. */
function Sequencer({ inputs }: { inputs: MusicInputs }) {
  const st = useFrame(audioStatus)
  // Before the audio starts, show the pattern these knobs would play.
  const p = st.music ?? musicParams(inputs, inputs.urgency * 0.85 + 0.15 * inputs.dayFrac, 0, null)
  const bar = st.music ? st.bar : 0
  const grid = useMemo(() => {
    const cells = new Map<string, number>()
    for (let step = 0; step < 16; step++) for (const note of stepNotes(step, bar, p)) cells.set(`${note.v}:${step}`, Math.max(cells.get(`${note.v}:${step}`) ?? 0, note.vel))
    return cells
  }, [p, bar])
  const chord = chordAt(bar, p)
  const live = st.music !== null && st.state === 'running'
  const marks = [
    { at: LAYER_AT[0], label: 'bass' },
    { at: LAYER_AT[1], label: 'arp' },
    { at: LAYER_AT[2], label: 'four on the floor', side: 'left' as const },
  ]
  return (
    <div className={cx('ab-seq', !live && 'ab-seq-idle')}>
      <div className="ab-seq-stats">
        <Stat k="Tempo" v={p.mode === 'off' ? '—' : `${p.bpm}`} unit="bpm" />
        <Stat k="Layers" v={`${p.layers}`} unit="of 3" />
        <Stat k="Chords" v={PROG_NAMES[p.prog]} />
        <Stat k="Key" v={NOTE_NAMES[p.key]!} unit={p.mode === 'off' ? 'silent' : `bar ${(bar % 4) + 1}, bass ${NOTE_NAMES[(chord.bass - 53 + 120) % 12]}`} />
        <Stat k="Swing" v={`${Math.round(p.swing * 100)}`} unit="%" />
      </div>
      <Meter value={p.intensity} tone={p.intensity >= LAYER_AT[2] ? 'bad' : p.intensity >= LAYER_AT[1] ? 'warn' : 'good'} size="sm" marks={marks} label="Music intensity" className="ab-intensity" />
      <div className="ab-grid" role="img" aria-label={`Step pattern, ${p.mode}`}>
        {VOICES.map(({ v, label }) => (
          <div key={v} className={cx('ab-grid-row', `ab-v-${v}`)}>
            <span>{label}</span>
            {Array.from({ length: 16 }, (_, step) => {
              const vel = grid.get(`${v}:${step}`) ?? 0
              return <i key={step} className={cx(vel > 0 && 'ab-hit', live && st.step === (step + 1) % 16 && 'ab-head', step % 4 === 0 && 'ab-beat')} style={{ ['--vel' as string]: vel } as CSSProperties} />
            })}
          </div>
        ))}
      </div>
    </div>
  )
}

function Stat({ k, v, unit }: { k: string; v: string; unit?: string }) {
  return (
    <span className="ab-stat">
      <small>{k}</small>
      <b className="k-hype-num">{v}</b>
      {unit && <small>{unit}</small>}
    </span>
  )
}

function EngineChip() {
  const st = useFrame(() => audioStatus().state)
  const muted = useMuted()
  const [label, tone] = muted ? ['Muted', 'neutral'] : st === 'running' ? ['Live', 'good'] : st === 'off' ? ['Click to start', 'warn'] : ['Asleep', 'warn']
  return (
    <StatusPill tone={tone as 'good'} dot pulse={st !== 'running' && !muted}>
      {label}
    </StatusPill>
  )
}

interface Blip {
  key: number
  x: number
  to: number | null
  label: string
  big: boolean
}

/** Where each sound landed, left to right, plus the live level of each ear growing out from the middle. */
function StereoField() {
  const [blips, setBlips] = useState<Blip[]>([])
  const seq = useRef(0)
  useEffect(
    () =>
      onPlayed((c) => {
        if (c.id === 'key' || c.id === 'tick') return
        const def = SOUNDS[c.id]
        // A loop (the ring) blips every time round, without a label piling up on itself.
        const b: Blip = { key: seq.current++, x: PAN[c.side], to: null, label: c.id === 'ring' ? '' : def.label, big: (def.prio ?? 1) >= 3 }
        setBlips((bs) => [...bs.slice(-7), b])
      }),
    [],
  )
  const lv = useFrame(audioLevels)
  const smooth = useRef({ l: 0, r: 0 })
  smooth.current = { l: Math.max(lv.l, smooth.current.l * 0.9), r: Math.max(lv.r, smooth.current.r * 0.9) }
  const w = (x: number) => `${Math.min(100, (x / 0.7) * 100)}%`
  return (
    <div className="ab-field" aria-label="Stereo field">
      <span className="ab-field-end ab-field-l">Work</span>
      <span className="ab-field-end ab-field-r">Home</span>
      <div className="ab-field-track">
        {blips.map((b) => (
          <span key={b.key} className={cx('ab-blip', b.big && 'ab-blip-big', b.to !== null && 'ab-blip-move', (b.to ?? b.x) > 0.3 && 'ab-blip-flip')} style={{ ['--x' as string]: b.x, ['--to' as string]: b.to ?? b.x } as CSSProperties} onAnimationEnd={() => setBlips((bs) => bs.filter((x) => x.key !== b.key))}>
            {b.label && <em>{b.label}</em>}
          </span>
        ))}
      </div>
      <div className="ab-meters">
        <i className={cx('ab-meter-l', smooth.current.l > 0.8 && 'ab-hot')} style={{ width: `calc(${w(smooth.current.l)} / 2)` }} />
        <i className={cx('ab-meter-r', smooth.current.r > 0.8 && 'ab-hot')} style={{ width: `calc(${w(smooth.current.r)} / 2)` }} />
      </div>
    </div>
  )
}
