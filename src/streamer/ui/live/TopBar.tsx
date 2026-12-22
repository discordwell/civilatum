// The top bar (look.md section 9): 44 px of glass that nothing covers. Left to right: LIVE and the uptime, viewers,
// interest with its 20 line and where it is heading, money and its rate, the build, the terminals waiting on you (and
// chat's asks while its tray is out of sight), the minimized windows, the four layouts, the senses, and the clock.
import { useEffect, useRef, useState } from 'react'
import { WHY_TEXT } from '../../content/screens'
import { useChannel } from '../../identity/record'
import { AUDIENCE, floorOf, interestRate } from '../../sim/systems/audience'
import { stalledForMoney } from '../../sim/systems/agents/stall'
import { clockLabel } from '../../sim/systems/clock'
import type { DeskLayout, PaneId, PresetSlot } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { presetActions } from '../desk/fill'
import { MINUS, fmtCompact, fmtInt, fmtMoney, fmtRate, fmtTimer, fmtUptime } from '../format'
import { Icon } from '../icons'
import { KeyCap } from '../KeyCap'
import { iconOf, PANE_KEY, paneTitle } from '../panes'
import { GearPanel } from '../senses/GearPanel'
import { isFailed, useSenses } from '../senses/bridge'
import type { SenseKind } from '../senses/bridge'
import { act, getState } from '../store'
import { toast } from '../toasts'
import { MicBars } from './MicBars'
import { SoundButton } from './SoundButton'
import { FastChip, ProjectMeter } from './ProjectMeter'
import { WaitingChips, anyWaits, showsPresets, showsStrip, useRoom } from './Waiting'
import { ExcitementLine, NEAR_ZERO, WhyLine, excitementShown, useWhy } from './WhyLine'

/** The line chat leaves at: below it the stream bleeds (economy.md), and the why line names Deadwatch. */
export const LEAVING_LINE = NEAR_ZERO
/**
 * "Burned in" shows when the money would run out within this long at the current burn. It read "Broke in" until (user,
 * 2026-12-21) "You're role-playing as a millionaire, highly successful streamer": spent, not ruined.
 */
const BROKE_WARN_SEC = 60
/** Hold a layout this long to save the current one into it, as a right-click does. */
const HOLD_MS = 600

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

function Interest({ s }: { s: GameState }) {
  const a = s.audience
  const live = s.clock.phase === 'live'
  const leaving = live && a.deadSec > 0
  // Day 1's opening grace holds the needle where it opened, so the bar prints no fall while it runs (verify-day1-w3h:
  // "-0.4/s" under a needle that never moved, the frame saying "Chat waits").
  const grace = live && s.clock.day === 1 && s.clock.sec < AUDIENCE.day1GraceSec
  const rate = grace ? Math.max(0, interestRate(s)) : interestRate(s)
  const tone = a.interest >= 80 ? 'hot' : a.interest < LEAVING_LINE ? 'cold' : ''
  const why = useWhy(s)
  const excited = excitementShown(s)
  // Day 1's floor holds the needle: the rate says so where it would read "+0.0/s" (play-first10: five minutes at 10).
  const floor = floorOf(s)
  const held = live && floor > 0 && rate === 0 && a.interest <= floor + 1e-6
  return (
    <span
      className={`sm-bar-cell sm-interest${why || excited !== null ? ' why' : ''}${leaving ? ' leaving' : ''}`}
      data-cell="interest"
    >
      {/* While chat leaves, the countdown takes the label's room: the bar says what it is. */}
      {!leaving && <span className="sm-bar-label">Interest</span>}
      <span className={`sm-interest-bar ${tone}`}>
        <i style={{ width: `${Math.max(0, Math.min(100, a.interest))}%` }} />
        <b style={{ left: `${LEAVING_LINE}%` }} />
      </span>
      {leaving ? (
        <span className="sm-bar-num down">Chat leaving {fmtTimer(AUDIENCE.deadSec - a.deadSec)}</span>
      ) : (
        <>
          <span className="sm-bar-num">{Math.floor(a.interest)}</span>
          <span className={`sm-bar-sub ${rate < -0.05 ? 'down' : rate > 0.05 ? 'up' : ''}`} data-floor={held || undefined}>
            {held ? fillFloor(floor) : fmtRate(rate, false)}
          </span>
        </>
      )}
      {why ? <WhyLine said={why} /> : excited !== null && <ExcitementLine level={excited} />}
    </span>
  )
}

const fillFloor = (floor: number): string => WHY_TEXT.floor.replace('{floor}', String(floor))

