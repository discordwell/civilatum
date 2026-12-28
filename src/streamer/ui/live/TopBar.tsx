// The top bar. Left to right: LIVE, chat's interest (the biggest), viewers, money, the line that says what to do about it,
// and at the right, small, the four layouts, the senses, the sound and the clock.
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useChannel } from '../../identity/record'
import { stalledForMoney } from '../../sim/systems/agents/stall'
import { clockLabel } from '../../sim/systems/clock'
import { layoutOf } from '../../sim/systems/desk'
import type { LayoutSlot } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { MINUS, fmtCompact, fmtInt, fmtMoney, fmtRate, fmtTimer, fmtUptime } from '../format'
import { Icon } from '../icons'
import { useGrid } from '../desk/grid'
import type { Grid } from '../desk/grid'
import { faceBox, faceCut, slots } from '../desk/stream'
import { GearPanel } from '../senses/GearPanel'
import { isFailed, useSenses } from '../senses/bridge'
import type { SenseKind } from '../senses/bridge'
import { act } from '../store'
import { signedOff } from '../windows/roblox/Launch'
import { SoundButton } from './SoundButton'
import { ExcitementLine, NEAR_ZERO, WhyLine, useExcitement, useWhy } from './WhyLine'

/**
 * "Burned in" shows when the money would run out within this long at the current burn. It read "Broke in" until (user,
 * 2026-12-21) "You're role-playing as a millionaire, highly successful streamer": spent, not ruined.
 */
const BROKE_WARN_SEC = 60

/**
 * Seconds until the money runs out at the current net rate, or null when it is not running out. Not while jobs are on
 * hold for money: they spend nothing till the balance is back (verify-screens-w3i-r3: "Broke in 0:05" under a balance
 * that held and grew, the rate still falling from the last seconds billed).
 */
export function brokeIn(s: GameState): number | null {
  if (stalledForMoney(s)) return null
  const m = s.money
  const net = m.rate.in - m.rate.out
  return net < -1e-6 ? m.balance / -net : null
}

export function Interest({ s }: { s: GameState }) {
  const at = Math.max(0, Math.min(100, s.audience.interest))
  return (
    <span className={`sm-interest${s.clock.phase === 'live' && s.audience.interest < NEAR_ZERO ? ' cold' : ''}`} data-cell="interest" style={{ '--at': at.toFixed(1) } as CSSProperties}>
      <b>{Math.floor(at)}</b>
      <span>
        <small>Interest</small>
        <i className="sm-meter">
          <i />
        </i>
      </span>
    </span>
  )
}

/**
 * Viewers, and while a long silence costs fans, how many have left in it so far (user, 2026-12-15: "You'll start
 * losing followers"): it goes the moment the player talks.
 */
export function Viewers({ s }: { s: GameState }) {
  const a = s.audience
  const lost = s.clock.phase === 'live' ? Math.round(a.silenceLoss) : 0
  return (
    <span className="sm-num-cell" data-cell="viewers" title="Viewers">
      <Icon name="eye" />
      {fmtInt(a.viewers)}
      {lost > 0 && (
        <small className="bad" data-cell="fans-leaving" title="Fans leave while you say nothing. Talk.">
          {MINUS}
          {fmtInt(lost)} fans
        </small>
      )}
    </span>
  )
}

export function Money({ s }: { s: GameState }) {
  const m = s.money
  const broke = brokeIn(s)
  return (
    <span className="sm-num-cell" data-cell="money">
      {fmtMoney(m.balance)}
      {broke !== null && broke < BROKE_WARN_SEC ? <small className="bad">Burned in {fmtTimer(broke)}</small> : <small>{fmtRate(m.rate.in - m.rate.out, true)}</small>}
      {m.credit > 0 && (
        <small className="credit" title="Gifted tokens, spent before money">
          <Icon name="bolt" size={12} />
          {fmtCompact(m.credit)}
        </small>
      )}
    </span>
  )
}

/** The four layouts, drawn: one thing, code and Gacha, a big one and a narrow one, your face. */
const LAYOUTS: { name: string; draw: ReactNode }[] = [
  { name: 'One thing fills the stream', draw: <rect x="3" y="3" width="16" height="10" rx="1" fill="currentColor" /> },
  {
    name: 'Half code, half Gacha',
    draw: (
      <>
        <rect x="3" y="3" width="7.5" height="10" rx="1" fill="currentColor" />
        <rect x="11.5" y="3" width="7.5" height="10" rx="1" fill="currentColor" opacity=".55" />
      </>
    ),
  },
  {
    name: 'A game big, code beside it',
    draw: (
      <>
        <rect x="3" y="3" width="10.5" height="10" rx="1" fill="currentColor" />
        <rect x="14.5" y="3" width="4.5" height="10" rx="1" fill="currentColor" opacity=".55" />
      </>
    ),
  },
  {
    name: 'Your face fills the stream',
    draw: (
      <>
        <circle cx="11" cy="6.5" r="2.6" fill="currentColor" />
        <path d="M5.5 13.5a5.5 4.5 0 0 1 11 0Z" fill="currentColor" />
      </>
    ),
  },
]

