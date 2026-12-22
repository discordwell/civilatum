// Correspondence: the inbox, sorted by when each email is due (or newest first). The selected email opens in place
// with its body, a reply field that fills as you mash, and the same two actions on every email: Respond and Archive.
// Check several (a click on their boxes, or Shift with the arrows) to archive them in one go. Resolved mail is
// stamped, then leaves. (user, 2026-11-30) "I should be able to organize my work and email has a few too many
// options. Approve/deny/reply/archive/phish = confusing. Respond or archive."
import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { isHangry } from '../../sim/systems/economy'
import { ACTION_NAME, EMAIL_WANTS, wantedLine } from '../../sim/systems/work'
import type { Email, GameState } from '../../sim/types'
import { SIM_MIN_PER_SEC } from '../../sim/types'
import { fmtClock } from '../../sim/util'
import { Button, DeadlineBar, GovWindow, HoldButton, Kbd, Meter, ToolbarSep, cx, deadlineTone } from '../kit'
import { DONE_STAMP, INBOX_STATUS, MAIL_APP, MAIL_TIP, OLD_MAIL, STAMP_SUB, TOOLBAR_JOKES } from './copy'
import type { WorkMemory } from './memory'
import { EMAIL_ACTIONS, actionEnabled, dueAt, keepsReply, pickBy } from './model'
import type { InboxSort, Next, ReplyView } from './model'
import { PopTag } from './PopTag'
import { inputMode } from '../store'
import { handOn, keyedOn, typedReply, typingRatio, useHands } from '../typing/hands'
import { TypeAhead } from '../typing/TypeAhead'
import { LetterCard } from './Letter'
import './Inbox.css'

interface InboxProps {
  s: GameState
  sorted: Email[]
  selectedId: string | null
  checked: ReadonlySet<string>
  sort: InboxSort
  onSelect: (id: string) => void
  onCheck: (id: string) => void // toggle one email's box
  onClearChecks: () => void
  onSort: () => void
  onType: (e: Email) => void
  onRespond: (e: Email) => void
  onArchive: (ids: string[]) => void
  onAnswer: (e: Email, choice: number) => void // to Congress (Letter.tsx)
  memory: WorkMemory
  reply: ReplyView | null // the selected email's reply field
  mash: number
  enterTo: 'respond' | 'join' | 'callIn' | null
  arming: boolean // the selected email came up by itself just now: Enter and Backspace wait (model settled)
  next: Next
  raised: boolean
  status: string | null
  joke: (text: string) => void
}

/** Minutes left on a deadline, as the bar under an email says it: "42 min left", "1 hr 5 min left", "Overdue". */
export function leftLabel(timeLeftSec: number): string {
  if (timeLeftSec <= 0) return 'Overdue'
  const min = Math.ceil(timeLeftSec * SIM_MIN_PER_SEC)
  if (min < 60) return `${min} min left`
  const h = Math.floor(min / 60)
  return min % 60 === 0 ? `${h} hr left` : `${h} hr ${min % 60} min left`
}