/**
 * Viewers, and while a long silence costs fans, how many have left in it so far (user, 2026-12-15: "You'll start
 * losing followers"). It reads like the bar's other warnings: a small red figure that goes the moment the player talks.
 * It hangs under the count rather than beside it, so the bar grows no wider while it shows (live.css, .sm-viewers).
 */
function Viewers({ s }: { s: GameState }) {
  const a = s.audience
  const lost = s.clock.phase === 'live' ? Math.round(a.silenceLoss) : 0
  return (
    <span className={`sm-bar-cell sm-viewers${lost > 0 ? ' losing' : ''}`} data-cell="viewers" title="Viewers">
      <Icon name="eye" className="dim" />
      <span className="sm-bar-num">{fmtInt(a.viewers)}</span>
      {lost > 0 && (
        <span className="sm-bar-sub down" data-cell="fans-leaving" title="Fans leave while you say nothing. Talk.">
          {MINUS}
          {fmtInt(lost)} fans
        </span>
      )}
    </span>
  )
}

function Money({ s }: { s: GameState }) {
  const m = s.money
  const broke = brokeIn(s)
  const warn = broke !== null && broke < BROKE_WARN_SEC
  const net = m.rate.in - m.rate.out
  return (
    <span className="sm-bar-cell" data-cell="money">
      <span className="sm-bar-num">{fmtMoney(m.balance)}</span>
      {warn ? (
        <span className="sm-bar-sub down">Burned in {fmtTimer(broke)}</span>
      ) : (
        <span className={`sm-bar-sub ${net < -0.01 ? 'down' : net > 0.01 ? 'up' : ''}`}>{fmtRate(net, true)}</span>
      )}
      {m.credit > 0 && (
        <span className="sm-credit" title="Gifted tokens, spent before money">
          <Icon name="bolt" size={10} />
          {fmtCompact(m.credit)}
        </span>
      )}
    </span>
  )
}

/** The strip shows this many chips; more minimized panes wait behind a "+N" chip, so the bar never overflows. */
const STRIP_MAX = 2

/** Minimized panes, as chips with their key number: a click restores and focuses one (look.md 5). */
function Strip({ s }: { s: GameState }) {
  const [more, setMore] = useState(false)
  const panes = s.desk.windows.filter((w) => w.minimized).flatMap((w) => w.tabs)
  if (panes.length === 0) return null
  const shown = panes.length > STRIP_MAX + 1 ? panes.slice(0, STRIP_MAX) : panes
  const rest = panes.slice(shown.length)
  const restore = (p: PaneId) => () => {
    setMore(false)
    act({ type: 'desk/restore', pane: p })
  }
  return (
    <nav className="sm-strip" aria-label="Minimized windows" data-cell="strip">
      {shown.map((p) => (
        <button key={p} className="sm-chip" title={`${paneTitle(p, s).title} (minimized)`} onClick={restore(p)}>
          <span className="n">{PANE_KEY[p]}</span>
          <Icon name={iconOf(p)} />
        </button>
      ))}
      {rest.length > 0 && (
        <button
          className="sm-chip more"
          title="More minimized windows"
          aria-expanded={more}
          onClick={() => setMore(!more)}
        >
          +{rest.length}
        </button>
      )}
      {more && rest.length > 0 && (
        <span className="sm-menu sm-strip-menu" role="menu">
          {rest.map((p) => (
            <button key={p} role="menuitem" onClick={restore(p)}>
              <Icon name={iconOf(p)} size={14} />
              {paneTitle(p, s).title}
              <KeyCap pane={p} />
            </button>
          ))}
        </span>
      )}
    </nav>
  )
}

/** A layout as a 12x8 thumbnail: windows grey, the frame outlined red. The bench's layout picker draws these too. */
export function Thumb({ layout }: { layout: DeskLayout }) {
  const shown = layout.windows.filter((w) => !w.minimized && !w.tabs.includes('facecam'))
  const f = layout.frame
  return (
    <span className="mini">
      {shown.map((w, i) => (
        <i key={i} style={{ gridArea: `${w.rect.r + 1} / ${w.rect.c + 1} / span ${w.rect.h} / span ${w.rect.w}` }} />
      ))}
      <i className="air" style={{ gridArea: `${f.r + 1} / ${f.c + 1} / span ${f.h} / span ${f.w}` }} />
    </span>
  )
}

