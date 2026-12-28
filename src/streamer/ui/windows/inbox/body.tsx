// The inbox window (look.md section 13): light, clean webmail for the channel's address inside the dark desk. It should read
// as a webmail at a glance without anyone's logo or a copy of a real layout. Folders on the left, the list, the open
// mail. Every rule is the sim's: opening, typing a reply and choosing are actions; this only draws and sends them.
// Keys while it has focus: Up and Down move through the list, letters type the reply, Enter answers (sends the typed
// reply, accepts, claims) and Backspace archives: two keys, two jobs, each shown on its button. Once a reply is begun,
// Backspace edits it instead (keys.ts takeBack).
import { useEffect, useRef, useState } from 'react'
import { INBOX_TEXT } from '../../../content/mail'
import { MAIL_TEXT } from '../../../content/screens'
import type { MailChoice, MailDef } from '../../../content/mail'
import { channelInitial, fillChannel } from '../../../identity/channel'
import { useChannel } from '../../../identity/record'
import { replyOf, timeLeft, unreadCount } from '../../../sim/systems/inbox'
import type { Deal, Mail } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { useGrid } from '../../desk/grid'
import { fmtTimer } from '../../format'
import { usePaneKeys } from '../../keys'
import type { KeyPress } from '../../keys'
import { act, getState, useGame } from '../../store'
import type { BodyProps } from '../types'
import { DealLine } from './DealLine'
import { MailIcon } from './MailIcon'
import type { MailIconName } from './MailIcon'
import { askDecline, clearDecline, declineAsked, useDeclineAsk } from './decline'
import { LABEL_TINT, archiveChoice, dayShort, defOf, dueWithin, enterChoice, fill, initialOf, snippetOf, whenLabel } from './mailText'
import { steadyList, waitingList } from './open'
import { installInboxEvents, refusalFor, refuseEnter } from './refusal'
import type { Refusal } from './refusal'
import './inbox.css'

// An answer the sim turns down (a reply not typed yet, an invite off stream) is said in that mail.
installInboxEvents()

type Folder = 'inbox' | 'sponsors' | 'deals' | 'archive'

const FOLDERS: { id: Folder; icon: MailIconName }[] = [
  { id: 'inbox', icon: 'inbox' },
  { id: 'sponsors', icon: 'tag' },
  { id: 'deals', icon: 'deal' },
  { id: 'archive', icon: 'archive' },
]

export const pending = (m: Mail): boolean => m.state === 'unread' || m.state === 'read'
const newestFirst = (a: Mail, b: Mail): number => b.id - a.id

/** The mail a folder lists, newest first. */
function listOf(s: GameState, folder: Folder): Mail[] {
  const mail = s.inbox.mail
  switch (folder) {
    case 'inbox':
      return waitingList(s)
    case 'sponsors':
      return mail.filter((m) => m.kind === 'sponsor' && pending(m)).sort(newestFirst)
    case 'deals': {
      const ids = new Set(s.inbox.deals.map((d) => d.mail))
      return mail.filter((m) => ids.has(m.id)).sort(newestFirst)
    }
    case 'archive':
      return mail.filter((m) => !pending(m)).sort(newestFirst)
  }
}

function countOf(s: GameState, folder: Folder): number {
  if (folder === 'inbox') return unreadCount(s)
  if (folder === 'archive') return 0
  return listOf(s, folder).length
}

function Avatar({ d, size = 28 }: { d: MailDef; size?: number }) {
  const [bg, ink] = LABEL_TINT[d.label]
  return (
    <span className="sm-mail-av" style={{ background: bg, color: ink, width: size, height: size }} aria-hidden="true">
      {initialOf(d)}
    </span>
  )
}

/** The last minute of a mail's clock, as a ring that empties. */
function DueRing({ left }: { left: number }) {
  const f = Math.max(0, Math.min(1, left / LAST_MINUTE))
  return (
    <span className={`sm-mail-due${left < 15 ? ' late' : ''}`} style={{ ['--f' as string]: f.toFixed(3) }}>
      {fmtTimer(left)}
    </span>
  )
}

