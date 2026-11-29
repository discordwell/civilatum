// Liaison Messenger: chat pings. The ping in front gets the countdown and three quick replies on 1-3; others
// wait in a strip above it and can be brought forward with a click. Replies never say which one is good.
import type { CSSProperties } from 'react'
import type { GameState, Ping } from '../../sim/types'
import { Choice, CountdownRing, GovWindow, Kbd, cx, fmtTimer } from '../kit'
import { CHAT_APP, CONTACTS } from './copy'
import { latestPop } from './memory'
import type { WorkMemory } from './memory'
import { awayLabel, initials } from './model'
import type { Next } from './model'
import { PopTag } from './PopTag'
import './Messenger.css'

interface MessengerProps {
  s: GameState
  front: Ping | null
  memory: WorkMemory
  next: Next
  onAnswer: (pingId: string, reply: number) => void
  onFocus: (pingId: string | null) => void
  away: boolean
  raised: boolean
}

export function Messenger({ s, front, memory, next, onAnswer, onFocus, away, raised }: MessengerProps) {
  const chosen = memory.chosen
  const pop = latestPop(memory.pops, 'ping:') // the reply you just sent, even when the next ping is already in front
  const open = s.work.pings.filter((p) => p.state === 'open')
  // The waiting pings that run out first are the ones worth seeing; the rest fold into a count.
  const waiting = open.filter((p) => p !== front).sort((a, b) => a.timeLeft - b.timeLeft)
  const shownWaiting = waiting.slice(0, 2)
  const resolved = s.work.pings.filter((p) => p.state !== 'open')
  // With nothing open, the last answered ping stays on screen with its result until it leaves.
  const shown = front ?? resolved[0] ?? null
  const lastWord = front ? resolved[0] : undefined
  const hurry = (p: Ping) => (next?.key === `ping:${p.id}` ? next.hurry : null)
  const frontHurry = front ? hurry(front) : null
  // The window rings red in the ping's last quarter, or sooner when it is the next thing that will hurt you.
  const ringing = front ? front.timeLeft / Math.max(0.01, front.timeTotal) <= 0.25 || (frontHurry ?? 0) >= 0.4 : false

  return (
    <GovWindow
      className={cx('wm', raised && 'wd-raised', front && 'wm-ping')}
      title={
        <span className="wm-title">
          {CHAT_APP}
          {open.length > 0 && <span className="wm-unread">{open.length} new</span>}
          <span className={cx('wm-me', away && 'wm-me-away')}>
            <i aria-hidden="true" />
            {away ? `Away ${awayLabel(s.work.awaySec)}` : 'Active'}
          </span>
        </span>
      }
      ring={front ? (ringing ? 'alarm' : 'warn') : undefined}
      bodyClassName="wm-body"
    >
      {(waiting.length > 0 || lastWord) && (
        <div className="wm-strip">
          {lastWord && <Receipt p={lastWord} chosen={chosen.get(lastWord.id)} />}
          {shownWaiting.map((p) => (
            <button key={p.id} type="button" className={cx('wm-wait', hurry(p) !== null && 'w-next')} style={{ ['--hurry' as string]: hurry(p) ?? 0 } as CSSProperties} onMouseDown={(e) => e.preventDefault()} onClick={() => onFocus(p.id)} title={`${p.fromName}: ${p.text}`}>
              <span className="wm-mini">{initials(p.fromName)}</span>
              <span className="wm-wait-name">{p.fromName}</span>
              <b className={cx('wm-wait-t', p.timeLeft / Math.max(0.01, p.timeTotal) <= 0.25 && 'wm-wait-hot')}>{fmtTimer(p.timeLeft)}</b>
            </button>
          ))}
          {waiting.length > shownWaiting.length && <span className="wm-more">+{waiting.length - shownWaiting.length}</span>}
        </div>
      )}
      {shown ? <Conversation key={shown.id} p={shown} chosen={chosen.get(shown.id)} onAnswer={onAnswer} /> : <Idle away={away} s={s} />}
      {pop && <PopTag key={pop.at} pop={pop} now={s.clock.elapsedSec} className="wm-pop" />}
    </GovWindow>
  )
}

interface ConversationProps {
  p: Ping
  chosen: number | undefined
  onAnswer: (pingId: string, reply: number) => void
}

function Conversation({ p, chosen, onAnswer }: ConversationProps) {
  const isOpen = p.state === 'open'
  return (
    <div className={cx('wm-convo', !isOpen && `wm-res wm-${p.state}`)}>
      <div className="wm-head">
        <span className="wm-avatar">{initials(p.fromName)}</span>
        <span className="wm-who">
          <b>{p.fromName}</b>
          <small>{p.fromRole}</small>
        </span>
        {isOpen ? <CountdownRing timeLeft={p.timeLeft} timeTotal={p.timeTotal} /> : <span className="wm-verdict">{verdict(p, chosen)}</span>}
      </div>
      <div className="wm-msgs">
        <p>{p.text}</p>
        {!isOpen && chosen !== undefined && p.replies[chosen] && <p className="wm-mine">{p.replies[chosen]!.text}</p>}
      </div>
      <div className="wm-replies">
        {p.replies.map((r, i) => (
          <Choice
            key={i}
            k={isOpen && i < 9 ? String(i + 1) : undefined}
            label={r.text}
            disabled={!isOpen}
            mark={!isOpen && chosen === i ? (p.state === 'done' ? 'right' : 'wrong') : undefined}
            onClick={() => isOpen && onAnswer(p.id, i)}
          />
        ))}
      </div>
    </div>
  )
}

function verdict(p: Ping, chosen: number | undefined): string {
  if (p.state === 'missed') return 'Left on read'
  if (p.state === 'wrong') return 'Seen. Typing… stopped.'
  return chosen === undefined ? 'Auto-replied' : 'Seen ✓'
}

/** One line about the ping you just dealt with, while the next one is already in front. */
function Receipt({ p, chosen }: { p: Ping; chosen: number | undefined }) {
  const text =
    p.state === 'missed'
      ? `You left ${p.fromName} on read`
      : p.state === 'wrong'
        ? `${p.fromName} did not love that`
        : chosen === undefined
          ? `Auto-reply answered ${p.fromName}`
          : `${p.fromName}: seen`
  return <span className={`wm-receipt wm-r-${p.state}`}>{text}</span>
}

function Idle({ away, s }: { away: boolean; s: GameState }) {
  return (
    <div className="wm-idle">
      <div className="wm-idle-head">
        <b>No new messages</b>
        <span>
          Replies go on <Kbd k="1" size="sm" /> <Kbd k="2" size="sm" /> <Kbd k="3" size="sm" />
        </span>
      </div>
      <ul className="wm-contacts">
        <li className={away ? 'wm-c-away' : 'wm-c-on'}>
          <i />
          <b>You</b>
          <span>{away ? `Away for ${awayLabel(s.work.awaySec)}. People notice.` : s.mods.autoPresence ? 'Active (the mouse is jiggling itself)' : 'Active'}</span>
        </li>
        {CONTACTS.map((c) => (
          <li key={c.name} className={`wm-c-${c.tone}`}>
            <i />
            <b>{c.name}</b>
            <span>{c.status}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