function Presets({ s }: { s: GameState }) {
  const held = useRef(0)
  const save = (slot: PresetSlot): void => {
    act({ type: 'desk/preset', slot, save: true })
    toast({ title: `Layout saved to ${slot + 1}`, detail: 'Go live with it from the bench.', tone: 'good' })
  }
  return (
    <nav className="sm-presets" aria-label="Layouts" data-cell="presets">
      {s.desk.presets.map((layout, i) => {
        const slot = i as PresetSlot
        return (
          <button
            key={i}
            className={`sm-preset${s.desk.lastPreset === slot ? ' on' : ''}`}
            title={`${layout ? `Layout ${i + 1}` : 'Empty'}. Hold or right-click to save this layout here.`}
            onPointerDown={() => {
              window.clearTimeout(held.current)
              held.current = window.setTimeout(() => {
                held.current = -1
                save(slot)
              }, HOLD_MS)
            }}
            onPointerUp={() => {
              if (held.current === -1) return
              window.clearTimeout(held.current)
              if (layout) presetActions(getState().desk, slot).forEach(act)
            }}
            onPointerLeave={() => window.clearTimeout(held.current)}
            onContextMenu={(e) => {
              e.preventDefault()
              window.clearTimeout(held.current)
              save(slot)
            }}
          >
            {layout ? <Thumb layout={layout} /> : <span className="mini empty" />}
            <span className="k">{i + 1}</span>
          </button>
        )
      })}
    </nav>
  )
}

/**
 * The microphone and the camera: each icon opens the gear check under it, the same controls the bench's gear section
 * has, so a sense can be turned on, off or calibrated mid-stream (SPEC 11).
 */
export function Senses({ s }: { s: GameState }) {
  const c = s.senses.config
  const live = s.clock.phase === 'live'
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
        className={`sm-sense-btn${open === 'voice' ? ' open' : ''}${problem('voice')}`}
        title={c.mic === 'off' ? 'Microphone off: talk with the Say box. Click for the gear check.' : 'Microphone'}
        aria-label="Microphone"
        aria-expanded={open === 'voice'}
        onClick={flip('voice')}
      >
        <MicBars
          level={s.senses.voice.level}
          talking={live && s.senses.talking}
          bars={5}
          height={16}
          off={c.mic === 'off'}
        />
      </button>
      <button
        className={`sm-sense-btn sm-cam${c.camera ? '' : ' off'}${open === 'camera' ? ' open' : ''}${problem('camera')}`}
        title={c.camera ? 'Camera on' : 'Camera off: = grins, - rages. Click for the gear check.'}
        aria-label="Camera"
        aria-expanded={open === 'camera'}
        onClick={flip('camera')}
      >
        <Icon name="face" />
      </button>
      <SoundButton />
      {open && (
        <div className="sm-gear-pop" role="dialog" aria-label="Gear check">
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

/**
 * LIVE, the uptime, and under them the channel's name, as a streaming site heads its player (user, 2026-12-21: "I'd
 * like you to choose your channel name at the beginning"). The name takes the pill's width and no more, cut short
 * with an ellipsis, so a long one never moves the bar.
 */
function Live({ s }: { s: GameState }) {
  const { name } = useChannel()
  return (
    <span className="sm-live" data-cell="live">
      <span className="sm-live-pill">
        <span className="dot" />
        LIVE <span className="t">{fmtUptime(s.clock.sec)}</span>
      </span>
      <span className="sm-live-name" title={name} data-channel data-nofit>
        {name}
      </span>
    </span>
  )
}

export function TopBar({ s }: { s: GameState }) {
  const nav = useRef<HTMLElement>(null)
  const room = useRoom(nav)
  // On a bar too full for the waiting chips, the minimized strip and then the layouts step aside for them: their keys
  // still work (Waiting.tsx useRoom).
  const waits = anyWaits(s)
  return (
    <header className="sm-bar">
      <Live s={s} />
      <Viewers s={s} />
      <span className="sm-bar-sep" />
      <Interest s={s} />
      <span className="sm-bar-sep" />
      <Money s={s} />
      <FastChip s={s} />
      <span className="sm-bar-sep" />
      <ProjectMeter s={s} />
      <span className="sm-bar-gap" />
      <WaitingChips s={s} room={room} nav={nav} />
      {(!waits || showsStrip(room)) && <Strip s={s} />}
      {(!waits || showsPresets(room)) && <Presets s={s} />}
      <span className="sm-bar-sep" />
      <Senses s={s} />
      <span className="sm-clock" data-cell="clock">
        <span className="sm-bar-num">{clockLabel(s.clock.sec)}</span>
        <span className="sm-bar-label">Day {s.clock.day}, ends 12 AM</span>
      </span>
    </header>
  )
}
