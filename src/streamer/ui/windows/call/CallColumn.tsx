// A guest on call has a column of the stream with you: their tile and what they just said, over your face. What else is
// on the stream makes room, so the call covers nothing. (user, 2026-12-15: "It doesn't have to be both at once.") The
// ways to answer are the player's alone, a card in chat's tray (GuestAsk.tsx).
import type { CSSProperties } from 'react'
import { GUESTS, VISIT_TEXT } from '../../../content/mail'
import { farewell, openLine } from '../../../sim/systems/guests'
import type { GameState } from '../../../sim/types'
import { fmtTimer } from '../../format'
import './call.css'

export function CallColumn({ s, width }: { s: GameState; width: number }) {
  const visit = s.guests.visit
  const bye = farewell(s)
  const id = visit?.guest ?? bye?.guest
  if (!id) return null
  const g = GUESTS[id]
  const line = visit ? openLine(s) : null
  const says = line ? line.def.text : visit ? null : bye?.text
  return (
    <aside className={`sm-guest${line ? ' speaking' : ''}`} style={{ width, '--ring': g.color } as CSSProperties} data-call-layer data-guest={id}>
      <header>
        <i className="av">{g.id[0]!.toUpperCase()}</i>
        <b>{g.id}</b>
        <small>{visit ? VISIT_TEXT.left.replace('{sec}', fmtTimer(visit.endsAt - s.clock.sec)) : VISIT_TEXT.leftCall}</small>
      </header>
      {says && <p data-line={line?.line ?? bye?.id}>{says}</p>}
    </aside>
  )
}
