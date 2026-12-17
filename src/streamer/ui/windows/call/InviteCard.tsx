// The guest's email as a card over the window that has the keys, for as long as it waits (play-w3d defect 10): who
// wants to come, the seconds left, and Accept and Not now with their keys, which work from any window. Private, like
// the toasts: the stream does not see it. The inbox's own card stands in for it while the inbox shows that email.
import { GUESTS, INBOX_TEXT, MAIL_BY_ID } from '../../../content/mail'
import { rectPx, windowOf } from '../../../sim/systems/desk'
import { timeLeft } from '../../../sim/systems/inbox'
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
  const clear: Box[] = [alertsBox(d.frame)]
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

/** The card, placed inside the call layer, whose box is the frame's (`frame`). */
export function InviteCard({ s, frame }: { s: GameState; frame: Box }) {
  const m = waitingInvite(s)
  if (!m) return null
  // The inbox shows this email with its own Accept and Not now.
  if (s.desk.focus === 'inbox' && s.inbox.open === m.id) return null
  const d = MAIL_BY_ID[m.def]!
  const g = GUESTS[d.guest!]
  const t = timeLeft(s, m)
  const left = t === 'tomorrow' ? CLOCK_SEC : t
  const at = inviteSpot(s)
  const answer = (yes: boolean) => () => {
    for (const a of answerInvite(getState(), yes) ?? []) act(a)
  }
  const label = (verb: 'accept' | 'archive'): string => d.choices.find((c) => c.verb === verb)!.label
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