const LAST_MINUTE = 60

/** How long a waiting mail has: due today or tomorrow, and a countdown in its last 60 s of a live stream. */
function Due({ s, m }: { s: GameState; m: Mail }) {
  const left = timeLeft(s, m)
  if (left === 'tomorrow') return <span className="sm-mail-dueby">{INBOX_TEXT.due.tomorrow}</span>
  if (s.clock.phase === 'live' && left <= LAST_MINUTE) return <DueRing left={left} />
  return <span className="sm-mail-dueby today">{INBOX_TEXT.due.today}</span>
}

function Row({ s, m, open }: { s: GameState; m: Mail; open: boolean }) {
  const d = defOf(m)
  return (
    <li
      className={`sm-mail-row${m.state === 'unread' ? ' unread' : ''}${open ? ' sel' : ''}${pending(m) ? '' : ' done'}`}
      onClick={() => act({ type: 'inbox/open', id: m.id })}
      data-mail={m.def}
    >
      <Avatar d={d} />
      <div className="sm-mail-row-main">
        <div className="sm-mail-from">
          <span className="name">{d.from.name}</span>
          {pending(m) ? <Due s={s} m={m} /> : <span className="when">{whenLabel(m, s.clock.day)}</span>}
        </div>
        <div className="sm-mail-subj">
          {d.label === 'Sponsor' || d.label === 'Collab' || d.label === 'Money' ? (
            <span className={`sm-mail-lbl ${d.label.toLowerCase()}`}>{d.label}</span>
          ) : null}
          {fill(d.subject, m)}
        </div>
        <div className="sm-mail-snip">{snippetOf(m)}</div>
      </div>
    </li>
  )
}

/** What a finished mail's choice came to, in a few words. */
export function outcome(m: Mail, d: MailDef): string {
  if (m.state === 'lapsed') return 'Its clock ran out. It went unanswered.'
  const c = m.chose === null ? undefined : d.choices[m.chose]
  if (!c) return ''
  if (c.verb === 'archive') return 'Archived.'
  if (c.verb === 'claim') return fill(c.does, m)
  if (d.tell && c.decoy) return `${c.does.split('.')[0]}. ${d.tell}`
  if (c.verb === 'respond' && c.decoy) return 'Sent. Nothing happened.'
  return c.verb === 'accept' ? 'Accepted.' : 'Sent. Deal on.'
}

/**
 * The reply being typed: what is in, a caret, and what is left; and, when Enter is the key that sends it (a mail whose
 * Enter claims instead says nothing of Enter here), what Enter does with it before it is pressed.
 */
function Reply(p: { text: string; typed: number; focused: boolean; enterSends: boolean; refused: boolean }) {
  const { text, typed, focused, enterSends, refused } = p
  const done = typed >= text.length
  return (
    <div className={`sm-mail-reply${done ? ' ready' : ''}${focused ? ' focus' : ''}${refused ? ' refused' : ''}`}>
      <span className="to">Reply</span>
      <p>
        <b>{text.slice(0, typed)}</b>
        {focused && !done && <i className="sm-mail-caret" />}
        <span>{text.slice(typed)}</span>
      </p>
      {enterSends ? (
        <span className="hint" data-enter={done ? 'sends' : 'waits'}>
          {done ? INBOX_TEXT.sendsHint : INBOX_TEXT.mashSendHint}
        </span>
      ) : (
        !done && <span className="hint">{INBOX_TEXT.mashHint}</span>
      )}
    </div>
  )
}

function ChoiceButton(p: { s: GameState; m: Mail; d: MailDef; c: MailChoice; i: number; focused: boolean }) {
  const { s, m, d, c, i, focused } = p
  const untyped = c.verb === 'respond' && m.typed < (c.reply ?? '').length
  const primary = i === enterChoice(d)
  // Backspace archives only while no reply is begun; then it edits the reply.
  const key = primary ? '↵' : i === archiveChoice(d) && m.typed === 0 ? '⌫' : null
  return (
    <button
      className={`sm-mail-btn${primary ? ' primary' : ''}`}
      aria-disabled={untyped}
      title={untyped ? 'Type the reply first' : dueWithin(fill(c.does, m), s)}
      onClick={() => {
        if (untyped) return act({ type: 'desk/focus', pane: 'inbox' })
        act({ type: 'inbox/choose', id: m.id, choice: i })
      }}
    >
      {c.label}
      {key && focused && <kbd>{key}</kbd>}
    </button>
  )
}

