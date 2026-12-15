// Over the stream frame, for the whole live stream: the guest's call tile and their lines while they are on call, and
// their goodbye a moment after (inside the frame, so it is part of the broadcast); the tags on the frame's bottom
// edge that track what the mail has put on the stream (a sponsor's deal, the meter that brings the next guest); and
// the inbox's private toasts. The desk mounts it once; everything it draws comes from the sim, and every answer it
// offers is an action.
import { useEffect, useState } from 'react'
import { GUESTS, VISIT_TEXT } from '../../../content/mail'
import type { GuestId, GuestSaid } from '../../../content/mail'
import { camCorner, rectPx } from '../../../sim/systems/desk'
import { GUESTS_TUNING, farewell, openLine } from '../../../sim/systems/guests'
import { timeLeft } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { fmtTimer } from '../../format'
import { prefillSay, sayLine } from '../../say'
import { act, onEvents } from '../../store'
import { DealLine } from '../inbox/DealLine'
import { MailIcon } from '../inbox/MailIcon'
import { useMailToasts } from './toasts'
import './call.css'

const TILE_W = 176
const TILE_H = 64
const LINE_W = 300
const LINE_MIN = 236
const GAP = 8

/** A guest's arrival as a stream alert inside the frame, top centre, like the shell's: in 240 ms, held 2.5 s. */
function useArrival(): string | null {
  const [text, setText] = useState<string | null>(null)
  useEffect(() => {
    let timer = 0
    const stop = onEvents((ev) => {
      if (ev.type !== 'guests/arrive' && ev.type !== 'guests/leave') return
      setText(ev.type === 'guests/arrive' ? VISIT_TEXT.alertArrive.replace('{name}', ev.guest) : VISIT_TEXT.alertLeave)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setText(null), 2900)
    })
    return () => {
      stop()
      window.clearTimeout(timer)
    }
  }, [])
  return text
}

/**
 * A guest's line opens: a keyboard player's Say box gets a reply to them, unless it holds a line of its own (a
 * shout-out chat put there, or one being mashed). A reply left from an earlier line is replaced.
 */
function usePrefillAnswer(s: GameState): void {
  const line = openLine(s)
  const id = line?.id ?? null
  useEffect(() => {
    if (!line || !line.def.ask) return
    const to = sayLine().to
    if (s.senses.say.chars > 0 || (to !== undefined && !to.startsWith('guest:'))) return
    const { replies, wrong } = line.def.ask
    prefillSay(replies[wrong === 0 ? 1 : 0]!, `guest:${line.id}`)
  }, [id])
}

function Tile({ guest, speaking, gone = false }: { guest: GuestId; speaking: boolean; gone?: boolean }) {
  const g = GUESTS[guest]
  return (
    <div
      className={`sm-call-tile${speaking ? ' speaking' : ''}${gone ? ' gone' : ''}`}
      style={{ ['--ring' as string]: g.color }}
      data-guest={guest}
    >
      <span className="av">{g.id[0]!.toUpperCase()}</span>
      <span className="who">
        <b>{g.id}</b>
        <span>
          <MailIcon name="mic" size={11} /> {gone ? VISIT_TEXT.leftCall : VISIT_TEXT.onCall}
        </span>
      </span>
    </div>
  )
}

type Box = { x: number; y: number; width: number; height: number }

/** The tiles hang under the cam corner, at the frame's right edge. */
const tilesTop = (s: GameState, frame: Box): number => {
  const cam = rectPx(camCorner(s.desk.frame))
  return cam.y + cam.height - frame.y + GAP
}

/** A line's bubble sits left of the tiles; in a frame too narrow for that, under them. */
function linePlace(frame: Box): { width: number; under: boolean } {
  const beside = frame.width - TILE_W - 3 * GAP
  return beside >= LINE_MIN
    ? { width: Math.min(LINE_W, beside), under: false }
    : { width: Math.min(LINE_W, frame.width - 2 * GAP), under: true }
}

/** The open line: the guest's words (the broadcast hears them), and under them the ways to answer (only you see). */
function Line({ s, place }: { s: GameState; place: { width: number; under: boolean } }) {
  const line = openLine(s)
  if (!line || !line.def.ask) return null
  const g = GUESTS[line.guest]
  const left = Math.max(0, line.until - s.clock.sec)
  return (
    <div
      className={`sm-call-line${place.under ? ' under' : ''}`}
      style={{ ['--ring' as string]: g.color, width: place.width }}
      data-line={line.line}
    >
      {line.def.setup && <p className="setup">you: {line.def.setup}</p>}
      <p className="said">
        <b>{g.id}</b> {line.def.text}
      </p>
      <i className="clock" style={{ ['--f' as string]: (left / GUESTS_TUNING.lineWindow).toFixed(3) }} />
      <div className="replies">
        <span className="how">
          {VISIT_TEXT.answer.replace('{name}', g.id)} · {fmtTimer(left)}
        </span>
        {line.def.ask.replies.map((r, i) => (
          <button key={i} onClick={() => act({ type: 'guests/answer', id: line.id, option: i as 0 | 1 | 2 })}>
            {r}
          </button>
        ))}
        <span className="how">{VISIT_TEXT.answerHow}</span>
      </div>
    </div>
  )
}

