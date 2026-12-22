// Slacker: the work laptop's chat app. (user, 2026-11-30) "Office messages should be more noticeable. Maybe like a
// second tab, 'Slacker' (slack reference) that you have to switch to." It takes the mail app's place when you switch
// to it (Tab, or its taskbar button). Each waiting ping is a direct message with its own clock; the one in front gets
// three to five suggested replies on the digits. From the mail app you cannot answer: its dock in the corner (SlackerDock) shows the
// unread count and a brief preview of each new message, and its taskbar button carries the badge.
// The look nods to a well-known team chat app (a dark sidebar of channels and DMs, a white message pane, a composer)
// without its logo, colours or name: the mark is a hammock, the sidebar agency green.
import type { CSSProperties, ReactNode } from 'react'
import type { Email, GameState, Ping } from '../../sim/types'
import { fmtClock } from '../../sim/util'
import { CountdownRing, Kbd, cx, fmtTimer } from '../kit'
import { CHAT_APP, CONTACTS, SLACKER } from './copy'
import { latestPop } from './memory'
import type { WorkMemory } from './memory'
import { arrivedAt, awayLabel, dueAt, initials } from './model'
import type { Next } from './model'
import { PopTag } from './PopTag'
import './Slacker.css'

/** How long a new message's preview shows in the dock while mail is in front, in seconds of play. */
export const PREVIEW_SEC = 5

/** Slacker's mark: a hammock between two posts. */
export function Hammock({ size = 18 }: { size?: number }) {
  return (
    <svg className="sk-mark" width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3.5 3v14M16.5 3v14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M3.5 6.5Q10 15.5 16.5 6.5" fill="none" stroke="var(--sk-accent)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  )
}

const hurryOf = (next: Next, p: Ping): number | null => (next?.key === `ping:${p.id}` ? next.hurry : null)
const hot = (p: Ping): boolean => p.timeLeft / Math.max(0.01, p.timeTotal) <= 0.25

interface SlackerProps {
  s: GameState
  front: Ping | null
  queue: readonly Ping[] // open pings, the one that runs out first on top
  memory: WorkMemory
  next: Next
  onAnswer: (pingId: string, reply: number) => void
  onFocus: (pingId: string) => void
  arming: boolean // the conversation in front came up by itself just now: its digits wait (model settled)
  away: boolean
  raised: boolean
  note: string | null // the work laptop's one-line reply (a refused key, a desktop joke), which mail shows in its status bar
}

export function Slacker({ s, front, queue, memory, next, onAnswer, onFocus, arming, away, raised, note }: SlackerProps) {
  const pop = latestPop(memory.pops, 'ping:')
  const resolved = s.work.pings.filter((p) => p.state !== 'open')
  // With nothing open, the last answered ping stays on screen with its result until it leaves.
  const shown = front ?? resolved[0] ?? null
  const lastWord = front ? resolved[0] : undefined
  const channels = SLACKER.channels.filter((c) => c !== 'incident-bridge' || s.incident.active)
  return (
    <section className={cx('sk', raised && 'wd-raised')} aria-label={CHAT_APP} data-app="chat">
      <header className="sk-bar">
        <Hammock />
        <b className="sk-name">{CHAT_APP}</b>
        <span className="sk-search">{SLACKER.search}</span>
        <span className={cx('sk-me', away && 'sk-me-away')}>
          <i aria-hidden="true" />
          {away ? `Away ${awayLabel(s.work.awaySec)}` : 'Active'}
        </span>
      </header>
      <div className="sk-body">
        <nav className="sk-side" aria-label="Conversations">
          <div className="sk-ws">
            <b>{SLACKER.workspace}</b>
            <small>{SLACKER.plan}</small>
          </div>
          <div className="sk-group">Channels</div>
          {channels.map((c) => (
            <div key={c} className="sk-chan">
              <span aria-hidden="true">#</span>
              {c}
            </div>
          ))}
          <div className="sk-group">Direct messages</div>
          {queue.map((p) => {
            const h = hurryOf(next, p)
            return (
              <button
                key={p.id}
                type="button"
                className={cx('sk-dm', 'sk-dm-unread', p.id === front?.id && 'sk-dm-cur', h !== null && 'w-next')}
                style={{ ['--hurry' as string]: h ?? 0 } as CSSProperties}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onFocus(p.id)}
                tabIndex={-1}
              >
                <i className="sk-dot" aria-hidden="true" />
                <span className="sk-dm-name">{p.fromName}</span>
                <b className={cx('sk-dm-t', hot(p) && 'sk-dm-hot')}>{fmtTimer(p.timeLeft)}</b>
                <span className="sk-badge">1</span>
              </button>
            )
          })}
          {CONTACTS.map((c) => (
            <div key={c.name} className={`sk-dm sk-dm-idle sk-tone-${c.tone}`} title={c.status}>
              <i className="sk-dot" aria-hidden="true" />
              <span className="sk-dm-name">{c.name}</span>
            </div>
          ))}
        </nav>
        <main className="sk-main">
          {lastWord && <Receipt p={lastWord} chosen={memory.chosen.get(lastWord.id)} />}
          {shown ? <Conversation key={shown.id} s={s} p={shown} chosen={memory.chosen.get(shown.id)} arming={arming} onAnswer={onAnswer} /> : <CaughtUp />}
          {pop && <PopTag key={pop.at} pop={pop} now={s.clock.elapsedSec} className="sk-pop" />}
          {note && (
            <div key={note} className="sk-note" role="status">
              <Hammock size={14} />
              <b>{SLACKER.bot}</b>
              <span>{note}</span>
              <small>{SLACKER.onlyYou}</small>
            </div>
          )}
        </main>
      </div>
    </section>
  )
}

