// The mail, open in the work row: one letter, out of its envelope, and behind it the ones that wait, by their stamps.
import { useRef } from 'react'
import type { CSSProperties } from 'react'
import { INBOX_TEXT } from '../../../content/mail'
import type { GameState } from '../../../sim/types'
import { Num } from '../../desk/AltKeys'
import { lowRow, useGrid } from '../../desk/grid'
import { defOf } from './mailText'
import { Foot, Sheet } from './Sheet'
import { Stamp, groundOf } from './signs'
import { useInbox } from './useInbox'
import './inbox.css'

export function Letter({ s }: { s: GameState }) {
  const g = useGrid()
  const { open, next, gone, forget, take, show } = useInbox()
  const peek = next.slice(0, lowRow(g) ? 1 : 3)
  const first = useRef(open?.id)
  return (
    <section className={`sm-letter${open?.id === first.current ? ' opening' : ''}`} style={{ '--n': peek.length } as CSSProperties} data-pane="inbox" data-inbox>
      {peek
        .map((m, i) => (
          <button
            key={m.id}
            className={`under ${defOf(m).paper}`}
            style={{ '--i': i + 1, '--tint': groundOf(defOf(m)) } as CSSProperties}
            title={defOf(m).from.name}
            onClick={() => show(m)}
          >
            <Stamp d={defOf(m)} />
            {i === peek.length - 1 && next.length > peek.length && <small>+{next.length - peek.length}</small>}
          </button>
        ))
        .reverse()}
      {open ? (
        <Sheet key={open.id} s={s} m={open}>
          <Foot s={s} m={open} take={take} />
        </Sheet>
      ) : (
        <p className="none">{INBOX_TEXT.empty}</p>
      )}
      {gone && (
        <Sheet key={`gone ${gone.m.id}`} s={s} m={gone.m} gone={gone.how} onGone={forget}>
          <Foot s={s} m={gone.m} take={() => {}} />
        </Sheet>
      )}
      <i className="pocket" />
      <Num pane="inbox" />
    </section>
  )
}
