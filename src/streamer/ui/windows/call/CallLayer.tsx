// Over the stream frame, for the whole live stream: the guest's call tile and their lines while they are on call, and
// their goodbye a moment after, with the stream's alerts under them, in the frame's overlay column down one side edge
// (inside the frame, so they are part of the broadcast); the tags on the frame's bottom edge that track what the mail
// has put on the stream (a sponsor's deal, the meter that brings the next guest); and the inbox's private toasts. A guest's arrival and the call's end are alerts in the frame's own stack (alerts.tsx).
// The desk mounts it once; everything it draws comes from the sim, and every answer it offers is an action. The Say
// box's reply to an open line is the box's own (ui/say.ts), read from the same sim.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactElement } from 'react'
import { useStageScale } from '../../../../ui/kit/Stage'
import { GUESTS, VISIT_TEXT } from '../../../content/mail'
import type { GuestId, GuestSaid } from '../../../content/mail'
import { CLOCK, clockLabel } from '../../../sim/systems/clock'
import { rectPx } from '../../../sim/systems/desk'
import { GUESTS_TUNING, farewell, openLine } from '../../../sim/systems/guests'
import { timeLeft } from '../../../sim/systems/inbox'
import type { Deal } from '../../../sim/systems/inbox/types'
import { handsOnGame } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { StreamAlerts, useStreamAlerts } from '../../desk/Frame'
import { CALL_PX, TAGS_PX, alertsBeside, callStrip, edgeColumn, foldsOver } from '../../desk/geometry'
import type { Drawn } from '../../desk/geometry'
import { fmtTimer } from '../../format'
import { keyCap } from '../../KeyCap'
import { keyedReply } from '../../say'
import { act } from '../../store'
import { DealLine } from '../inbox/DealLine'
import { dealDone } from './dealDone'
import { MailIcon } from '../inbox/MailIcon'
import { waitingInvite } from './invite'
import { InviteCard, InviteStrip, inviteShows } from './InviteCard'
import { useMailToasts } from './toasts'
import './call.css'

/**
 * The guest's tile: who, and how long the call has left, or that they left. The countdown is the tile's own line, not a
 * pill over it, so the call takes one row less over the game it docks on (verify-desk-w3e-r1: the pill sat on Gacha
 * Gamblor's logo).
 */
function Tile({ guest, speaking, left }: { guest: GuestId; speaking: boolean; left?: string }) {
  const gone = left === undefined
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
          <MailIcon name="mic" size={11} /> {left ?? VISIT_TEXT.leftCall}
        </span>
      </span>
    </div>
  )
}

/**
 * The open line: the guest's words (the broadcast hears them), and under them the ways to answer (only you see).
 * Folded (over a game, or most of a terminal: geometry foldsOver), the ways to answer are one row, which opens them
 * while the pointer is on it (call.css).
 */
function Line({ s, folded }: { s: GameState; folded: boolean }) {
  const line = openLine(s)
  if (!line || !line.def.ask) return null
  const g = GUESTS[line.guest]
  const left = Math.max(0, line.until - s.clock.sec)
  const keys = replyKeys(s)
  const keyed = keyedReply(line.def.ask.wrong)
  return (
    <div
      className={`sm-call-line${folded ? ' folded' : ''}`}
      style={{ ['--ring' as string]: g.color }}
      data-line={line.line}
    >
      {line.def.setup && <p className="setup">you: {line.def.setup}</p>}
      <p className="said">
        <b>{g.id}</b> {line.def.text}
      </p>
      <i className="clock" style={{ ['--f' as string]: (left / GUESTS_TUNING.lineWindow).toFixed(3) }} />
      {folded && (
        <div className="sm-call-fold" data-call-fold>
          <span>
            {VISIT_TEXT.answer.replace('{name}', g.id)} · {fmtTimer(left)}
          </span>
          <kbd>{keys.cap}</kbd>
          <i className="chev" aria-hidden="true" />
        </div>
      )}
      <div className="replies">
        <span className="how">
          {VISIT_TEXT.answer.replace('{name}', g.id)} · {fmtTimer(left)}
        </span>
        {line.def.ask.replies.map((r, i) => (
          <button key={i} onClick={() => act({ type: 'guests/answer', id: line.id, option: i as 0 | 1 | 2 })}>
            {r}
            {i === keyed && <kbd className="sm-key">{keys.cap}</kbd>}
          </button>
        ))}
        <span className="how">{keys.how}</span>
      </div>
    </div>
  )
}

