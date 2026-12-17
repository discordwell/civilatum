// The stream frame (look.md section 3): a region of cells, not a window. Whatever is on top inside it is what viewers
// see. Its red outline sits in the gutter, over everything, and takes no clicks except on its tag (drag to move) and
// its grip (drag to resize). While nothing but the facecam is in it, it says what it is.
import { useEffect, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { rectPx } from '../../sim/systems/desk'
import type { Rect } from '../../sim/systems/desk/types'
import { AUDIENCE } from '../../sim/systems/audience'
import type { GameEvent, GameState } from '../../sim/types'
import { fmtInt, fmtMoney, fmtTimer } from '../format'
import { onEvents } from '../store'
import { callAlert } from '../windows/call/alerts'
import { AirHint } from './AirHint'
import { KeysHint } from './KeysHint'

/**
 * Under the windows: the empty frame's words. On day 1 the keys lesson sits under them, where it covers nothing, and
 * while the day's reading grace runs (AUDIENCE.day1GraceSec) a line says how long chat waits for the show.
 */
export function FrameEmpty({ s }: { s: GameState }) {
  const b = rectPx(s.desk.frame)
  const day1 = s.clock.day === 1
  const wait = s.clock.phase === 'live' ? AUDIENCE.day1GraceSec - s.clock.sec : 0
  return (
    <div className="sm-frame-empty" style={{ left: b.x, top: b.y, width: b.width, height: b.height }} data-frame-empty>
      {/* (user, 2026-12-14) "there's a box that takes up the left-hand side of your screen and that just says, 'This
          is streaming.'" The owner's words: keep them. */}
      <div className="inner">
        <h1>This is streaming.</h1>
        {day1 && <p>Viewers see what you put in this box. Drag a window into it.</p>}
        {day1 && <KeysHint s={s} inFrame />}
        {day1 && wait > 0 && (
          <p className="wait" data-grace>
            Chat waits <b>{fmtTimer(wait)}</b> for the show to start.
          </p>
        )}
      </div>
    </div>
  )
}

/**
 * Stream alerts are part of the broadcast, so they draw inside the frame, top centre: in 240 ms, held 2.5 s. Every
 * alert the stream raises goes in this one stack, so two at once sit one under the other and never overlap.
 */
const ALERT_MS = 2900
/**
 * Where the stack starts below the frame's top edge (px), and the room two stacked alerts take. A donation's or gifts'
 * alert is about 160 px wide; the width leaves a margin each side.
 */
const ALERTS = { top: 42, width: 240, height: 112 }

/**
 * Where the alerts' stack can be, in the desk's pixels, whether or not one is up: the guest's invite card keeps clear
 * of it rather than jumping when an alert comes (verify-keysplay-w3e-r1: it lay over two donation alerts).
 */
export function alertsBox(frame: Rect): { x: number; y: number; width: number; height: number } {
  const b = rectPx(frame)
  return { x: b.x + (b.width - ALERTS.width) / 2, y: b.y + ALERTS.top, width: ALERTS.width, height: ALERTS.height }
}

/** An alert as a part of the stream raises it: its gem, its words, and a tone that part's own styles colour. */
export interface StreamAlert {
  big: ReactNode
  title: string
  tone?: 'call'
}

interface Alert extends StreamAlert {
  id: number
}

export function alertFor(ev: GameEvent): StreamAlert | null {
  if (ev.type === 'money/in' && ev.kind === 'donations') return { big: '$', title: `${fmtMoney(ev.amount)} donation` }
  if (ev.type === 'money/in' && ev.kind === 'gifts') return { big: '★', title: `${fmtMoney(ev.amount)} in gifts` }
  return callAlert(ev)
}

function useAlerts(): Alert[] {
  const [alerts, setAlerts] = useState<Alert[]>([])
  useEffect(() => {
    let id = 0
    return onEvents((ev) => {
      const a = alertFor(ev)
      if (!a) return
      const one = { ...a, id: ++id }
      setAlerts((xs) => [...xs, one].slice(-2))
      window.setTimeout(() => setAlerts((xs) => xs.filter((x) => x !== one)), ALERT_MS)
    })
  }, [])
  return alerts
}

/** The frame flashes white for 90 ms when what is on air changes: a broadcast cut. */
function useCut(): boolean {
  const [cut, setCut] = useState(false)
  useEffect(() => {
    let timer = 0
    const stop = onEvents((ev) => {
      if (ev.type !== 'desk/cut') return
      setCut(true)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setCut(false), 90)
    })
    return () => {
      stop()
      window.clearTimeout(timer)
    }
  }, [])
  return cut
}

export interface FrameProps {
  s: GameState
  frame: Rect // where the outline is drawn: the frame, or where a drag of it would put it
  dragging: boolean
  onTagDown(e: ReactPointerEvent): void
  onGripDown(e: ReactPointerEvent): void
}

/** Over everything: the outline, the broadcast brackets, the LIVE tag, the grip, and the stream's alerts. */
export function FrameOutline({ s, frame, dragging, onTagDown, onGripDown }: FrameProps) {
  const b = rectPx(frame)
  const cut = useCut()
  const alerts = useAlerts()
  const a = s.audience
  const leaving = s.clock.phase === 'live' && a.deadSec > 0
  return (
    // The outline sits 4 px out, in the gutter, clear of the windows inside.
    <div
      className={`sm-frame${cut ? ' cut' : ''}${dragging ? ' moving' : ''}`}
      style={{ left: b.x - 4, top: b.y - 4, width: b.width + 8, height: b.height + 8 }}
      data-frame
    >
      <span
        className={`sm-frame-tag${leaving ? ' leaving' : ''}`}
        onPointerDown={onTagDown}
        title="Drag to move the frame"
      >
        <span className="grip" />
        {leaving ? (
          <>
            Chat leaving <span className="v">{fmtTimer(AUDIENCE.deadSec - a.deadSec)}</span>
          </>
        ) : (
          <>
            LIVE <span className="v">{fmtInt(a.viewers)}</span>
          </>
        )}
      </span>
      <i className="br tl" />
      <i className="br tr" />
      <i className="br bl" />
      <i className="br brr" />
      <span className="sm-frame-size" onPointerDown={onGripDown} title="Drag to resize the frame" />
      <AirHint s={s} />
      <div className="sm-alerts" style={{ top: ALERTS.top + 4 }}>
        {alerts.map((x) => (
          <div key={x.id} className={`sm-alert${x.tone ? ` ${x.tone}` : ''}`}>
            <span className="gem">{x.big}</span>
            <b>{x.title}</b>
          </div>
        ))}
      </div>
    </div>
  )
}
