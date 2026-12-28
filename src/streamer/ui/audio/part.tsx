// The sound bench: `?game=streamer&only=ui-audio`. Every cue on a button, Gacha Gamblor's sounds through the shared
// games bus, the stream-room bed and the warning auditioned at any interest and time of day, a level meter on the
// master's output, and the offline level check (also `window.streamerAudioCheck()` for scripts).
import { useEffect, useRef, useState } from 'react'
import { fixtureState } from '../../sim/fixtures'
import type { GameState } from '../../sim/types'
import { Root } from '../Root'
import { MUTE_KEY_CAP, SoundButton } from '../live/SoundButton'
import { installKeys } from '../keys'
import { runAudioCheck } from './check'
import type { AudioReport } from './check'
import { GAME_SAMPLES } from './check'
import type { Cue } from './cues'
import { audioLevels, audioStatus, gameOut, hushMusic, installAudio, onPlayed, playCue, setAudition, useMuted } from './engine'
import type { AudioStatus } from './engine'
import { CUES } from './sounds'
import type { CueId } from './sounds'
import './part.css'

const GROUPS: { title: string; ids: CueId[] }[] = [
  { title: 'The desk', ids: ['snap', 'cut', 'toast', 'toastBad'] },
  { title: 'The stream', ids: ['goLive', 'streamEnd', 'chatLeft', 'publishAsk'] },
  { title: 'Alerts', ids: ['moneyIn', 'donation', 'sub', 'raid', 'title', 'stamp', 'shipIt', 'guestIn', 'guestOut'] },
  { title: 'Chat is leaving', ids: ['heartbeat', 'countdown', 'saved'] },
]

interface Bed {
  on: boolean
  phase: 'offline' | 'live'
  interest: number
  sec: number
  day1: boolean
  dead: boolean
}

/** The game the bed and the warning are auditioned with. */
function auditionOf(b: Bed, base: GameState): GameState {
  const s = base
  s.clock.phase = b.phase
  s.clock.paused = false
  s.clock.day = b.day1 ? 1 : 4
  s.clock.sec = b.sec
  s.audience.interest = b.dead ? 0 : b.interest
  s.audience.deadSec = b.dead ? ((performance.now() / 1000) % 15) + 0.01 : 0
  return s
}

const dbOf = (x: number): number => (x <= 1e-6 ? -120 : 20 * Math.log10(x))
/** The meter's scale: -48 dB at the left, 0 at the right. */
const meterPct = (x: number): number => Math.max(0, Math.min(100, ((dbOf(x) + 48) / 48) * 100))