/**
 * The key that sends the keyed reply from where the keys are, and how the card says so (play-w3f defect 3: during a
 * playtest every key was the build's and the replies were click-only). A game that has the keys: T. Chat: the Say line's
 * Enter. Anywhere else: the chat key, then the Say line. The other two replies are a click: no key is free for them in
 * every game and every pane (digits answer chat's asks, a build's stop cards and a terminal's permission prompts).
 */
function replyKeys(s: GameState): { cap: string; how: string } {
  if (handsOnGame(s)) return { cap: 'T', how: VISIT_TEXT.answerHowT }
  if (s.desk.focus === 'chat') return { cap: '↵', how: VISIT_TEXT.answerHowSay }
  return { cap: keyCap('chat'), how: VISIT_TEXT.answerHow.replace('{key}', keyCap('chat')) }
}

/**
 * One guest, one tile (user, 2026-12-15: "It doesn't have to be both at once."), with their open line under it, all in
 * the frame's overlay column.
 */
function OnCall({ s, folded }: { s: GameState; folded: boolean }) {
  const v = s.guests.visit!
  const line = openLine(s)
  return (
    <div className="sm-call">
      <Tile guest={v.guest} speaking={line !== null} left={VISIT_TEXT.left.replace('{sec}', fmtTimer(v.endsAt - s.clock.sec))} />
      {line && <Line s={s} folded={folded} />}
    </div>
  )
}

/** The call just ended: the tile stays a moment with the guest's goodbye under it. */
function Farewell({ bye }: { bye: GuestSaid }) {
  const g = GUESTS[bye.guest]
  return (
    <div className="sm-call" data-farewell>
      <Tile guest={bye.guest} speaking={false} />
      <div className="sm-call-line bye" style={{ ['--ring' as string]: g.color }}>
        <p className="said" data-line={bye.id}>
          <b>{g.id}</b> {bye.text}
        </p>
      </div>
    </div>
  )
}

/**
 * The call (a guest on it, or their goodbye) docks in the strip along the frame's bottom edge: no side edge of the frame
 * is clear of the code on air (geometry callStrip). The desk then ends the windows on air along that edge above it.
 */
export const callInStrip = (s: GameState): boolean =>
  (s.guests.visit !== null || farewell(s) !== null) && callStrip(s.desk, edgeColumn(s.desk, true))

/**
 * The strip's height as drawn, in stage pixels, reported to the desk (`onStrip`): the tallest it has been this visit,
 * so the windows above it move at most once more as lines of other lengths open and close; 0 when there is none.
 */
function useStripPx(on: boolean, onStrip?: (px: number) => void) {
  const scale = useStageScale()
  const ref = useRef<HTMLDivElement>(null)
  const tallest = useRef(0)
  useLayoutEffect(() => {
    const h = on && ref.current ? Math.round(ref.current.getBoundingClientRect().height / scale) : 0
    const px = on ? Math.max(tallest.current, h) : 0
    if (px === tallest.current) return
    tallest.current = px
    onStrip?.(px)
  })
  return ref
}

/** The guest meter's tag shows once the meter matters, while no guest is on call. */
const meterShown = (s: GameState): boolean => !s.guests.visit && (s.guests.meter >= 25 || s.guests.invite !== 'none')

/**
 * Whether any tag is on the frame's bottom edge: the windows on air along that edge then end above the tags, so a tag
 * lies over no footer, prompt or button (play-w3d: a sponsor's tag lay over the terminal's prompt footer).
 */
export const edgeTagsShown = (s: GameState): boolean => s.inbox.deals.length > 0 || meterShown(s) || dealDone(s) !== null