export function Inbox({ s, sorted, selectedId, checked, sort, onSelect, onCheck, onClearChecks, onSort, onType, onRespond, onArchive, onAnswer, memory, reply, mash, enterTo, arming, next, raised, status, joke }: InboxProps) {
  const open = sorted.filter((e) => e.state === 'open')
  const urgent = open.filter((e) => e.timeLeft * SIM_MIN_PER_SEC < 60).length
  const marked = open.filter((e) => checked.has(e.id)).map((e) => e.id)
  const selected = open.find((e) => e.id === selectedId) ?? null
  const listRef = useRef<HTMLDivElement>(null)

  // Keep the selected email in view. Set scrollTop by hand: scrollIntoView would also scroll the stage.
  useLayoutEffect(() => {
    const list = listRef.current
    const row = list?.querySelector<HTMLElement>('[data-sel="1"]')
    if (!list || !row) return
    const top = row.offsetTop - list.offsetTop
    if (top - 20 < list.scrollTop) list.scrollTop = top - 22
    else if (top + row.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = top + row.offsetHeight - list.clientHeight + 4
  }, [selectedId])

  const tool = (label: string, primary?: boolean) => (
    <Button variant={primary ? 'primary' : 'default'} onClick={() => joke(TOOLBAR_JOKES[label] ?? '')}>
      {label}
    </Button>
  )

  return (
    <GovWindow
      className={cx('wi', raised && 'wd-raised', arming && 'is-arming')}
      title={`Inbox (${open.length}) - ${MAIL_APP}`}
      toolbar={
        <>
          {tool('New message', true)}
          <ToolbarSep />
          {tool('Reply all')}
          {tool('Forward')}
          <ToolbarSep />
          {tool('Records hold')}
          <button type="button" className="wi-search" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => joke(TOOLBAR_JOKES.Search!)}>
            Search Inbox (FOIA-discoverable)
          </button>
        </>
      }
      status={
        status ? (
          <span className="wi-statusjoke">{status}</span>
        ) : (
          <>
            <span>Connected</span>
            <span>Items: {Math.round(1904 + s.job.today.handled + s.job.today.fumbled).toLocaleString('en-US')}</span>
            <span title="Your deputy answers mail whose clock runs out. It cannot spot a phish.">
              Deputy answers <b>{s.work.deputyLeft}</b> more today
            </span>
            <span>{pickBy(INBOX_STATUS, String(s.clock.day))}</span>
          </>
        )
      }
      bodyClassName="wi-body"
    >
      <nav className="wi-folders" aria-label="Folders">
        <div className="wi-on">
          Inbox <small>{open.length || ''}</small>
        </div>
        <div>
          Drafts <small>4</small>
        </div>
        <div>Sent</div>
        <div>Deleted</div>
        <div className="wi-grp">Records</div>
        <div>Litigation hold</div>
        <div>
          FOIA pending <small>2</small>
        </div>
        <div>
          Congressional <small>{s.job.heatStage || ''}</small>
        </div>
        <div className="wi-quota">
          Mailbox 97% full
          <i />
        </div>
      </nav>
      <div className="wi-list">
        <div className={cx('wi-head', marked.length > 0 && 'wi-head-checked')}>
          {marked.length > 0 ? (
            <>
              <b>{marked.length} checked</b>
              <Button variant="primary" keyHint={keepsReply(marked, selected, typedOn()) ? undefined : 'Backspace'} onClick={() => onArchive(marked)}>
                Archive {marked.length}
              </Button>
              <button type="button" className="wi-clear" onMouseDown={(e) => e.preventDefault()} onClick={onClearChecks} tabIndex={-1}>
                Clear
              </button>
            </>
          ) : (
            <>
              <b>Inbox</b>
              <span>
                {open.length} open{urgent > 0 ? `, ${urgent} due within the hour` : ''}
              </span>
            </>
          )}
          <span className="wi-sort">
            <button type="button" className="wi-sortby" title="Change the sort" onMouseDown={(e) => e.preventDefault()} onClick={onSort} tabIndex={-1}>
              {sort === 'due' ? 'Due soonest' : 'Newest first'} ▾
            </button>
            <span className="wi-tabhint">
              <Kbd k="ArrowUp" size="sm" />
              <Kbd k="ArrowDown" size="sm" />
            </span>
            {/* Shift with the arrows, not Shift alone: "shift check" read as a key that checks (first-time play-test, round 3) */}
            <span className="wi-tabhint" title="Shift with the arrows checks emails; back the way you came unchecks them">
              <Kbd k="Shift" size="sm" />+<Kbd k="ArrowUp" size="sm" />
              <Kbd k="ArrowDown" size="sm" /> check
            </span>
          </span>
        </div>
        <div className="wi-tip">
          <b>MailTip</b> {MAIL_TIP}
        </div>
        <div className="wi-rows" ref={listRef}>
          {sorted.length === 0 && (
            <div className="wi-empty">
              <b>Inbox zero.</b>
              <span>This has never happened before. Take a screenshot for your performance review.</span>
            </div>
          )}
          {sorted.length > 0 && <div className="wi-group">Due today</div>}
          {sorted.map((e) => (
            <Row
              key={e.id}
              e={e}
              s={s}
              selected={e.id === selectedId}
              checked={checked.has(e.id)}
              unread={!memory.read.has(e.id)}
              memory={memory}
              reply={e.id === selectedId ? reply : null}
              hurry={next?.key === `email:${e.id}` ? next.hurry : null}
              onSelect={onSelect}
              onCheck={onCheck}
              onType={onType}
              onRespond={onRespond}
              onArchive={onArchive}
              onAnswer={onAnswer}
              mash={mash}
              enterTo={enterTo}
              batch={marked.length > 0}
            />
          ))}
          <div className="wi-group">Older</div>
          {OLD_MAIL.map((m) => (
            <article key={m.subject} className="wi-row wi-old" aria-disabled="true">
              <span className="wi-check" aria-hidden="true" />
              <div className="wi-main">
                <div className="wi-l1">
                  <span className="wi-from">{m.from}</span>
                  <span className="wi-when">{m.when}</span>
                </div>
                <div className="wi-subj">{m.subject}</div>
                <div className="wi-l3">
                  <span className="k-deadline-label">{m.due}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </GovWindow>
  )
}

interface RowProps {
  e: Email
  s: GameState
  selected: boolean
  checked: boolean
  unread: boolean
  memory: WorkMemory
  reply: ReplyView | null
  hurry: number | null // set when this email is the next thing that will hurt you
  onSelect: (id: string) => void
  onCheck: (id: string) => void
  onType: (e: Email) => void
  onRespond: (e: Email) => void
  onArchive: (ids: string[]) => void
  onAnswer: (e: Email, choice: number) => void // to Congress (Letter.tsx)
  mash: number
  enterTo: 'respond' | 'join' | 'callIn' | null
  batch: boolean // emails are checked: Backspace archives those, not this one alone
}

function Row({ e, s, selected, checked, unread, memory, reply, hurry, onSelect, onCheck, onType, onRespond, onArchive, onAnswer, mash, enterTo, batch }: RowProps) {
  const isOpen = e.state === 'open'
  const tone = isOpen ? deadlineTone(e.timeLeft, e.timeTotal) : null
  const sel = selected && isOpen
  const used = isOpen && e.timeTotal > 0 ? Math.max(0, Math.min(1, 1 - e.timeLeft / e.timeTotal)) : 0
  // Its turn to land, when it came while you were out (WhileOut.tsx). Kept from the first draw, so nothing lands twice.
  const [lands] = useState(() => (memory.slip && s.clock.elapsedSec - memory.slip.at < 1 ? memory.slip.landing.indexOf(e.id) : -1))
  // A resolved email fades over the last moments of its linger.
  const style = (isOpen ? { ['--urg' as string]: used.toFixed(3), ['--hurry' as string]: hurry ?? 0, ['--land' as string]: Math.max(0, lands) } : { opacity: Math.max(0.15, Math.min(1, e.timeLeft / 0.7)) }) as CSSProperties
  const pop = memory.pops.get(`email:${e.id}`)
  return (
    <article
      className={cx('wi-row', lands >= 0 && 'wi-landing', e.letter && 'wi-letter', tone === 'bad' && 'wi-urgent', tone === 'warn' && 'wi-soon', sel && 'wi-sel', checked && isOpen && 'wi-checked', unread && isOpen && 'wi-unread', !isOpen && `wi-res wi-${e.state}`, hurry !== null && 'w-next')}
      data-email={e.id}
      data-sel={sel ? '1' : undefined}
      style={style}
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={(ev) => {
        if (!isOpen) return
        if (ev.shiftKey) onCheck(e.id) // Shift+click checks it, like Shift with the arrows
        else if (!selected) onSelect(e.id)
      }}
    >
      <span className="wi-flag" />
      <button
        type="button"
        className={cx('wi-check', checked && 'wi-check-on')}
        role="checkbox"
        aria-checked={checked}
        aria-label={`Check "${e.subject}"`}
        disabled={!isOpen}
        tabIndex={-1}
        onMouseDown={(ev) => ev.preventDefault()}
        onClick={(ev) => {
          ev.stopPropagation()
          if (isOpen) onCheck(e.id)
        }}
      />
      <div className="wi-main">
        <div className="wi-l1">
          <span className="wi-from">{e.fromName}</span>
          {e.letter && <span className="wi-congress">Congress</span>}
          {e.urgency === 3 && (
            <span className="wi-imp" title="High importance">
              !
            </span>
          )}
          {isOpen && <span className={cx('wi-when', e.timeLeft <= 0 && 'cong-late')}>{e.timeLeft <= 0 ? 'Late' : `Due ${fmtClock(dueAt(s.clock.minute, e.timeLeft))}`}</span>}
        </div>
        <div className="wi-subj">{e.subject}</div>
        {!isOpen && e.letter?.said && <p className="cong-end">{e.letter.said.text}</p>}
        {sel && e.letter && <LetterCard e={e} s={s} onAnswer={onAnswer} />}
        {sel && !e.letter && (
          <>
            <div className="wi-addr">
              <span className="wi-addr-k">From</span>
              <Address address={e.fromAddress} />
              <span className="wi-cc">to me; cc 14 others</span>
            </div>
            <p className="wi-preview">
              {e.body}
              {e.urgency === 3 && <span> Sent from a government mobile device</span>}
            </p>
          </>
        )}
        {isOpen && (
          <div className="wi-l3">
            <DeadlineBar className="wi-deadline" timeLeft={e.timeLeft} timeTotal={e.timeTotal} label={e.letter && e.timeLeft <= 0 ? 'Late. It costs you until you answer.' : leftLabel(e.timeLeft)} />
          </div>
        )}
        {sel && !e.letter && reply && <Compose s={s} e={e} reply={reply} mash={mash} onType={onType} />}
        {sel && !e.letter && (
          <div className="wi-acts">
            {EMAIL_ACTIONS.map((a) => (
              <Button
                key={a}
                variant={a === 'respond' ? 'primary' : 'default'}
                disabled={!actionEnabled(e, a)}
                keyHint={a === 'respond' ? (enterTo === 'respond' || enterTo === null ? 'Enter' : undefined) : batch || keepsReply([e.id], e, typedOn()) ? undefined : 'Backspace'}
                title={a === 'respond' && !actionEnabled(e, a) ? 'Type the reply first' : undefined}
                onClick={() => (a === 'respond' ? onRespond(e) : onArchive([e.id]))}
              >
                {ACTION_NAME[a]}
              </Button>
            ))}
          </div>
        )}
      </div>
      {!isOpen && !e.letter && <Stamp e={e} />}
      {pop && <PopTag pop={pop} now={s.clock.elapsedSec} className="wi-pop" />}
    </article>
  )
}

/**
 * The sender's address in a monospace face with the domain set apart, the same way on every email: look-alike
 * domains (rn for m, 1 or I for l) are a fair test of reading, and nothing here says which ones are fake.
 */
function Address({ address }: { address: string }) {
  const at = address.lastIndexOf('@')
  return (
    <code className="wi-mono" title={address}>
      {at >= 0 ? (
        <>
          <span className="wi-user">{address.slice(0, at + 1)}</span>
          <b className="wi-domain">{address.slice(at + 1)}</b>
        </>
      ) : (
        address
      )}
    </code>
  )
}

/** Type mode: the email last typed on, whose reply Backspace keeps (model keepsReply). */
const typedOn = (): string | null => (inputMode() === 'type' ? keyedOn('work') : null)

/**
 * The reply field. Mashing fills it with the reply as you go. Typing the words (user, 2026-11-30: "type the words
 * instead of keyboard mashing"), the whole reply is there to type, its next letter boxed, and there is no hold button.
 */
function Compose({ s, e, reply: r, mash, onType }: { s: GameState; e: Email; reply: ReplyView; mash: number; onType: (e: Email) => void }) {
  useHands()
  const words = inputMode() === 'type'
  const ahead = words ? typedReply(e) : null
  const hand = ahead ? handOn('work', e.id, ahead.at) : null
  return (
    <div className="wi-compose">
      <div className={cx('wi-field', r.started && 'wi-typing', r.complete && 'wi-complete')}>
        <span className="wi-to">
          To: {e.fromName}
          <span className="wi-mash" key={mash} aria-hidden="true" />
        </span>
        <p className="wi-text">
          {r.started ? r.typed : null}
          {!r.complete && !words && <i className="wi-caret" />}
          {!r.started && !words && <span className="wi-ph">Mash any keys to write your reply</span>}
          {ahead && hand && !r.complete && <TypeAhead className="wi-ahead" text={ahead.text} at={ahead.at} credit={hand.credit} ratio={typingRatio(s, 'work')} mark={hand.mark} fog={isHangry(s)} />}
          {r.complete && <span className="wi-ready">Ready to send</span>}
        </p>
        {r.started && <Meter className="wi-progress" value={r.share} size="sm" tone={r.complete ? 'good' : 'info'} label="Reply written" />}
      </div>
      {!words && (
        <HoldButton className="wi-hold" onFire={() => onType(e)} rate={8} title="Hold to type with the mouse">
          Hold to type
        </HoldButton>
      )}
    </div>
  )
}

/** The rubber stamp on a resolved email: what was done to it, and by whom. */
function Stamp({ e }: { e: Email }) {
  const h = e.handled
  let word: string
  let sub: string
  let tone: 'good' | 'bad' | 'missed' | 'info'
  if (e.state === 'missed' || !h) {
    word = 'Missed'
    sub = pickBy(STAMP_SUB.missed, e.id)
    tone = 'missed'
  } else if (e.kind === 'phish' && h.action === 'respond') {
    word = h.by === 'deputy' ? 'Deputy clicked it' : 'You clicked it'
    sub = pickBy(STAMP_SUB.phish, e.id)
    tone = 'bad'
  } else if (e.state === 'wrong') {
    word = 'Wrong call'
    sub = wantedLine(e.kind)
    tone = 'bad'
  } else if (h.by === 'auto') {
    word = 'Auto-replied'
    sub = pickBy(STAMP_SUB.done, e.id)
    tone = 'good'
  } else if (h.by === 'deputy') {
    word = 'Deputy answered'
    sub = pickBy(STAMP_SUB.deputy, e.id)
    tone = 'good'
  } else if (h.action !== EMAIL_WANTS[e.kind]) {
    word = DONE_STAMP[h.action] // (user, 2026-11-30) a response nobody needed: it only cost the typing
    sub = pickBy(STAMP_SUB.unneeded, e.id)
    tone = 'info'
  } else {
    word = DONE_STAMP[h.action]
    sub = pickBy(STAMP_SUB.done, e.id)
    tone = 'good'
  }
  return (
    <span className={`wi-stamp wi-stamp-${tone}`} role="status">
      <b>{word}</b>
      <small>{sub}</small>
    </span>
  )
}
