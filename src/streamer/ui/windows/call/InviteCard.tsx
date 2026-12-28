// A guest at the door: their email takes the mail's place in the work row, loud, with the seconds left and both answers on
// their keys, which work from any window. Viewers do not see it.
import type { CSSProperties } from 'react'
import { GUESTS, INBOX_TEXT, MAIL_BY_ID } from '../../../content/mail'
import { timeLeft } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { fmtTimer } from '../../format'
import { altCap } from '../../KeyCap'
import { act, getState } from '../../store'
import { Num } from '../../desk/AltKeys'
import { answerInvite, waitingInvite } from './invite'

export function InviteCard({ s, loud }: { s: GameState; loud: boolean }) {
  const m = waitingInvite(s)
  if (!m) return null
  const d = MAIL_BY_ID[m.def]!
  const g = GUESTS[d.guest!]
  const t = timeLeft(s, m)
  const answer = (yes: boolean) => () => {
    for (const a of answerInvite(getState(), yes) ?? []) act(a)
  }
  const label = (verb: 'accept' | 'archive'): string => d.choices.find((c) => c.verb === verb)!.label
  return (
    <div className={`sm-place ask${loud ? ' loud' : ''}`} style={{ '--ring': g.color } as CSSProperties} data-pane="inbox" data-invite={m.def}>
      <div className="head">
        <span>{INBOX_TEXT.invite.title}</span>
        <em>{t === 'tomorrow' ? '' : fmtTimer(t)}</em>
      </div>
      <b className="big name" style={{ '--n': g.id.length } as CSSProperties}>
        {g.id}
      </b>
      <div className="sm-yesno keys">
        <button className="yes" onClick={answer(true)}>
          {label('accept')}
          <kbd className="sm-cap">{altCap('Y')}</kbd>
        </button>
        <button className="no" onClick={answer(false)}>
          {label('archive')}
          <kbd className="sm-cap">{altCap('N')}</kbd>
        </button>
      </div>
      <Num pane="inbox" />
    </div>
  )
}