function Conversation({ s, p, chosen, arming, onAnswer }: { s: GameState; p: Ping; chosen: number | undefined; arming: boolean; onAnswer: (pingId: string, reply: number) => void }) {
  const isOpen = p.state === 'open'
  const sent = !isOpen && chosen !== undefined ? p.replies[chosen] : undefined
  return (
    <div className={cx('sk-convo', !isOpen && `sk-res sk-${p.state}`)}>
      <div className="sk-head">
        <b>{p.fromName}</b>
        <small>{p.fromRole}</small>
        {isOpen ? <CountdownRing world="gov" timeLeft={p.timeLeft} timeTotal={p.timeTotal} size={42} /> : <span className={cx('sk-verdict', chosen !== undefined && p.replies[chosen]?.grade === 'fine' && 'sk-shrug')}>{verdict(p, chosen)}</span>}
      </div>
      <div className="sk-msgs">
        <Message who={p.fromName} at={fmtClock(arrivedAt(s.clock.minute, isOpen ? p.timeLeft : 0, isOpen ? p.timeTotal : 0))}>
          {p.text}
        </Message>
        {sent && (
          <Message who="You" mine>
            {sent.text}
          </Message>
        )}
      </div>
      <div className={cx('sk-replies', arming && 'is-arming')}>
        <span className="sk-sugg">{SLACKER.suggested}</span>
        {p.replies.map((r, i) => (
          <button
            key={i}
            type="button"
            className={cx('sk-reply', !isOpen && chosen === i && `sk-reply-${r.grade}`)}
            disabled={!isOpen}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => isOpen && onAnswer(p.id, i)}
            tabIndex={-1}
          >
            {isOpen && <Kbd k={String(i + 1)} size="sm" />}
            <span>{r.text}</span>
          </button>
        ))}
      </div>
      <div className="sk-composer" aria-hidden="true">
        Message {p.fromName}
        <span>{SLACKER.composer}</span>
      </div>
    </div>
  )
}

function Message({ who, at, mine, children }: { who: string; at?: string; mine?: boolean; children: ReactNode }) {
  return (
    <div className={cx('sk-msg', mine && 'sk-mine')}>
      <span className="sk-av">{mine ? 'ME' : initials(who)}</span>
      <div>
        <b>{who}</b>
        {at && <time>{at}</time>}
        <p>{children}</p>
      </div>
    </div>
  )
}

function verdict(p: Ping, chosen: number | undefined): string {
  if (p.state === 'missed') return 'Left on read'
  if (p.state === 'wrong') return 'Seen. Typing… stopped.'
  if (chosen === undefined) return 'Auto-replied'
  return p.replies[chosen]?.grade === 'fine' ? 'Reacted with a shrug' : 'Seen ✓'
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
          : p.replies[chosen]?.grade === 'fine'
            ? `${p.fromName} reacted with a shrug`
            : `${p.fromName}: seen`
  return <span className={`sk-receipt sk-r-${p.state}`}>{text}</span>
}