function Layouts({ s }: { s: GameState }) {
  const on = layoutOf(s.desk)
  return (
    <nav className="sm-layouts" aria-label="Layouts" data-cell="layouts">
      <kbd className="sm-cap shift">⇧</kbd>
      {LAYOUTS.map(({ name, draw }, i) => (
        <button key={i} className={on === i ? 'on' : ''} title={name} aria-label={name} onClick={() => act({ type: 'desk/layout', slot: i as LayoutSlot })}>
          <svg viewBox="0 0 22 16" aria-hidden="true">
            <rect x=".7" y=".7" width="20.6" height="14.6" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            {draw}
          </svg>
          <span>{i + 1}</span>
        </button>
      ))}
    </nav>
  )
}

/** The panel's width (gear.css), and the air beside it. */
const GEAR = { w: 340, gap: 10 }

/** Where the gear check stands, from the bar's left: over the stream beside your face, which it is about. */
function gearAt(s: GameState, g: Grid): number {
  const slot = slots(s, g).find((x) => x.pane === 'facecam')
  const face = faceCut(s) ? faceBox(s, g) : slot ? { x: slot.x + slot.w / 2 - g.sh * 0.42, w: g.sh * 0.84 } : { x: g.sw, w: 0 }
  const left = face.x - GEAR.gap - GEAR.w
  const right = face.x + face.w + GEAR.gap
  return Math.round(left >= 0 ? left : right + GEAR.w <= g.sw ? right : 0)
}

/**
 * The microphone and the camera: each icon opens the gear check under it, so a sense can be turned on, off or calibrated mid-stream (SPEC 11).
 */
export function Senses({ s }: { s: GameState }) {
  const g = useGrid()
  const c = s.senses.config
  const st = useSenses()
  const [open, setOpen] = useState<SenseKind | null>(null)
  const box = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent): void => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(null)
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(null)
    }
    window.addEventListener('pointerdown', away)
    window.addEventListener('keydown', esc, true)
    return () => {
      window.removeEventListener('pointerdown', away)
      window.removeEventListener('keydown', esc, true)
    }
  }, [open])
  const flip = (k: SenseKind) => () => setOpen(open === k ? null : k)
  const problem = (k: SenseKind) => (isFailed(st[k]) ? ' problem' : '')
  return (
    <span className="sm-senses" data-cell="senses" ref={box}>
      <button
        className={`sm-sense-btn${c.mic === 'off' ? '' : ' on'}${open === 'voice' ? ' open' : ''}${problem('voice')}`}
        title={c.mic === 'off' ? 'Microphone off: type in chat to talk. Click to change it.' : 'Microphone'}
        aria-label="Microphone"
        aria-expanded={open === 'voice'}
        onClick={flip('voice')}
      >
        <Icon name="mic" />
      </button>
      <button
        className={`sm-sense-btn${c.camera ? ' on' : ''}${open === 'camera' ? ' open' : ''}${problem('camera')}`}
        title={c.camera ? 'Camera on' : 'Camera off: = grins, - rages. Click to change it.'}
        aria-label="Camera"
        aria-expanded={open === 'camera'}
        onClick={flip('camera')}
      >
        <Icon name="face" />
      </button>
      <SoundButton />
      {open && (
        <div className="sm-gear-pop" style={{ left: gearAt(s, g) }} role="dialog" aria-label="Gear check">
          <div className="sm-gear-pop-head">
            <h2>Gear check</h2>
            <kbd className="sm-key">Esc</kbd>
          </div>
          <GearPanel focus={open} />
        </div>
      )}
    </span>
  )
}

/** LIVE; the uptime and the channel are its title. */
export function Live({ s }: { s: GameState }) {
  const { name } = useChannel()
  const off = signedOff(s)
  return (
    <span className={`sm-live-pill${off ? ' off' : ''}`} data-cell="live" title={`${name}, ${fmtUptime(s.clock.sec)}`}>
      {off ? 'OFFLINE' : 'LIVE'}
    </span>
  )
}

export function Clock({ s }: { s: GameState }) {
  return (
    <span className="sm-clock" data-cell="clock" title="The stream ends at 12 AM">
      <small>Day {s.clock.day}</small>
      {clockLabel(s.clock.sec)}
    </span>
  )
}

export function TopBar({ s }: { s: GameState }) {
  const why = useWhy(s)
  const excited = useExcitement(s)
  return (
    <header className="sm-bar">
      <Live s={s} />
      <Interest s={s} />
      <Viewers s={s} />
      <Money s={s} />
      {/* A light says what to do: nothing else does while it is on. */}
      <span className="sm-bar-say">{s.lights.on ? null : why ? <WhyLine said={why} /> : excited !== null && <ExcitementLine level={excited} />}</span>
      <span className="sm-bar-gear">
        <Layouts s={s} />
        <hr />
        <Senses s={s} />
      </span>
      <Clock s={s} />
    </header>
  )
}
