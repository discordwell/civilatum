// The inbox on the stream: all of it is an open envelope, and everybody reads the letter that stands in it. Behind the
// letter the next ones stick out, with who wrote them; what you write back is on the envelope.
import type { CSSProperties } from 'react'
import { INBOX_TEXT } from '../../../content/mail'
import { useGrid } from '../../desk/grid'
import { slots } from '../../desk/stream'
import { fmtMoney } from '../../format'
import { camCover } from '../camCover'
import type { BodyProps } from '../types'
import { defOf } from './mailText'
import { Foot, Sheet } from './Sheet'
import { Stamp, groundOf } from './signs'
import { useInbox } from './useInbox'
import './inbox.css'

export default function InboxBody({ pane, form }: BodyProps) {
  const { s, open, next, gone, forget, take, show } = useInbox()
  const g = useGrid()
  const edges = next.slice(0, form === 'narrow' ? 1 : 3)
  // The letter stands beside your face where that leaves it room, and else its words go round it.
  const cover = camCover(s, pane)
  const wide = slots(s, g).find((x) => x.pane === pane)?.w ?? 0
  const beside = cover !== null && wide - cover.w > 20 * g.t20
  const face = cover === null ? {} : { [cover.x > 0 ? '--face-r' : '--face-l']: `${cover.w}px` }
  const round = beside ? null : cover
  return (
    <div className={`sm-inbox ${form}${beside ? ' beside' : cover ? ' round' : ''}`} style={face as CSSProperties} data-inbox>
      <div className="stack">
        {edges
          .map((m, i) => (
            <button
              key={m.id}
              className={`edge ${defOf(m).paper}`}
              style={{ '--i': i + 1, '--tint': groundOf(defOf(m)) } as CSSProperties}
              onClick={() => show(m)}
            >
              <Stamp d={defOf(m)} />
              <b>{defOf(m).from.name}</b>
              {i === edges.length - 1 && next.length > edges.length && <small>+{next.length - edges.length}</small>}
              {m.vars.pay > 0 && <strong>{fmtMoney(m.vars.pay)}</strong>}
            </button>
          ))
          .reverse()}
        <div className="top">
          {open ? <Sheet key={open.id} s={s} m={open} cover={round} /> : <p className="none">{INBOX_TEXT.empty}</p>}
          {gone && <Sheet key={`gone ${gone.m.id}`} s={s} m={gone.m} cover={round} gone={gone.how} onGone={forget} />}
        </div>
      </div>
      <div className="pocket">{open && <Foot key={open.id} s={s} m={open} take={take} />}</div>
    </div>
  )
}
