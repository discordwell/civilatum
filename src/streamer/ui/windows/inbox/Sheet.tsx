// A letter: whose it is, what it says, the reply being written under it, and its buttons. The work row and the stream
// draw the same one at their own size. It is whole at any: its words step down until they are.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { ALLOWED_BY_ID, ALLOWED_LETTER } from '../../../content/allowed'
import { INBOX_TEXT } from '../../../content/mail'
import { MAIL_TEXT } from '../../../content/screens'
import { INBOX, replyOf, timeLeft } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { fmtMoney, fmtTimer } from '../../format'
import type { Cover } from '../camCover'
import { declineAsked } from './decline'
import { archiveChoice, dayShort, defOf, dueWithin, enterChoice, fill, whenLabel } from './mailText'
import { Stamp, groundOf } from './signs'
import type { Gone } from './useInbox'

/** Its last seconds are counted down on it. */
const LAST_SEC = 60

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * From the largest type down; then the subject stands in line with the words; and last the address, the stamp and, on the
 * stream, the letters behind it make room (inbox.css).
 */
const STEPS = 7

/**
 * How far your face, `cover` in the pixels of the inbox on the stream, stands into the words: where the letter will lie,
 * while it is still coming up.
 */
function faceIn(el: HTMLElement, cover: Cover): { w: number; h: number } {
  let x = 0
  let y = 0
  for (let n: HTMLElement | null = el; n && !n.matches('[data-inbox]'); n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft
    y += n.offsetTop
  }
  const h = y + el.offsetHeight - cover.y
  const w = cover.x > 0 ? x + el.offsetWidth - cover.x : cover.w - x
  return h > 0 && w > 0 ? { w, h } : { w: 0, h: 0 }
}

