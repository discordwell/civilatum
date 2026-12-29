// Deadwatch's part page, ?game=streamer&only=deadwatch: one window of Deadwatch for a person to play and a script to
// drive, with its live report beside it.
//
// URL parameters:
//   seed=7            the match's seed
//   w=960&h=540       the window's size in pixels (440x300 to 1400x800 is the range it must play well in)
//   script=ordinary   a scripted player: a person's hands (careless, ordinary, good, practised, sharp, pro) or a way of
//                     not playing (bot.ts); the panel has a button for each
//   look=opus         which look draws it: codex or opus
//   day=8             as the matches of that day begin: the place, the round, the gun (days.ts)
//   place=office      where it is played: depot, office, baths
//   from=3            a match that begins with this round
//   round=3           starts the match at a later round, its wave about to come
//   streak=2          with matches already won in a row, so in harder rounds
//   ending=won        ends the match, won or lost, two seconds in
//   at=6.5            and holds that ending still at this second of it, for a photograph
//   cover=230,160     something this big over the picture's top right corner, as the desk's facecam is
//   gun=1             with the shotgun in hand
//   speed=1           the clock's speed, for scripts
//   hold=42.5         the scripted player's match as it stands at that engine second, still, for a photograph
//   sound=0           mute
//   panel=0           hide the report panel
//
// For scripts, window.__deadwatch has state(), reports(), frames() (main-thread ms per drawn frame) and targets(): each
// ghoul in the clear and in the picture, with the radians the view must turn to be on its head and on its body.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createHand, HAND_KINDS, isHand } from '../sim/systems/deadwatch/hand'
import { poseOf } from './bodies'
import { BOT_KINDS, createBot } from './bot'
import type { BotKind } from './bot'
import { MOUSE_SPEED } from './controls'
import { DeadwatchView, createSession } from './DeadwatchView'
import type { Scripted } from './DeadwatchView'
import { opensOn } from './days'
import { endMatch, eyeOf, step, wrap } from './engine'
import type { DeadwatchState, Point3 } from './engine'
import { hear } from './hud'
import type { GroundId } from './map'
import { LOOKS, lookFromUrl } from './looks'
import type { LookId } from './looks'
import { SPRAY_ASTRAY, killsAMinute, roundHitRate } from './report'
import type { DeadwatchReport } from './report'

interface Turn {
  yaw: number
  pitch: number
}