function CaughtUp() {
  return (
    <div className="sk-empty">
      <Hammock size={44} />
      <b>{SLACKER.caughtUp}</b>
      <span>{SLACKER.caughtUpSub}</span>
    </div>
  )
}

// ---------- the dock: the other app, in the desktop's corner ----------

/**
 * (user, 2026-11-30) "Office messages should be more noticeable." With mail in front, Slacker's corner of the desktop:
 * the unread count, a brief preview of a message that just arrived (PREVIEW_SEC), and who is waiting with how long.
 * A click opens Slacker on that conversation; Tab opens it on the most pressing one. You cannot answer from here.
 */
export function SlackerDock({ queue, preview, next, onOpen }: { queue: readonly Ping[]; preview: Ping | null; next: Next; onOpen: (pingId: string | null) => void }) {
  const waiting = queue.filter((p) => p !== preview)
  const shownWaiting = waiting.slice(0, preview ? 1 : 3)
  const urgent = queue.some((p) => hot(p) || (hurryOf(next, p) ?? 0) >= 0.4)
  return (
    <section className={cx('sk-dock', queue.length > 0 && 'sk-dock-unread', urgent && 'sk-dock-hot')} aria-label={`${CHAT_APP}: ${queue.length} unread`}>
      <button type="button" className="sk-dock-bar" onMouseDown={(e) => e.preventDefault()} onClick={() => onOpen(null)} tabIndex={-1}>
        <Hammock size={15} />
        <b>{CHAT_APP}</b>
        {queue.length > 0 ? <span className="sk-badge">{queue.length}</span> : <small>No new messages</small>}
        <span className="sk-dock-key">
          <Kbd k="Tab" size="sm" />
        </span>
      </button>
      {preview && (
        <button key={preview.id} type="button" className="sk-toast" onMouseDown={(e) => e.preventDefault()} onClick={() => onOpen(preview.id)} tabIndex={-1}>
          <span className="sk-av">{initials(preview.fromName)}</span>
          <span className="sk-toast-body">
            <b>{preview.fromName}</b>
            <span className="sk-toast-text">{preview.text}</span>
          </span>
          <b className={cx('sk-dm-t', hot(preview) && 'sk-dm-hot')}>{fmtTimer(preview.timeLeft)}</b>
        </button>
      )}
      {shownWaiting.map((p) => (
        <button key={p.id} type="button" className={cx('sk-dock-row', hurryOf(next, p) !== null && 'w-next')} style={{ ['--hurry' as string]: hurryOf(next, p) ?? 0 } as CSSProperties} onMouseDown={(e) => e.preventDefault()} onClick={() => onOpen(p.id)} tabIndex={-1}>
          <i className="sk-dot" aria-hidden="true" />
          <span className="sk-dm-name">{p.fromName}</span>
          <b className={cx('sk-dm-t', hot(p) && 'sk-dm-hot')}>{fmtTimer(p.timeLeft)}</b>
        </button>
      ))}
      {waiting.length > shownWaiting.length && <span className="sk-dock-more">+{waiting.length - shownWaiting.length} more</span>}
    </section>
  )
}

/** With Slacker in front, the mail app's corner: how much mail waits and when the next is due. Tab or a click goes back. */
export function MailDock({ s, open, onOpen }: { s: GameState; open: readonly Email[]; onOpen: () => void }) {
  const first = open.reduce<Email | null>((a, e) => (a === null || e.timeLeft < a.timeLeft ? e : a), null)
  return (
    <section className={cx('sk-dock', 'sk-maildock')} aria-label={`Correspondence: ${open.length} open`}>
      <button type="button" className="sk-dock-bar" onMouseDown={(e) => e.preventDefault()} onClick={onOpen} tabIndex={-1}>
        <b>Correspondence</b>
        {open.length > 0 ? <span className="sk-count">{open.length} open</span> : <small>Inbox zero</small>}
        <span className="sk-dock-key">
          <Kbd k="Tab" size="sm" />
        </span>
      </button>
      {first && (
        <button type="button" className="sk-dock-row" onMouseDown={(e) => e.preventDefault()} onClick={onOpen} tabIndex={-1}>
          <span className="sk-dm-name">{first.subject}</span>
          <b className="sk-dm-t">Due {fmtClock(dueAt(s.clock.minute, first.timeLeft))}</b>
        </button>
      )}
    </section>
  )
}