/** One guest, one tile (user, 2026-12-15: "It doesn't have to be both at once."), with their open line beside it. */
function OnCall({ s, frame }: { s: GameState; frame: Box }) {
  const v = s.guests.visit!
  const line = openLine(s)
  return (
    <div className="sm-call" style={{ top: tilesTop(s, frame), right: GAP }}>
      <span className="sm-call-left">{VISIT_TEXT.left.replace('{sec}', fmtTimer(v.endsAt - s.clock.sec))}</span>
      <div className="sm-call-slot" style={{ top: 22 }}>
        <Tile guest={v.guest} speaking={line !== null} />
        {line && <Line s={s} place={linePlace(frame)} />}
      </div>
    </div>
  )
}

/** The call just ended: the tile stays a moment with the guest's goodbye beside it (or under). */
function Farewell({ s, frame, bye }: { s: GameState; frame: Box; bye: GuestSaid }) {
  const place = linePlace(frame)
  const g = GUESTS[bye.guest]
  return (
    <div className="sm-call" style={{ top: tilesTop(s, frame), right: GAP }} data-farewell>
      <span className="sm-call-left">{VISIT_TEXT.alertLeave}</span>
      <div className="sm-call-slot" style={{ top: 22 }}>
        <Tile guest={bye.guest} speaking={false} gone />
      </div>
      <div
        className={`sm-call-line bye${place.under ? ' under' : ''}`}
        style={{ width: place.width, top: place.under ? 22 + TILE_H + GAP : 22, ['--ring' as string]: g.color }}
      >
        <p className="said" data-line={bye.id}>
          <b>{g.id}</b> {bye.text}
        </p>
      </div>
    </div>
  )
}

/** The tags on the frame's bottom edge: the mail's deals with their clocks, and the guest meter once it matters. */
function EdgeTags({ s }: { s: GameState }) {
  const g = s.guests
  const tags = []
  for (const d of s.inbox.deals)
    tags.push(
      <span
        key={`deal-${d.mail}`}
        className={`sm-edge-tag deal ${d.kind}${d.kind === 'adRead' && d.reading ? ' reading' : ''}`}
      >
        <DealLine s={s} deal={d} compact />
      </span>,
    )
  const meter = !g.visit && (g.meter >= 25 || g.invite !== 'none')
  if (meter) {
    const word =
      g.invite === 'sent'
        ? VISIT_TEXT.meterSent.replace('{left}', fmtTimer(inviteLeft(s)))
        : g.invite === 'due'
          ? VISIT_TEXT.meterDue
          : VISIT_TEXT.meterLine
    tags.push(
      <span key="meter" className={`sm-edge-tag buzz${g.invite === 'sent' ? ' hot' : ''}`} title={VISIT_TEXT.meterHow}>
        <b>{VISIT_TEXT.meter}</b>
        <i className="meter" style={{ ['--p' as string]: (g.meter / 100).toFixed(3) }} />
        <span>{word.replace('{name}', g.next)}</span>
      </span>,
    )
  }
  if (tags.length === 0) return null
  return <div className="sm-edge-tags">{tags}</div>
}

/** Seconds left on the guest's email. */
function inviteLeft(s: GameState): number {
  const m = s.inbox.mail.find((x) => x.kind === 'invite' && (x.state === 'unread' || x.state === 'read'))
  const left = m ? timeLeft(s, m) : 0
  return left === 'tomorrow' ? 0 : left
}

export function CallLayer({ s }: { s: GameState }) {
  useMailToasts()
  usePrefillAnswer(s)
  const arrival = useArrival()
  const f = rectPx(s.desk.frame)
  const bye = farewell(s)
  return (
    <div className="sm-call-layer" style={{ left: f.x, top: f.y, width: f.width, height: f.height }} data-call-layer>
      {s.guests.visit ? <OnCall s={s} frame={f} /> : bye && <Farewell s={s} frame={f} bye={bye} />}
      {arrival && (
        <div className="sm-call-alert">
          <span className="gem">
            <MailIcon name="mic" size={16} />
          </span>
          <b>{arrival}</b>
        </div>
      )}
      <EdgeTags s={s} />
    </div>
  )
}