function Words({ m, cover }: { m: Mail; cover: Cover | null }) {
  const d = defOf(m)
  const ref = useRef<HTMLDivElement>(null)
  const fitted = useRef({ room: '', off: 0 })
  // Of a list as many as stand whole at the smallest type: the rest are counted under them.
  const [off, setOff] = useState(0)
  useBeforePaint(() => {
    const el = ref.current
    if (!el) return
    const face = cover ? faceIn(el, cover) : { w: 0, h: 0 }
    const room = [m.id, el.clientWidth, el.clientHeight, face.w, face.h].join()
    const was = fitted.current
    if (room === was.room && off === was.off) return
    fitted.current = { room, off }
    if (room !== was.room && off > 0) return setOff(0)
    el.style.setProperty('--in-w', `${face.w}px`)
    el.style.setProperty('--in-h', `${face.h}px`)
    const head = el.querySelector('h2')
    for (let i = 0; i < STEPS; i++) {
      el.dataset.step = String(i)
      el.style.removeProperty('--fit')
      if (head && head.scrollWidth > head.clientWidth) el.style.setProperty('--fit', String(head.clientWidth / (head.scrollWidth + 2)))
      if (el.scrollHeight <= el.clientHeight + 1) return
    }
    if (m.did && off < m.did.ids.length - 1) setOff(off + 1)
  })
  const subject = fill(d.subject, m)
  return (
    <div className="words" ref={ref} data-step={0}>
      {cover && <i className={`face${cover.x > 0 ? '' : ' left'}`} />}
      {!m.did && <h2>{d.paper === 'cutout' ? <CutOut text={subject} /> : subject}</h2>}
      {fill(d.body, m)
        .split('\n\n')
        .filter(Boolean)
        .map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      {m.did && <Did ids={shortest(m.did.ids, m.did.ids.length - off)} left={m.did.more + off} />}
      {d.quote && (
        <blockquote>
          {INBOX_TEXT.quoteBy} {d.quote}
        </blockquote>
      )}
    </div>
  )
}

/** The `n` of them that take the least room, in their order. */
function shortest(ids: readonly string[], n: number): readonly string[] {
  const long = (id: string): number => `${ALLOWED_BY_ID[id]?.says}${ALLOWED_BY_ID[id]?.came}`.length
  const kept = [...ids].sort((a, b) => long(a) - long(b)).slice(0, n)
  return ids.filter((id) => kept.includes(id))
}

/** What Claude allowed himself yesterday, each ticked off, and what came of it; `left`: so many are not told. */
function Did({ ids, left }: { ids: readonly string[]; left: number }) {
  const { one, more } = ALLOWED_LETTER.rest
  return (
    <ul className="did">
      {ids.map((id) => {
        const x = ALLOWED_BY_ID[id]
        return (
          x && (
            <li key={id}>
              <b>{x.says}</b> <span>{x.came}</span>
            </li>
          )
        )
      })}
      {left > 0 && <li className="rest">{left === 1 ? one : more.replace('{n}', String(left))}</li>}
    </ul>
  )
}

/** Letter by letter out of other people's papers. */
const CutOut = ({ text }: { text: string }) => (
  <>
    {text.split(' ').flatMap((word, w) => [
      <span key={w}>
        {[...word].map((x, i) => (
          <i key={i}>{x}</i>
        ))}
      </span>,
      ' ',
    ])}
  </>
)

/** `typed`, but what Enter wrote out at one press is written before your eyes. */
function useWritten(m: Mail): number {
  const [at, setAt] = useState(m.typed)
  const from = useRef(m.id)
  const jump = m.typed - at > INBOX.mashChars && from.current === m.id
  useEffect(() => {
    from.current = m.id
    if (!jump) return setAt(m.typed)
    const raf = requestAnimationFrame(() => setAt((n) => Math.min(m.typed, n + 3)))
    return () => cancelAnimationFrame(raf)
  }, [jump, at, m.id, m.typed])
  return jump ? at : m.typed
}

/** The reply and the buttons: the dark one is Enter's, and what is written of the reply fills it. */
export function Foot({ s, m, take }: { s: GameState; m: Mail; take(choice: number): void }) {
  const d = defOf(m)
  const reply = replyOf(d)
  const written = useWritten(m)
  const main = enterChoice(d)
  const away = archiveChoice(d)
  const asked = d.kind === 'invite' && declineAsked(s, m.id)
  // What the day cannot hold any more, or what a second Backspace does.
  const say = asked ? MAIL_TEXT.declineAsk.replace('{name}', d.from.name) : dayShort(s, d)
  const title = (i: number): string | undefined => dueWithin(fill(d.choices[i]!.does, m), s) || undefined
  return (
    <footer className={d.paper}>
      <div>
        {say && (
          <p className="say" role="status">
            {say}
          </p>
        )}
        {reply !== undefined && (
          <p className="reply">
            <u>{reply.slice(0, written)}</u>
            {reply.slice(written)}
          </p>
        )}
      </div>
      {d.choices.map((c, i) =>
        i === main ? null : (
          <button key={i} className={c.decoy ? 'trap' : undefined} onClick={() => take(i)} title={title(i)}>
            {c.label}
            {i === away && m.typed === 0 && <kbd className="sm-key">⌫</kbd>}
          </button>
        ),
      )}
      <button
        className="main"
        style={{ '--f': (reply ? written / reply.length : 1).toFixed(3) } as CSSProperties}
        title={title(main)}
        onClick={() => take(main)}
      >
        {d.choices[main]!.label}
        <kbd className="sm-cap">↵</kbd>
      </button>
    </footer>
  )
}

interface SheetProps {
  s: GameState
  m: Mail
  /** It has been dealt with, and is on its way off the desk. */
  gone?: Gone['how']
  onGone?(): void
  /** Your face, where it stands over the letter: the words go round it. */
  cover?: Cover | null
  children?: ReactNode
}

export function Sheet({ s, m, gone, onGone, cover = null, children }: SheetProps) {
  const d = defOf(m)
  const [box, host] = d.from.address.split('@')
  const left = timeLeft(s, m)
  const last = typeof left === 'number' && s.clock.phase === 'live' && left <= LAST_SEC
  return (
    <article
      className={`sm-sheet ${d.paper}${gone ? ` gone ${gone}` : ''}`}
      style={{ '--tint': groundOf(d) } as CSSProperties}
      data-open={gone ? undefined : m.def}
      onAnimationEnd={(e) => e.target === e.currentTarget && onGone?.()}
    >
      <Stamp d={d} live />
      <header>
        <div className="from">
          {/* His list has the page to itself: what it is stands where others have their name. */}
          <b>{m.did ? d.subject : d.from.name}</b>
          <small>
            <span>
              {box}
              <wbr />@{host}
            </span>
            {last ? <em>{fmtTimer(left)}</em> : <span>{whenLabel(m, s.clock.day)}</span>}
          </small>
        </div>
        {m.vars.pay > 0 && <strong>{fmtMoney(m.vars.pay)}</strong>}
      </header>
      <Words m={m} cover={cover} />
      {children}
    </article>
  )
}