/**
 * The tags on the frame's bottom edge: the mail's deals with their clocks, and the guest meter once it matters. An ad
 * read being talked keeps its own tag out of the fold, whole, as the guest's email does (play3: "Read the ad" folded
 * the row to "1 deal · Guest 31%", the read and its clock gone), and a deal just settled says so for a moment.
 */
function EdgeTags({ s, onList }: { s: GameState; onList?: (px: number) => void }) {
  const g = s.guests
  const tags: ReactElement[] = []
  const reading = s.inbox.deals.find((d) => d.kind === 'adRead' && d.reading)
  const others = s.inbox.deals.filter((d) => d !== reading)
  for (const d of others)
    tags.push(
      <span key={`deal-${d.mail}`} className={`sm-edge-tag deal ${d.kind}`}>
        <DealLine s={s} deal={d} compact />
      </span>,
    )
  const read = reading && (
    <span key="read" className="sm-edge-tag deal adRead reading" data-edge-read>
      <DealLine s={s} deal={reading} compact />
    </span>
  )
  const settled = dealDone(s)
  const done = settled && (
    <span key="done" className={`sm-edge-tag done${settled.paid ? ' paid' : ' unpaid'}`} data-edge-done>
      {settled.paid ? '✓' : '✕'} {settled.text}
    </span>
  )
  // The guest's email, folded from its card: in the meter's place, its own words never cut, never folded away.
  const invite = inviteShows(s)?.as === 'strip' ? <InviteStrip key="invite" s={s} /> : null
  if (!invite && meterShown(s)) {
    const word =
      g.invite === 'sent'
        ? VISIT_TEXT.meterSent.replace('{left}', fmtTimer(inviteLeft(s)))
        : g.invite === 'due'
          ? VISIT_TEXT.meterDue
          : VISIT_TEXT.meterLine
    tags.push(
      <span
        key="meter"
        className={`sm-edge-tag buzz${g.invite === 'sent' ? ' hot' : ''}`}
        title={VISIT_TEXT.meterHow.replace('{by}', clockLabel(CLOCK.liveSec - GUESTS_TUNING.inviteFits))}
      >
        <b>{VISIT_TEXT.meter}</b>
        <i className="meter" style={{ ['--p' as string]: (g.meter / 100).toFixed(3) }} />
        <span>{word.replace('{name}', g.next)}</span>
      </span>,
    )
  }
  const fold = useFold(`${s.desk.frame.w}|${read ? 'read,' : ''}${done ? 'done,' : ''}${tags.map((t) => t.key).join(',')}`)
  const list = useListPx(fold.folded && fold.open, onList)
  if (tags.length === 0 && !invite && !read && !done) return null
  // One row (call.css): the windows on air along this edge end above one row only.
  return (
    <div className="sm-edge-tags" ref={fold.ref}>
      {read}
      {done}
      {tags.length > 0 && (fold.folded ? <FoldTag s={s} deals={others} count={tags.length} short={!!read} open={fold.open} onClick={fold.toggle} /> : tags)}
      {invite}
      {fold.folded && fold.open && (
        <div className="sm-edge-tags-list" ref={list} style={{ width: rectPx(s.desk.frame).width - 36 }} data-tags-list>
          {tags}
        </div>
      )}
    </div>
  )
}

/**
 * The open list's height above the row as drawn, in stage pixels, reported to the desk (`onList`): the windows on air
 * along the frame's bottom edge end above it while it is open (play3: the open list lay over claude 1's prompt line
 * and its Working and Shout row). 0 while it is closed.
 */
function useListPx(open: boolean, onList?: (px: number) => void) {
  const scale = useStageScale()
  const ref = useRef<HTMLDivElement>(null)
  const was = useRef(0)
  useLayoutEffect(() => {
    const px = open && ref.current ? Math.ceil(ref.current.getBoundingClientRect().height / scale) + 6 : 0
    if (px === was.current) return
    was.current = px
    onList?.(px)
  })
  useEffect(() => () => onList?.(0), [])
  return ref
}