/**
 * Why Enter did nothing, in the mail's words: the letters still to type, that it waits for the stream, or that Enter
 * takes no answer here and what does.
 */
export function refusalLine(r: Refusal, m: Mail): string | null {
  if (r.why === 'notLive') return 'This one is answered on stream: go live, then Enter.'
  if (r.why === 'noEnter') {
    const d = defOf(m)
    const links = d.choices.filter((c) => c.verb === 'click').map((c) => `“${c.label}”`)
    const click = links.length > 0 ? `click ${links.join(' or ')}` : 'click an answer'
    return `Enter takes no answer here: ${click}${archiveChoice(d) >= 0 ? ', or Backspace archives it' : ''}.`
  }
  const left = (replyOf(defOf(m)) ?? '').length - m.typed
  return left > 0 ? `Type the reply first: ${left} ${left === 1 ? 'letter' : 'letters'} to go. Then Enter sends it.` : null
}

interface ReadingProps {
  s: GameState
  m: Mail
  focused: boolean
  onAir: boolean
  refusal: Refusal | null // a refused answer to this mail
  back?: () => void // one pane at a time: back to the list
}

function Reading({ s, m, focused, onAir, refusal, back }: ReadingProps) {
  const d = defOf(m)
  const open = pending(m)
  const reply = replyOf(d)
  const deal = s.inbox.deals.find((x) => x.mail === m.id)
  const refused = refusal && open ? refusalLine(refusal, m) : null
  // A timed deal the day cannot hold says so before Accept (play3).
  const short = open ? dayShort(s, d) : null
  const asked = open && d.kind === 'invite' && declineAsked(s, m.id)
  const actions = (
    <div className="sm-mail-acts">
      {d.choices.map((c, i) => (
        <ChoiceButton key={i} s={s} m={m} d={d} c={c} i={i} focused={focused} />
      ))}
    </div>
  )
  return (
    <article className="sm-mail-read" data-open={m.def}>
      {onAir && <div className="sm-mail-onair">{INBOX_TEXT.onAirWarning}</div>}
      {back && (
        <button className="sm-mail-back" onClick={back}>
          ‹ {INBOX_TEXT.folders.inbox}
        </button>
      )}
      <h2>{fill(d.subject, m)}</h2>
      <div className="sm-mail-who">
        <Avatar d={d} size={36} />
        <div>
          <b>{d.from.name}</b> <span className="addr">&lt;{d.from.address}&gt;</span>
          <br />
          <span>to me · {whenLabel(m, s.clock.day)}</span>
        </div>
        {open && <Due s={s} m={m} />}
      </div>
      <div className="sm-mail-text">
        {fill(d.body, m)
          .split('\n\n')
          .map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        {d.quote && (
          <blockquote>
            <span>{INBOX_TEXT.quoteBy}</span> {d.quote}
          </blockquote>
        )}
      </div>
      {d.kind === 'invite' && open ? (
        <div className="sm-mail-grant">
          <div className="top">
            <span className="ic">
              <MailIcon name="bolt" size={18} />
            </span>
            <div>
              <b>{INBOX_TEXT.invite.title}</b>
              <span>{INBOX_TEXT.invite.line.replace('{name}', d.from.name)}</span>
            </div>
          </div>
          {actions}
          {asked && (
            <p className="sm-mail-refused" role="status" data-decline-ask>
              {MAIL_TEXT.declineAsk.replace('{name}', d.from.name)}
            </p>
          )}
        </div>
      ) : open ? (
        <>
          {reply !== undefined && (
            <Reply
              key={refused ? `refused-${refusal!.n}` : 'reply'}
              text={reply}
              typed={m.typed}
              focused={focused}
              enterSends={d.choices[enterChoice(d)]?.verb === 'respond'}
              refused={refused !== null && refusal!.why === 'untyped'}
            />
          )}
          {short && (
            <p className="sm-mail-refused" data-day-short>
              {short}
            </p>
          )}
          {actions}
          {refused && (
            <p key={refusal!.n} className="sm-mail-refused" role="status">
              {refused}
            </p>
          )}
          {d.kind === 'sponsor' && <p className="sm-mail-fine">{dueWithin(fill(d.choices[0]!.does, m), s)}</p>}
        </>
      ) : (
        <p className="sm-mail-outcome">{outcome(m, d)}</p>
      )}
      {deal && <DealCard s={s} deal={deal} />}
    </article>
  )
}

function DealCard({ s, deal }: { s: GameState; deal: Deal }) {
  return (
    <div className="sm-mail-deal">
      <MailIcon name="deal" />
      <DealLine s={s} deal={deal} />
    </div>
  )
}

/**
 * The inbox's keys while it has focus, `list` being the mail its folder lists: true when it used the key. Up and Down
 * move through the list, letters type the reply, Enter answers, and Backspace archives only while no reply is begun:
 * with one, Backspace and Option+Backspace take letters of it back (keys.ts takeBack) and never archive
 * (verify-tidyui-w3f-r1: two letters typed, Backspace archived the mail and opened the next).
 */
export function inboxKey(
  k: KeyPress,
  s: GameState,
  list: Mail[],
  go: { openAt(i: number): void; take(choice: number): void },
): boolean {
  const open = s.inbox.mail.find((m) => m.id === s.inbox.open) ?? null
  const at = open ? list.findIndex((m) => m.id === open.id) : -1
  if (k.key === 'ArrowDown') return go.openAt(at + 1), true
  if (k.key === 'ArrowUp') return go.openAt(at < 0 ? 0 : at - 1), true
  if (!open || !pending(open)) return k.key === 'Enter' && list.length > 0 ? (go.openAt(0), true) : false
  const d = defOf(open)
  if (k.key === 'Enter') {
    const choice = enterChoice(d)
    if (choice < 0) refuseEnter(s, open.id)
    else go.take(choice)
    return true
  }
  if (k.key === 'Backspace') {
    if (open.typed > 0) return false
    // A guest's invite asks once: the second Backspace says Not now (decline.ts).
    if (d.kind === 'invite' && !declineAsked(s, open.id)) return askDecline(s, open.id), true
    clearDecline()
    go.take(archiveChoice(d))
    return true
  }
  if (!k.repeat && /^[\p{L} ]$/u.test(k.key) && replyOf(d) !== undefined) {
    act({ type: 'inbox/type', keys: 1 })
    return true
  }
  return false
}

/** The inbox as a hand works it: the folder's list, the open mail, and the keys. Its two forms share it (body, Letter). */
export function useInbox(focused: boolean, folder: Folder = 'inbox') {
  const s = useGame()
  useDeclineAsk()
  const open = s.inbox.mail.find((m) => m.id === s.inbox.open) ?? null
  // New mail waits above the list while the arrows move through it (open.ts steadyList).
  const seen = useRef<{ folder: Folder; ids: Set<number> } | null>(null)
  const [, reveal] = useState(0)
  const steady = steadyList(listOf(s, folder), seen.current?.folder === folder ? seen.current.ids : null, focused, open?.id ?? null)
  seen.current = { folder, ids: steady.seen }
  const { list, held } = steady
  const showAll = (): void => {
    seen.current = null
    reveal((n) => n + 1)
  }
  const openAt = (i: number): void => {
    const m = list[Math.max(0, Math.min(list.length - 1, i))]
    if (m) act({ type: 'inbox/open', id: m.id })
  }
  /** Take a choice, then open the next waiting mail, as webmail does after archiving. */
  const take = (choice: number): void => {
    if (!open || choice < 0) return
    const at = list.findIndex((m) => m.id === open.id)
    act({ type: 'inbox/choose', id: open.id, choice })
    if (pending(open)) return // refused: the reply is not typed yet
    const next = list.filter((m) => m.id !== open.id)
    const m = next[Math.min(Math.max(at, 0), next.length - 1)]
    if (m) act({ type: 'inbox/open', id: m.id })
  }
  usePaneKeys('inbox', (k: KeyPress) => {
    // Up from the top row shows the mail waiting above it, and opens the newest.
    if (k.key === 'ArrowUp' && held > 0 && list[0]?.id === open?.id) {
      showAll()
      const first = listOf(getState(), folder)[0]
      if (first) act({ type: 'inbox/open', id: first.id })
      return true
    }
    return inboxKey(k, getState(), list, { openAt, take })
  })
  return { s, open, list, held, showAll, take }
}

export default function InboxBody({ form, onAir, focused }: BodyProps) {
  const channel = useChannel()
  const address = fillChannel(INBOX_TEXT.address, channel)
  const [folder, setFolder] = useState<Folder>('inbox')
  const { s, open, list, held, showAll } = useInbox(focused, folder)
  // In a half or less, and in the smallest windows, one pane shows at a time: the open mail, or the list once its back
  // arrow is pressed (the view's own choice; opening a mail shows it again).
  const tiny = form !== 'whole' || useGrid().sw < 760
  const [listShown, setListShown] = useState(false)
  useEffect(() => setListShown(false), [open?.id])
  const reading = open && !(tiny && listShown) ? open : null
  // Tiny: one pane at a time. Else, with no mail open, the list takes the room (play-first10).
  const shows = tiny ? ` tiny ${reading ? 'reads' : 'lists'}` : reading ? '' : ' picking'

  return (
    <div
      className={`sm-mail${tiny ? ' narrow slim' : ''}${shows}`}
      data-inbox
    >
      <nav className="sm-mail-nav" aria-label="Folders">
        <div className="sm-mail-me" title={address}>
          <span className="sm-mail-av me">{channelInitial(channel.name)}</span>
          <span className="addr">{address}</span>
        </div>
        {FOLDERS.map((f) => {
          const n = countOf(s, f.id)
          return (
            <button
              key={f.id}
              className={`sm-mail-folder${folder === f.id ? ' on' : ''}`}
              onClick={() => setFolder(f.id)}
              title={INBOX_TEXT.folders[f.id]}
            >
              <MailIcon name={f.icon} />
              <span className="label">{INBOX_TEXT.folders[f.id]}</span>
              {n > 0 && <b>{n}</b>}
            </button>
          )
        })}
      </nav>
      <section className="sm-mail-list">
        <header>
          <b>{INBOX_TEXT.folders[folder]}</b>
          {folder === 'inbox' && <span>{list.length + held} waiting</span>}
          {held > 0 && (
            <button className="sm-mail-held" onClick={showAll} title={MAIL_TEXT.heldTitle} data-held={held}>
              {MAIL_TEXT.held.replace('{n}', String(held))}
            </button>
          )}
        </header>
        {list.length === 0 ? (
          <p className="sm-mail-empty">{folder === 'inbox' ? INBOX_TEXT.empty : 'Nothing here.'}</p>
        ) : (
          // A list that scrolls, each line ending in an ellipsis on purpose: the fit check skips it.
          <ul data-nofit>
            {list.map((m) => (
              <Row key={m.id} s={s} m={m} open={m.id === open?.id} />
            ))}
          </ul>
        )}
      </section>
      {reading ? (
        <Reading
          s={s}
          m={reading}
          focused={focused}
          onAir={onAir}
          refusal={refusalFor(s, reading.id)}
          back={tiny ? () => setListShown(true) : undefined}
        />
      ) : (
        <article className="sm-mail-read empty">
          <MailIcon name="inbox" size={28} />
          <p>{list.length > 0 ? INBOX_TEXT.pick : INBOX_TEXT.empty}</p>
        </article>
      )}
    </div>
  )
}
