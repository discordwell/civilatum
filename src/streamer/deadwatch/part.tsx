// Deadwatch's part page, ?game=streamer&only=deadwatch: one window of Deadwatch for a person to play and a script to
// drive, with its live report beside it.
//
// URL parameters:
//   seed=7            the match's seed
//   w=960&h=540       the window's size in pixels (440x300 to 1400x800 is the range it must play well in)
//   match=90          seconds a round lasts; 0 plays forever
//   script=skilled    a scripted player: skilled, casual, novice (aimbots that read every enemy's place from the state
//                     and trace the shot), frozen, spray or idle
//   speed=1           the clock's speed, for scripts
//   sound=0           mute
//   lock=1            offer pointer lock on click (optional; the crosshair follows the cursor without it)
//   panel=0           hide the report panel
//
// For scripts, window.__deadwatch has state(), reports(), frames() (main-thread ms per frame) and targets(): for each
// enemy a click would hit now, the page point (client pixels) to move the real mouse to, on its head if it can be.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { DeadwatchView } from './DeadwatchView'
import { BOT_KINDS, createBot } from './bot'
import type { BotKind } from './bot'
import { cameraOf, enemyShape, exposed, traceShot } from './engine'
import type { DeadwatchState } from './engine'
import { toScreen, viewportFor } from './render'
import { killsAMinute, roundHitRate } from './report'
import type { DeadwatchReport } from './report'

declare global {
  interface Window {
    __deadwatch?: {
      state: () => DeadwatchState | null
      reports: () => DeadwatchReport[]
      frames: () => number[]
      targets: () => { id: number; kind: string; part: 'head' | 'body'; x: number; y: number }[]
    }
  }
}

function num(params: URLSearchParams, key: string, fallback: number): number {
  const v = Number(params.get(key))
  return params.has(key) && Number.isFinite(v) ? v : fallback
}

const STATUS_COLORS = { active: '#4fe0a4', idle: '#8a93a8', autopilot: '#f2c14e' }

// The page borrows the desk's window look (look.md section 10), so the part reads as it will on the desk.
const PAGE: CSSProperties = {
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 16,
  boxSizing: 'border-box',
  font: '500 13px "Archivo Variable", system-ui, sans-serif',
  color: '#e9eff0',
}
const WINDOW: CSSProperties = {
  borderRadius: 12,
  overflow: 'hidden',
  boxShadow: '0 0 0 1px rgba(0,0,0,.55), 0 14px 30px -10px rgba(0,0,0,.5), 0 36px 70px -28px rgba(0,0,0,.6)',
  background: '#111a1e',
}
const TITLE_BAR: CSSProperties = {
  height: 32,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '0 12px',
  background: 'rgba(24,36,41,.92)',
  borderBottom: '1px solid rgba(214,236,240,.08)',
}
const PANEL: CSSProperties = {
  boxSizing: 'border-box',
  padding: 14,
  borderRadius: 12,
  background: 'rgba(13,22,26,.86)',
  boxShadow: '0 0 0 1px rgba(0,0,0,.55)',
}
const ROW: CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  padding: '3px 0',
  borderBottom: '1px solid rgba(214,236,240,.06)',
}
const STATUS_PILL: CSSProperties = {
  display: 'inline-block',
  padding: '3px 10px',
  borderRadius: 999,
  color: '#0b0816',
  fontWeight: 800,
  marginBottom: 8,
}