declare global {
  interface Window {
    __deadwatch?: {
      state: () => DeadwatchState | null
      reports: () => DeadwatchReport[]
      frames: () => number[]
      targets: () => { id: number; kind: string; dist: number; head: Turn; body: Turn }[]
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
const CHOICE: CSSProperties = {
  font: 'inherit',
  padding: '2px 8px',
  margin: '0 4px 4px 0',
  borderRadius: 6,
  border: '1px solid rgba(214,236,240,.16)',
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
}

/** The scripted player of this name, or null for the person at the mouse. */
function playerNamed(name: string | null, seed: number): Scripted | null {
  if (name === null) return null
  if (isHand(name)) return createHand(name, seed)
  return (BOT_KINDS as readonly string[]).includes(name) ? createBot(name as BotKind, seed) : null
}

const angleTo = (s: DeadwatchState, p: Point3): Turn => {
  const o = eyeOf(s.player)
  const dx = p.x - o.x
  const dz = p.z - o.z
  return { yaw: wrap(Math.atan2(dx, -dz) - s.player.yaw), pitch: Math.atan2(p.y - o.y, Math.hypot(dx, dz)) - s.player.pitch }
}

export default function DeadwatchPart() {
  const params = useMemo(() => new URLSearchParams(location.search), [])
  const seed = num(params, 'seed', 7)
  const w = Math.max(200, num(params, 'w', 960))
  const h = Math.max(150, num(params, 'h', 540))
  const speed = Math.max(0.1, num(params, 'speed', 1))
  const hold = params.has('hold') ? num(params, 'hold', 0) : null
  const [script, setScript] = useState(params.get('script'))
  const [look, setLook] = useState<LookId>(() => lookFromUrl(location.search))
  const [mouseSpeed, setMouseSpeed] = useState(MOUSE_SPEED.usual)
  const bot = useMemo(() => playerNamed(script, seed), [script, seed])
  // A choice in the panel deals the match again.
  const session = useMemo(() => {
    const day = opensOn(num(params, 'day', 1))
    const x = createSession(seed, num(params, 'streak', 0), {
      ground: (params.get('place') as GroundId | null) ?? day.ground,
      round: num(params, 'from', day.round),
      gun: params.has('gun') ? 'shotgun' : day.gun,
    })
    x.match.round = Math.max(x.match.round, num(params, 'round', 1))
    // Played to just before the moment here, and the last of it on screen, so its sparks and smoke are in the picture.
    if (hold !== null && bot) while (x.match.t < hold - 1.5) hear(x.hud, x.match, step(x.match, bot.input(x.match)))
    return x
  }, [seed, bot, hold, params])
  const showPanel = params.get('panel') !== '0'
  const ends = params.get('ending')
  const still = params.has('at')
  useEffect(() => {
    if (!ends) return
    const end = (): void => {
      if (!session.match.ending) endMatch(session.match, ends === 'won')
      if (still) session.match.ending!.sec = num(params, 'at', 0)
    }
    if (still) return end()
    const wait = setTimeout(end, 2000)
    return () => clearTimeout(wait)
  }, [session, ends, still, params])
  const [coverW, coverH] = (params.get('cover') ?? '').split(',').map(Number)
  const cover = coverW && coverH ? { x: w - coverW, y: 0, w: coverW, h: coverH } : null

  const [report, setReport] = useState<DeadwatchReport | null>(null)
  const reports = useRef<DeadwatchReport[]>([])
  const frames = useRef<number[]>([])
  const match = useRef<DeadwatchState | null>(null)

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
        if (!s) return []
        return s.ghouls
          .filter((g) => g.clear)
          .map((g) => {
            const p = poseOf(g, s.t)
            const body = { x: p.neck.x, y: (p.neck.y + p.hips.y) / 2, z: p.neck.z }
            return { id: g.id, kind: g.kind, dist: Math.hypot(g.x - s.player.x, g.z - s.player.z), head: angleTo(s, p.head), body: angleTo(s, body) }
          })
          .sort((a, b) => a.dist - b.dist)
      },
    }
  }, [])

  const side = showPanel && w + 340 < window.innerWidth
  return (
    <div style={PAGE}>
      <div style={{ display: 'flex', flexDirection: side ? 'row' : 'column', gap: 16, alignItems: 'flex-start' }}>
        <div style={WINDOW}>
          <div style={TITLE_BAR}>
            <span style={{ fontWeight: 800 }}>Deadwatch</span>
            <span style={{ color: '#6d8187' }}>
              seed {seed} · {w}×{h} · {look}
              {script ? ` · ${script}` : ''}
            </span>
          </div>
          <div style={{ width: w, height: h, position: 'relative' }}>
            <DeadwatchView
              seed={seed}
              session={session}
              bot={bot}
              speed={still ? 0 : speed}
              cover={cover}
              until={hold ?? undefined}
              look={look}
              sound={params.get('sound') === '0' ? false : undefined}
              autoFocus
              mouseSpeed={mouseSpeed}
              onMouseSpeed={setMouseSpeed}
              onMatch={(s) => (match.current = s)}
              onFrame={(ms) => {
                frames.current.push(ms)
                if (frames.current.length > 8000) frames.current.splice(0, 4000)
              }}
              onReport={(r) => {
                reports.current.push(r)
                setReport(r)
              }}
            />
            {cover && <div style={{ position: 'absolute', right: 0, top: 0, width: cover.w, height: cover.h, background: '#2b3a40' }} />}
          </div>
        </div>
        {showPanel && (
          <div style={{ ...PANEL, width: side ? 300 : w }}>
            <div style={{ marginBottom: 8 }}>
              {['you', ...HAND_KINDS, ...BOT_KINDS].map((name) => (
                <button
                  key={name}
                  style={{ ...CHOICE, fontWeight: (script ?? 'you') === name ? 800 : 500, color: (script ?? 'you') === name ? '#4fe0a4' : undefined }}
                  onClick={() => setScript(name === 'you' ? null : name)}
                >
                  {name}
                </button>
              ))}
            </div>
            <div style={{ marginBottom: 8 }}>
              {(Object.keys(LOOKS) as LookId[]).map((name) => (
                <button key={name} style={{ ...CHOICE, color: look === name ? '#4fe0a4' : undefined }} onClick={() => setLook(name)}>
                  look: {name}
                </button>
              ))}
            </div>
            <ReportPanel report={report} match={match.current} />
          </div>
        )}
      </div>
    </div>
  )
}

function ReportPanel({ report, match }: { report: DeadwatchReport | null; match: DeadwatchState | null }) {
  const row = (label: string, value: string) => (
    <div style={ROW}>
      <span style={{ color: '#a2b4b9' }}>{label}</span>
      <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>{value}</span>
    </div>
  )
  const st = report?.status
  // The round so far, as its scoreboard will say it: a person's kills a minute (report.ts FULL_MARKS_KPM).
  const hitRate = match ? roundHitRate(match) : null
  return (
    <>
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
          {match && row('Round', `${match.round} (${match.phase})`)}
          {match && row('Kills a minute (round)', killsAMinute(match).toFixed(1))}
          {match && row('Hits (round)', hitRate === null ? '–' : `${Math.round(100 * hitRate)}%`)}
          {row('Skill (last 8 s)', report.perf.toFixed(2))}
          {row('Kills / shots / hits (8 s)', `${report.window.kills} / ${report.window.shots} / ${report.window.hits}`)}
          {match && row('Shots gone astray', `${match.player.astray} (${SPRAY_ASTRAY} is spraying)`)}
          {row('View turned (8 s)', `${report.window.aimTravel.toFixed(2)} widths`)}
          {row('The dead in the clear (8 s)', `${report.window.enemyUpSec.toFixed(1)} s`)}
          {row('Idle for', `${report.idleSec.toFixed(1)} s`)}
          {row('Health', `${report.hp}`)}
          {row('Score', report.score.toLocaleString('en-US'))}
          {row('Total kills / downs', `${report.totals.kills} / ${report.totals.deaths}`)}
          {row('Damage taken', `${report.totals.damageTaken}`)}
        </>
      )}
    </>
  )
}
