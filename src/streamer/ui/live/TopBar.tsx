// The top bar. Left to right: LIVE, chat's interest (the biggest), viewers, money, the line that says what to do about it,
// and at the right, small, the four layouts, the senses, the sound and the clock.
import type { CSSProperties, ReactNode } from 'react'
import { useChannel } from '../../identity/record'
import { afterwards } from '../../sim/afterwards'
import { stalledForMoney } from '../../sim/systems/agents/stall'
import { CLOCK, clockLabel, overtime, waitsForLine } from '../../sim/systems/clock'
import { layoutOf } from '../../sim/systems/desk'
import type { LayoutSlot } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { clamp } from '../../sim/util'
import { MINUS, fmtCompact, fmtInt, fmtMoney, fmtRate, fmtTimer, fmtUptime } from '../format'
import { Icon } from '../icons'
import { Tape } from '../desk/Tape'
import { altCap } from '../KeyCap'
import { isFailed, useSenses } from '../senses/bridge'
import type { SenseKind } from '../senses/bridge'
import { openGear } from '../senses/gearOpen'
import { act } from '../store'
import { signedOff } from '../windows/roblox/Launch'
import { useLift } from './lift'
import { leaving } from './loud'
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
  const lift = useLift(s)
  return (
    <span className={`sm-interest${s.clock.phase === 'live' && s.audience.interest < NEAR_ZERO ? ' cold' : ''}`} data-cell="interest" style={{ '--at': at.toFixed(1) } as CSSProperties}>
      <b>{Math.floor(at)}</b>
      <span>
        <span className="sm-interest-top">
          <small>Interest</small>
          {lift && <em key={lift.key}>{lift.text}</em>}
        </span>
        <Tape s={s} on="interest" />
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
      <Tape s={s} on="viewers" />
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
      <Tape s={s} on="money" />
      {broke !== null && broke < BROKE_WARN_SEC ? <small className="bad">Burned in {fmtTimer(broke)}</small> : <small>{fmtRate(m.rate.in - m.rate.out, true)}</small>}
      {m.credit > 0 && (
        // It was a lightning and "14k": nobody found out what that was (a stranger, 2026-12-29).
        <small className="credit" title="Gifted tokens, spent before money">
          +{fmtCompact(m.credit)} for Claude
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

/** Once his game is out what stands beside a game is the shop's page of it. */
const AFTER_LAYOUTS: Readonly<Record<number, string>> = { 1: 'Half a game, half Steam', 2: 'A game big, Steam beside it' }

function Layouts({ s }: { s: GameState }) {
  const named = (i: number, name: string): string => (afterwards(s) && AFTER_LAYOUTS[i]) || name
  const on = layoutOf(s.desk)
  return (
    <nav className="sm-layouts" aria-label="Layouts" data-cell="layouts">
      <kbd className="sm-cap shift">⇧</kbd>
      {LAYOUTS.map(({ name, draw }, i) => (
        <button key={i} className={on === i ? 'on' : ''} title={named(i, name)} aria-label={named(i, name)} onClick={() => act({ type: 'desk/layout', slot: i as LayoutSlot })}>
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

/** The microphone and the camera, which open the gear check on theirs, and the sound. */
export function Senses({ s }: { s: GameState }) {
  const c = s.senses.config
  const st = useSenses()
  const open = (k: SenseKind) => () => openGear(s, k).forEach(act)
  const problem = (k: SenseKind) => (isFailed(st[k]) ? ' problem' : '')
  return (
    <span className="sm-senses" data-cell="senses">
      <span className="sm-gear-keyed">
        <button
          className={`sm-sense-btn${c.mic === 'off' ? '' : ' on'}${problem('voice')}`}
          title={`${c.mic === 'off' ? 'Microphone off: type in chat to talk' : 'Microphone on'} (${altCap('G')})`}
          aria-label="Microphone"
          onClick={open('voice')}
        >
          <Icon name="mic" />
        </button>
        <button
          className={`sm-sense-btn${c.camera ? ' on' : ''}${problem('camera')}`}
          title={`${c.camera ? 'Camera on' : 'Camera off: = grins, - rages'} (${altCap('G')})`}
          aria-label="Camera"
          onClick={open('camera')}
        >
          <Icon name="face" />
        </button>
        <b aria-hidden="true">G</b>
      </span>
      <SoundButton />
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

/** From 11 PM on, half a minute, the clock says that the stream ends. */
const LAST_SEC = 30

/** The time, and before midnight how much of it is left; midnight itself waits for the line he is typing. */
export function Clock({ s }: { s: GameState }) {
  const ride = overtime(s)
  const left = ride ?? CLOCK.liveSec - s.clock.sec
  const all = ride === null ? LAST_SEC : CLOCK.rideSec
  const last = left <= all && !s.build.launch
  return (
    <span
      className={`sm-clock${last ? ' last' : ''}${last && left <= LAST_SEC / 3 ? ' near' : ''}`}
      style={last ? ({ '--left': clamp(left / all, 0, 1).toFixed(3) } as CSSProperties) : undefined}
      data-cell="clock"
      title="The stream ends at 12 AM"
    >
      <small>{waitsForLine(s) ? 'Say it. ↵' : ride !== null ? 'Finish it.' : last ? 'Ends at 12 AM' : `Day ${s.clock.day}`}</small>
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
      {/* A light says what to do, and so does chat leaving: nothing else does then, nor while he types over his face. */}
      <span className="sm-bar-say">{s.lights.on || leaving(s) !== null || s.senses.line.open !== null ? null : why ? <WhyLine said={why} /> : excited !== null && <ExcitementLine level={excited} />}</span>
      <span className="sm-bar-gear">
        <Layouts s={s} />
        <hr />
        <Senses s={s} />
      </span>
      <Clock s={s} />
    </header>
  )
}