export default function DeadwatchPart() {
  const params = useMemo(() => new URLSearchParams(location.search), [])
  const seed = num(params, 'seed', 7)
  const w = Math.max(200, num(params, 'w', 960))
  const h = Math.max(150, num(params, 'h', 540))
  const matchSec = num(params, 'match', 90)
  const speed = Math.max(0.1, num(params, 'speed', 1))
  const scriptName = params.get('script')
  const script = BOT_KINDS.includes(scriptName as BotKind) ? (scriptName as BotKind) : null
  const bot = useMemo(() => (script ? createBot(script, seed) : null), [script, seed])
  const showPanel = params.get('panel') !== '0'

  const [report, setReport] = useState<DeadwatchReport | null>(null)
  const reports = useRef<DeadwatchReport[]>([])
  const frames = useRef<number[]>([])
  const match = useRef<DeadwatchState | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    document.title = 'Deadwatch'
    document.body.style.margin = '0'
    document.body.style.background = '#0b0816'
    window.__deadwatch = {
      state: () => match.current,
      reports: () => reports.current.slice(),
      frames: () => frames.current.slice(),
      targets: () => {
        const s = match.current
        const canvas = box.current?.querySelector('canvas')
        if (!s || !canvas) return []
        const rect = canvas.getBoundingClientRect()
        const vp = viewportFor(rect.width, rect.height, 1)
        const cam = cameraOf(s)
        const page = (p: { x: number; y: number }) => {
          const q = toScreen(vp, p.x, p.y)
          return { x: rect.left + q.x, y: rect.top + q.y }
        }
        // Only what a click would hit now: the head's middle if it is in the clear, else the body's.
        const out: { id: number; kind: string; part: 'head' | 'body'; x: number; y: number }[] = []
        for (const e of s.enemies.filter(exposed)) {
          const sh = enemyShape(cam, e, s.t)
          for (const [part, b] of [['head', sh.head], ['body', sh.body]] as const) {
            const mid = { x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2 }
            const hit = traceShot(s, mid)
            if (hit.kind !== 'enemy' || hit.id !== e.id) continue
            out.push({ id: e.id, kind: e.kind, part, ...page(mid) })
            break
          }
        }
        return out
      },
    }
  }, [])

  const side = showPanel && w + 320 < window.innerWidth
  return (
    <div style={PAGE}>
      <div style={{ display: 'flex', flexDirection: side ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
        <div style={WINDOW}>
          <div style={TITLE_BAR}>
            <span style={{ fontWeight: 800 }}>Deadwatch</span>
            <span style={{ color: '#6d8187' }}>
              seed {seed} · {w}×{h}
              {script ? ` · script: ${script}` : ''}
            </span>
          </div>
          <div ref={box} style={{ width: w, height: h }}>
            <DeadwatchView
              seed={seed}
              matchSec={matchSec}
              bot={bot}
              speed={speed}
              sound={params.get('sound') !== '0'}
              pointerLock={params.get('lock') === '1'}
              autoFocus
              onMatch={(s) => (match.current = s)}
              onFrame={(ms) => {
                frames.current.push(ms)
                if (frames.current.length > 2000) frames.current.splice(0, 1000)
              }}
              onReport={(r) => {
                reports.current.push(r)
                setReport(r)
              }}
            />
          </div>
        </div>
        {showPanel && <ReportPanel report={report} match={match.current} width={side ? 290 : w} />}
      </div>
    </div>
  )
}

interface PanelProps {
  report: DeadwatchReport | null
  match: DeadwatchState | null
  width: number
}

function ReportPanel({ report, match, width }: PanelProps) {
  const row = (label: string, value: string) => (
    <div style={ROW}>
      <span style={{ color: '#a2b4b9' }}>{label}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{value}</span>
    </div>
  )
  const st = report?.status
  // The round so far, as its results card will say it: a person's kills a minute (report.ts FULL_MARKS_KPM).
  const hitRate = match ? roundHitRate(match) : null
  return (
    <div style={{ ...PANEL, width }}>
      <div style={{ fontWeight: 800, marginBottom: 8 }}>What the audience sees</div>
      {st ? (
        <div style={{ ...STATUS_PILL, background: STATUS_COLORS[st.kind] }}>
          {st.kind}
          {st.kind !== 'active' ? ` · ${st.why}` : ''}
        </div>
      ) : (
        <div style={{ color: '#6d8187', marginBottom: 8 }}>First report in a second.</div>
      )}
      {report && (
        <>
          {match && row('Kills a minute (round)', killsAMinute(match).toFixed(1))}
          {match && row('Hits (round)', hitRate === null ? '–' : `${Math.round(100 * hitRate)}%`)}
          {row('Skill (last 8 s)', report.perf.toFixed(2))}
          {row('Kills / shots / hits (8 s)', `${report.window.kills} / ${report.window.shots} / ${report.window.hits}`)}
          {row('Aim travel (8 s)', `${report.window.aimTravel.toFixed(2)} widths`)}
          {row('Gang out of cover (8 s)', `${report.window.enemyUpSec.toFixed(1)} s`)}
          {row('Idle for', `${report.idleSec.toFixed(1)} s`)}
          {row('Health', `${report.hp}`)}
          {row('Score', report.score.toLocaleString('en-US'))}
          {row('Total kills / downs', `${report.totals.kills} / ${report.totals.deaths}`)}
          {row('Damage taken', `${report.totals.damageTaken}`)}
        </>
      )}
      <div style={{ marginTop: 12, color: '#6d8187', lineHeight: 1.5 }}>
        Mouse aims, click fires. Hold Space, S or Shift to duck behind the wall. R reloads. Shoot a padlock before its
        keyhole goes red, or duck.
      </div>
    </div>
  )
}
