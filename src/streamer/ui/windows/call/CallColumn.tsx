// A guest on call has a column of the stream with you. They stand on a ledge over your head, cut out as you are, with
// their name and what they just said; what else is on the stream makes room, so the call covers nothing.
// (user, 2026-12-15: "It doesn't have to be both at once.") The ways to answer are the player's alone, a card in chat's
// tray (GuestAsk.tsx).
import type { CSSProperties } from 'react'
import { GUESTS, VISIT_TEXT } from '../../../content/mail'
import { Vtuber } from '../../../senses/vtuber/Vtuber'
import { farewell, openLine } from '../../../sim/systems/guests'
import type { GameState } from '../../../sim/types'
import { fmtTimer } from '../../format'
import { acting, arriving } from './acting'
import { Glove } from './Glove'
import './call.css'

/** A line this short is said large. */
const SHORT = 18

export function CallColumn({ s, width, alone }: { s: GameState; width: number; alone: boolean }) {
  const visit = s.guests.visit
  const bye = farewell(s)
  const id = visit?.guest ?? bye?.guest
  if (!id) return null
  const line = visit ? openLine(s) : null
  const says = line ? line.def.text : visit ? null : bye?.text
  const act = acting(s)
  return (
    <aside
      className={`sm-guest${arriving(s) ? ' in' : ''}${alone ? ' alone' : ''} ${act.doing}`}
      style={{ width, '--ring': GUESTS[id].color } as CSSProperties}
      data-call-layer
      data-guest={id}
    >
      <div className="booth">
        <i className="rays" />
        <header>
          <b>{id}</b>
          <small>{visit ? fmtTimer(visit.endsAt - s.clock.sec) : VISIT_TEXT.leftCall}</small>
        </header>
        {says && (
          <p key={line?.line ?? bye?.id} className={says.length <= SHORT ? 'short' : ''} data-line={line?.line ?? bye?.id}>
            {says}
          </p>
        )}
        <div className="who">
          <div className="body">
            <Vtuber who={id} cut label={id} mood={act.mood} pose={act.pose} voice={act.voice} />
          </div>
          {bye && <Glove />}
        </div>
      </div>
    </aside>
  )
}