/** Any text in the row cut short: a tag, or words in it, narrower than what they hold. */
const cutIn = (row: HTMLElement): boolean =>
  [...row.querySelectorAll<HTMLElement>('.sm-edge-tag, .sm-edge-tag *')].some(
    (el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible',
  )

/**
 * Whether the row folds (verify-desk-w3e-r2: with two sponsor deals and the guest meter in a six-column frame, the
 * guest's tag was cut to "P" and a deal to "KeyKrush Keyboards · A termi…"): measured as drawn, it folds as soon as any
 * tag's words would be cut, and stays folded until the tags or the frame's width change (`key`), so it does not flicker
 * as a deal's numbers tick. The open list closes on a press elsewhere or Escape.
 */
function useFold(key: string) {
  const ref = useRef<HTMLDivElement>(null)
  const [st, setSt] = useState({ key, folded: false, open: false })
  const now = st.key === key ? st : { key, folded: false, open: false }
  useLayoutEffect(() => {
    if (now !== st) setSt(now)
    else if (!st.folded && ref.current && cutIn(ref.current)) setSt({ key, folded: true, open: false })
  })
  useEffect(() => {
    if (!now.open) return
    const close = (): void => setSt((x) => ({ ...x, open: false }))
    const press = (e: PointerEvent): void => {
      if (!ref.current?.contains(e.target as Node)) close()
    }
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      e.preventDefault()
      close()
    }
    window.addEventListener('pointerdown', press, true)
    window.addEventListener('keydown', esc, true)
    return () => {
      window.removeEventListener('pointerdown', press, true)
      window.removeEventListener('keydown', esc, true)
    }
  }, [now.open])
  const toggle = (): void => setSt((x) => ({ ...x, open: !x.open }))
  return { ref, folded: now.folded, open: now.open, toggle }
}

/**
 * The folded row: how many deals, the soonest clock among them, and the guest meter, as one tag that opens the list of
 * them (`short`: only how many, `count`). It glows while an ad read waits for its button, which is in the list.
 */
function FoldTag(p: { s: GameState; deals: Deal[]; count: number; short: boolean; open: boolean; onClick: () => void }) {
  const { s, deals, open, onClick } = p
  const now = s.clock.sec
  const clocks = deals.flatMap((d) =>
    d.kind === 'adRead' && !d.reading ? [d.due - now] : d.kind === 'onAir' && d.run === 0 ? [d.startBy - now] : [],
  )
  const waits = deals.some((d) => d.kind === 'adRead' && !d.reading)
  const meter = meterShown(s) && inviteShows(s)?.as !== 'strip'
  const parts = [
    ...(deals.length > 0 ? [`${deals.length} ${deals.length === 1 ? 'deal' : 'deals'}`] : []),
    ...(clocks.length > 0 ? [fmtTimer(Math.max(0, Math.min(...clocks)))] : []),
    ...(meter ? [`${VISIT_TEXT.meter} ${Math.floor(s.guests.meter)}%`] : []),
  ]
  return (
    <button
      className={`sm-edge-tag fold${waits ? ' hot' : ''}${open ? ' open' : ''}`}
      onClick={onClick}
      aria-expanded={open}
      data-tags-fold
    >
      {/* Beside an ad read being talked, whose tag keeps its width, it is only how many more there are. */}
      <span title={p.short ? parts.join(' · ') : undefined}>{p.short ? `+${p.count}` : parts.join(' · ')}</span>
      <i className="chev" aria-hidden="true" />
    </button>
  )
}

/** Seconds left on the guest's email. */
function inviteLeft(s: GameState): number {
  const m = waitingInvite(s)
  const left = m ? timeLeft(s, m) : 0
  return left === 'tomorrow' ? 0 : left
}

/**
 * The call's height and Gacha Gamblor's header as drawn, in stage pixels (geometry.Drawn): the column docks under the
 * logo as it is drawn, not under the largest logo there could be (verify-desk-w3e-r1: with code in the frame's bottom
 * half and Gacha Gamblor in its top half, the call's countdown pill sat on the logo's "Gacha"). The call's height is the
 * tallest of this visit, so the column moves at most once, when the first line opens; a folded line's replies, open
 * while the pointer is on them, do not count.
 */
