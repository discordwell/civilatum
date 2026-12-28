// The mail, open in the work row: one letter at a time. Who writes, what it pays, what they want, the reply typed over
// their suggestion, and one main button, which Enter presses. Up and Down go through the rest.
import type { CSSProperties } from 'react'
import { INBOX_TEXT } from '../../../content/mail'
import { MAIL_TEXT } from '../../../content/screens'
import { replyOf, timeLeft } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { Num } from '../../desk/AltKeys'
import { fmtMoney, fmtTimer } from '../../format'
import { act } from '../../store'
import { outcome, pending, refusalLine, useInbox } from './body'
import { declineAsked } from './decline'
import { LABEL_TINT, archiveChoice, dayShort, defOf, dueWithin, enterChoice, fill, headline, initialOf } from './mailText'
import { refusalFor } from './refusal'

const LAST_MINUTE = 60

export function Letter({ s }: { s: GameState }) {
  const { open: m, list, take } = useInbox(true)
  if (!m)
    return (
      <article className="sm-letter" data-pane="inbox" data-inbox>
        <p className="none">{INBOX_TEXT.empty}</p>
        <Num pane="inbox" />
      </article>
    )
  const d = defOf(m)
  const open = pending(m)
  const reply = open ? replyOf(d) : undefined
  const ready = reply === undefined || m.typed >= reply.length
  const main = enterChoice(d)
  const away = archiveChoice(d)
  const [bg, ink] = LABEL_TINT[d.label]
  const left = open ? timeLeft(s, m) : null
  const at = list.findIndex((x) => x.id === m.id)
  const refusal = open ? refusalFor(s, m.id) : null
  const asked = open && d.kind === 'invite' && declineAsked(s, m.id)
  // One line under the words: what stands in the way, else what the main button does.
  const say =
    (refusal && refusalLine(refusal, m)) ||
    (asked && MAIL_TEXT.declineAsk.replace('{name}', d.from.name)) ||
    (open && dayShort(s, d)) ||
    null
  return (
    <article className="sm-letter" data-pane="inbox" data-inbox data-open={m.def}>
      <header>
        <i style={{ background: bg, color: ink }}>{initialOf(d)}</i>
        <b>{d.from.name}</b>
        {typeof left === 'number' && s.clock.phase === 'live' && left <= LAST_MINUTE && <em>{fmtTimer(left)}</em>}
        {list.length > 1 && <small>{`${at + 1} of ${list.length} ↑↓`}</small>}
        {m.vars.pay > 0 && <strong>{fmtMoney(m.vars.pay)}</strong>}
      </header>
      <div className="words">
        <div>
          <h2>{headline(m).subject}</h2>
          <p>{fill(d.body, m).replace(/\n+/g, ' ')}</p>
        </div>
      </div>
      {open ? (
        <footer>
          {say ? (
            <p className="say" role="status">
              {say}
            </p>
          ) : reply !== undefined ? (
            <p className="reply">
              <u>{reply.slice(0, m.typed)}</u>
              {reply.slice(m.typed)}
            </p>
          ) : (
            <p className="say" />
          )}
          {d.choices.map((c, i) =>
            i === main ? null : (
              <button key={i} onClick={() => take(i)} title={dueWithin(fill(c.does, m), s)}>
                {c.label}
                {i === away && m.typed === 0 && <kbd className="sm-key">⌫</kbd>}
              </button>
            ),
          )}
          {main >= 0 && (
            <button
              className="main"
              style={{ '--f': (reply ? m.typed / reply.length : 1).toFixed(3) } as CSSProperties}
              aria-disabled={!ready}
              title={dueWithin(fill(d.choices[main]!.does, m), s)}
              onClick={() => (ready ? take(main) : act({ type: 'desk/focus', pane: 'inbox' }))}
            >
              {d.choices[main]!.label}
              <kbd className="sm-cap">↵</kbd>
            </button>
          )}
        </footer>
      ) : (
        <footer>
          <p className="say">{outcome(m, d)}</p>
        </footer>
      )}
      <Num pane="inbox" />
    </article>
  )
}