function Meter() {
  const bars = useRef<HTMLDivElement>(null)
  const [peak, setPeak] = useState({ l: 0, r: 0 })
  useEffect(() => {
    let raf = 0
    // The peak marks hold the loudest of each 1.5 s, then start again.
    let hold = { l: 0, r: 0, at: 0 }
    const loop = (now: number): void => {
      const lv = audioLevels()
      const el = bars.current
      if (el) {
        el.style.setProperty('--l', `${meterPct(lv.l)}%`)
        el.style.setProperty('--r', `${meterPct(lv.r)}%`)
      }
      const stale = now - hold.at > 1500
      if (stale || lv.l > hold.l || lv.r > hold.r) {
        hold = stale ? { ...lv, at: now } : { l: Math.max(hold.l, lv.l), r: Math.max(hold.r, lv.r), at: hold.at }
        setPeak({ l: hold.l, r: hold.r })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  const top = Math.max(peak.l, peak.r)
  return (
    <div className="sa-meter" ref={bars} data-meter>
      {(['l', 'r'] as const).map((ch) => (
        <div key={ch} className="sa-meter-row">
          <span className="ch">{ch.toUpperCase()}</span>
          <span className={`bar ${ch}`}>
            <i />
            <b style={{ left: `${meterPct(peak[ch])}%` }} />
          </span>
        </div>
      ))}
      <div className="sa-meter-scale">
        {[-48, -36, -24, -12, -6, 0].map((d) => (
          <span key={d} style={{ left: `${((d + 48) / 48) * 100}%` }}>
            {d}
          </span>
        ))}
      </div>
      <p className="sa-meter-read">
        Peak <b className={top >= 0.98 ? 'hot' : ''}>{top > 0 ? `${dbOf(top).toFixed(1)} dB` : '–'}</b>
      </p>
    </div>
  )
}

export default function AudioPart() {
  const muted = useMuted()
  const [status, setStatus] = useState<AudioStatus>(audioStatus)
  const [bed, setBed] = useState<Bed>({ on: true, phase: 'live', interest: 60, sec: 60, day1: false, dead: false })
  const [log, setLog] = useState<string[]>([])
  const [report, setReport] = useState<AudioReport | null>(null)
  const [checking, setChecking] = useState(false)
  const base = useRef(fixtureState('midRun'))
  const bedRef = useRef(bed)
  bedRef.current = bed
  useEffect(() => {
    hushMusic(!bed.on)
    return () => hushMusic(false)
  }, [bed.on])

  useEffect(() => installKeys(), [])
  useEffect(() => {
    installAudio()
    setAudition(() => auditionOf(bedRef.current, base.current))
    Object.assign(window, { streamerAudioCheck: runAudioCheck })
    const t = window.setInterval(() => setStatus(audioStatus()), 250)
    const off = onPlayed((c: Cue) => {
      const amount = c.id === 'countdown' ? ` (${c.n})` : c.id === 'heartbeat' ? ` (${c.v?.toFixed(2)})` : ''
      const what = `${CUES[c.id].label}${amount}`
      setLog((xs) => [what, ...xs].slice(0, 8))
    })
    return () => {
      window.clearInterval(t)
      off()
      setAudition(null)
    }
  }, [])

  const fire = (id: CueId) => () => playCue({ id, n: id === 'countdown' ? Math.floor(Math.random() * 15) : 3, v: 0.8 })
  const check = async (): Promise<void> => {
    setChecking(true)
    setReport(await runAudioCheck())
    setChecking(false)
  }
  const set = (patch: Partial<Bed>): void => setBed((b) => ({ ...b, ...patch }))
  const started = status.state === 'running'

  return (
    <Root>
      <div className="sm-screen sa-bench">
        <header className="sa-head">
          <h1>Sound</h1>
          <span className={`sa-state ${started ? 'on' : ''}`} data-state={status.state}>
            {status.state === 'off' ? 'Click anywhere to start the audio' : muted ? 'Muted' : status.state}
          </span>
          <span className="sa-gap" />
          <span className="sa-mute">
            <SoundButton />
            <kbd className="sm-key">{MUTE_KEY_CAP}</kbd>
          </span>
        </header>

        <section className="sa-cues">
          {GROUPS.map((g) => (
            <div key={g.title} className="sa-group">
              <h2>{g.title}</h2>
              <div className="sa-buttons">
                {g.ids.map((id) => (
                  <button key={id} className="sa-btn" title={CUES[id].when} onClick={fire(id)} data-cue={id}>
                    {CUES[id].label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="sa-group">
            <h2>Gacha Gamblor, through the games bus</h2>
            <div className="sa-buttons">
              {GAME_SAMPLES.map((smp) => (
                <button
                  key={smp.name}
                  className="sa-btn game"
                  onClick={() => {
                    const o = gameOut()
                    if (o) smp.play(o, o.ctx.currentTime + 0.01)
                  }}
                >
                  {smp.name.replace('Gacha: ', '')}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="sa-side">
          <Meter />
          <div className="sa-bed">
            <h2>The bed and the warning</h2>
            <label className="sa-row">
              <input type="checkbox" checked={bed.on} onChange={(e) => set({ on: e.target.checked })} />
              Play the bed
            </label>
            <div className="sa-row seg">
              {(['offline', 'live'] as const).map((p) => (
                <button key={p} className={`sa-btn${bed.phase === p ? ' on' : ''}`} onClick={() => set({ phase: p })}>
                  {p === 'offline' ? 'Offline' : 'Live'}
                </button>
              ))}
            </div>
            <label className="sa-row range">
              <span>Interest</span>
              <input
                type="range"
                min={0}
                max={100}
                value={bed.interest}
                onChange={(e) => set({ interest: Number(e.target.value) })}
              />
              <b>{bed.interest}</b>
            </label>
            <label className="sa-row range">
              <span>Time</span>
              <input
                type="range"
                min={0}
                max={359}
                value={bed.sec}
                onChange={(e) => set({ sec: Number(e.target.value) })}
              />
              <b>{bed.sec >= 180 ? 'evening' : 'day'}</b>
            </label>
            <label className="sa-row">
              <input type="checkbox" checked={bed.day1} onChange={(e) => set({ day1: e.target.checked })} />
              Day 1 (chat cannot leave: no warning)
            </label>
            <label className="sa-row">
              <input type="checkbox" checked={bed.dead} onChange={(e) => set({ dead: e.target.checked })} />
              Interest at 0: the 15 s countdown
            </label>
            <p className="sa-read">
              Energy {status.energy.toFixed(2)} · layers {status.music?.layers ?? '–'} · {status.music?.prog ?? 'off'} ·
              warning {status.warning.toFixed(2)}
            </p>
          </div>
          <div className="sa-log">
            <h2>Played</h2>
            <ol>
              {log.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ol>
          </div>
        </section>

        <section className="sa-check">
          <div className="sa-check-head">
            <h2>Levels, rendered offline</h2>
            <button className="sa-btn" onClick={() => void check()} disabled={checking} data-check>
              {checking ? 'Checking' : 'Check levels'}
            </button>
            {report && (
              <span className={`sa-verdict ${report.ok ? 'ok' : 'bad'}`} data-verdict={report.ok ? 'ok' : 'bad'}>
                {report.ok ? 'All clear' : `${report.rows.filter((r) => r.problems.length).length} problems`} in{' '}
                {report.ms} ms
              </span>
            )}
          </div>
          {report && (
            <div className="sa-table" data-report>
              <div className="sa-tr head">
                <span className="n">What</span>
                <span>Peak</span>
                <span className="v">dB</span>
                <span className="v">RMS</span>
                <span className="v">Length</span>
              </div>
              {report.rows.map((r) => (
                <div key={r.name} className={`sa-tr ${r.problems.length ? 'bad' : ''}`} title={r.problems.join('; ')}>
                  <span className="n">{r.name}</span>
                  <span className="pk">
                    <i style={{ width: `${meterPct(r.peak)}%` }} />
                  </span>
                  <span className="v">{r.peakDb.toFixed(1)}</span>
                  <span className="v">{r.rmsDb.toFixed(1)}</span>
                  <span className="v">{r.length.toFixed(2)} s</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Root>
  )
}
