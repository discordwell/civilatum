// The guest's email as a card over the window that has the keys (play-w3d defect 10): who wants to come, the seconds
// left, and Accept and Not now with their keys, which work from any window. Private, like the toasts: the stream does
// not see it. After its first seconds it folds into a slim strip on the frame's bottom edge, where the guest meter's
// tag was (verify-keysplay-w3e-r3: for up to 60 s the card lay over the top-left readout of the game being played,
// the build's distance and timer, Deadwatch's score). The inbox's own card stands in for both while the inbox shows
// that email.
import { GUESTS, INBOX_TEXT, MAIL_BY_ID } from '../../../content/mail'
import { rectPx, windowOf } from '../../../sim/systems/desk'
import { timeLeft } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { alertsBox } from '../../desk/Frame'
import { BAR_PX, meets } from '../../desk/geometry'
import { fmtTimer } from '../../format'
import { act, getState } from '../../store'
import { answerInvite, waitingInvite } from './invite'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

/** The invite's own clock (content/mail.ts inviteOf, dueSec): the ring is full at this. */
const CLOCK_SEC = 60
const WIDTH = 304
const MIN_W = 248
const HEIGHT = 108
const GAP = 8
const DESK_W = 1440

type Box = { x: number; y: number; width: number; height: number }

/** Seconds the whole card shows over the window being played before it folds into the strip. */
export const CARD_SEC = 5

/**
 * How the waiting guest's email shows now: the card over the focused window for its first seconds, then the strip on
 * the frame's bottom edge; neither while the inbox shows it with its own buttons, or when none waits.
 */
export function inviteShows(s: GameState): { mail: Mail; as: 'card' | 'strip' } | null {
  const m = waitingInvite(s)
  if (!m || (s.desk.focus === 'inbox' && s.inbox.open === m.id)) return null
  return { mail: m, as: s.clock.sec - Math.max(0, m.at) < CARD_SEC ? 'card' : 'strip' }
}

/** The email's seconds left, and its two answers as the inbox's own buttons would take them. */
function answering(s: GameState, m: Mail) {
  const d = MAIL_BY_ID[m.def]!
  const t = timeLeft(s, m)
  const answer = (yes: boolean) => () => {
    for (const a of answerInvite(getState(), yes) ?? []) act(a)
  }
  const label = (verb: 'accept' | 'archive'): string => d.choices.find((c) => c.verb === verb)!.label
  return { d, g: GUESTS[d.guest!], left: t === 'tomorrow' ? CLOCK_SEC : t, answer, label }
}

/**
 * Where the card goes, in the desk's pixels: across the top of the focused window under its title bar, clear of the
 * facecam and of the stream's alerts (to the left of each, else to its right, else under it when the window is too
 * narrow beside it). With no window focused, the frame's.
 */
export function inviteSpot(s: GameState): { x: number; y: number; width: number } {
  const d = s.desk
  const w = windowOf(d, d.focus)
  const box = w && !w.minimized ? rectPx(w.rect) : rectPx(d.frame)
  let left = box.x + GAP
  let right = box.x + box.width - GAP
  let y = box.y + BAR_PX + GAP
  const face = windowOf(d, 'facecam')
  const clear: Box[] = [alertsBox(d)]
  if (face && !face.minimized && face !== w) clear.unshift(rectPx(face.rect))
  for (const f of clear) {
    if (!meets({ x: left, y, width: right - left, height: HEIGHT }, f)) continue
    if (f.x - GAP - left >= MIN_W) right = f.x - GAP
    else if (right - (f.x + f.width + GAP) >= MIN_W) left = f.x + f.width + GAP
    else y = f.y + f.height + GAP
  }
  const width = Math.max(MIN_W, Math.min(WIDTH, right - left))
  const x = Math.max(GAP, Math.min(DESK_W - GAP - width, left + (right - left - width) / 2))
  return { x: Math.round(x), y: Math.round(y), width }
}

/** The card, placed inside the call layer, whose box is the frame's (`frame`), for its first seconds. */
export function InviteCard({ s, frame }: { s: GameState; frame: Box }) {
  const shows = inviteShows(s)
  if (shows?.as !== 'card') return null
  return <Card s={s} m={shows.mail} frame={frame} />
}

function Card({ s, m, frame }: { s: GameState; m: Mail; frame: Box }) {
  const { d, g, left, answer, label } = answering(s, m)
  const at = inviteSpot(s)
  return (
    <div
      className="sm-invite"
      style={{ left: at.x - frame.x, top: at.y - frame.y, width: at.width, ['--ring' as string]: g.color }}
      data-invite={m.def}
      // A click here never takes the keys from the game being played.
      onMouseDown={(e) => e.preventDefault()}
    >
      <div className="top">
        <span className="av">{g.id[0]!.toUpperCase()}</span>
        <span className="what">
          <b>{g.id}</b>
          <span>{d.subject}</span>
          <small>{INBOX_TEXT.grantCard.title}</small>
        </span>
        <span className={`left${left < 15 ? ' late' : ''}`}>{fmtTimer(left)}</span>
      </div>
      <i className="clock" style={{ ['--f' as string]: Math.max(0, Math.min(1, left / CLOCK_SEC)).toFixed(3) }} />
      <div className="acts">
        <button className="yes" onClick={answer(true)}>
          {label('accept')}
          <kbd className="sm-key">{`${ALT}Y`}</kbd>
        </button>
        <button onClick={answer(false)}>
          {label('archive')}
          <kbd className="sm-key">{`${ALT}N`}</kbd>
        </button>
      </div>
    </div>
  )
}

/**
 * The folded card: one tag on the frame's bottom edge, which the windows on air along it end above, so it covers no
 * game's readout. Who, the seconds left, and both answers with their keys. It never gives way to a deal's tag there.
 */
export function InviteStrip({ s }: { s: GameState }) {
  const shows = inviteShows(s)
  if (shows?.as !== 'strip') return null
  const { d, g, left, answer, label } = answering(s, shows.mail)
  return (
    <span
      className={`sm-edge-tag invite${left < 15 ? ' late' : ''}`}
      style={{ ['--ring' as string]: g.color, ['--f' as string]: Math.max(0, Math.min(1, left / CLOCK_SEC)).toFixed(3) }}
      data-invite-strip={shows.mail.def}
      title={d.subject}
      onMouseDown={(e) => e.preventDefault()}
    >
      <span className="av">{g.id[0]!.toUpperCase()}</span>
      <b>{g.id}</b>
      <span className="left">{fmtTimer(left)}</span>
      <button className="yes" onClick={answer(true)}>
        {label('accept')}
        <kbd className="sm-key">{`${ALT}Y`}</kbd>
      </button>
      <button onClick={answer(false)}>
        {label('archive')}
        <kbd className="sm-key">{`${ALT}N`}</kbd>
      </button>
    </span>
  )
}