function useDrawn(onCall: boolean): Drawn {
  const scale = useStageScale()
  const [drawn, setDrawn] = useState<Drawn>({})
  const ref = useRef(drawn)
  useLayoutEffect(() => {
    const root = document.querySelector('.sm-desk')?.getBoundingClientRect()
    if (!root) return
    const call = document.querySelector('[data-call-layer] .sm-call')?.getBoundingClientRect()
    const opened = document.querySelector('[data-call-layer] .sm-call-line.folded .replies')?.getBoundingClientRect()
    const logo = document.querySelector('[data-pane="gacha"] .gg-head')?.getBoundingClientRect()
    const was = ref.current
    const tall = (call?.height ?? 0) - (opened?.height ?? 0)
    const callPx = onCall ? Math.max(was.callPx ?? 0, Math.round(tall / scale)) || undefined : undefined
    const gacha = logo && logo.height > 0 ? Math.round((logo.bottom - root.top) / scale) : undefined
    if (callPx === was.callPx && gacha === was.headers?.gacha) return
    setDrawn((ref.current = { ...(callPx ? { callPx } : {}), ...(gacha !== undefined ? { headers: { gacha } } : {}) }))
  })
  return drawn
}

export function CallLayer(p: { s: GameState; onStrip?: (px: number) => void; onList?: (px: number) => void }) {
  const { s, onStrip } = p
  useMailToasts()
  const alerts = useStreamAlerts()
  const f = rectPx(s.desk.frame)
  const bye = farewell(s)
  const strip = callInStrip(s)
  const stripRef = useStripPx(strip, onStrip)
  // In the strip the call is not the column's: the column holds the stream's alerts alone.
  const inCol = (s.guests.visit !== null || bye !== null) && !strip
  const drawn = useDrawn(inCol)
  const col = edgeColumn(s.desk, inCol, drawn)
  const line = s.guests.visit ? openLine(s) : null
  const folded = line !== null && (strip || foldsOver(s.desk, col))
  const callPx = !inCol ? 0 : s.guests.visit ? (line ? (folded ? CALL_PX.fold : CALL_PX.line) : CALL_PX.tile) : CALL_PX.bye
  const beside = alertsBeside(s.desk, col, callPx, drawn.headers)
  const call = s.guests.visit ? <OnCall s={s} folded={folded} /> : bye && <Farewell bye={bye} />
  return (
    <div className="sm-call-layer" style={{ left: f.x, top: f.y, width: f.width, height: f.height }} data-call-layer>
      {/* The overlay column: the guest's call, then the stream's alerts, docked down one side edge of the frame. */}
      <div
        className={`sm-edge-col ${col.side}`}
        style={{ left: col.x - f.x, top: col.y - f.y, width: col.width, maxHeight: col.height }}
        data-edge-col={col.side}
      >
        {inCol && call}
        {!beside && <StreamAlerts alerts={alerts} />}
      </div>
      {strip && (
        // The lower third: along the frame's bottom edge, above its tags, the frame's width.
        <div
          className="sm-call-strip"
          ref={stripRef}
          style={{ left: 8, right: 8, bottom: 8 + (edgeTagsShown(s) ? TAGS_PX : 0), minHeight: CALL_PX.strip }}
          data-call-strip
        >
          {call}
        </div>
      )}
      {beside && (
        <div
          // Against the frame's edge nearer them: down the other edge they keep to it.
          className={`sm-edge-col ${beside.x + beside.width / 2 < f.x + f.width / 2 ? 'left' : 'right'}`}
          style={{ left: beside.x - f.x, top: beside.y - f.y, width: beside.width }}
          data-alerts-beside
        >
          <StreamAlerts alerts={alerts} />
        </div>
      )}
      <EdgeTags s={s} onList={p.onList} />
      <InviteCard s={s} frame={f} />
    </div>
  )
}
