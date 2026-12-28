// The mail closed in the work row: the envelope on top, with its stamp. It names what is in it, a sum before all else.
import type { GameState } from '../../../sim/types'
import { fmtMoney } from '../../format'
import { paneTitle } from '../../panes'
import { defOf, fill } from './mailText'
import { waitingList } from './open'
import { Stamp } from './signs'

export function Envelope({ s, square = false }: { s: GameState; square?: boolean }) {
  const list = waitingList(s)
  const top = list[0]
  const d = top && defOf(top)
  return (
    <>
      <i className="flap" />
      {d && <Stamp key={top.id} d={d} />}
      {!square && (
        <span className="in">
          {d && <small>{d.from.name}</small>}
          {d && top.vars.pay > 0 ? <strong>{fmtMoney(top.vars.pay)}</strong> : <b>{d ? fill(d.subject, top) : paneTitle('inbox', s).title}</b>}
        </span>
      )}
    </>
  )
}
