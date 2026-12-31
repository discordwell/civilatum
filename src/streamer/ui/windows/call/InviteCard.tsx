// A guest at the door: their email takes the mail's place in the work row, loud, with their face looking in over the two
// answers, what they bring and the seconds left. The answers' keys work from any window. Viewers do not see it.
import type { CSSProperties } from 'react'
import { GUESTS, INBOX_TEXT, MAIL_BY_ID } from '../../../content/mail'
import { Vtuber } from '../../../senses/vtuber/Vtuber'
import { afterwards } from '../../../sim/afterwards'
import { timeLeft } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { fmtTimer } from '../../format'
import { altCap } from '../../KeyCap'
import { act, getState } from '../../store'
import { Num } from '../../desk/AltKeys'
import { answerInvite, waitingInvite } from './invite'

/** Their eyes are on you: the stream is over their card. */
const LOOKS_IN = { head: { yaw: -14, pitch: -6 }, eyes: { lookX: -0.7, lookY: 0.7 } }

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
    <div className={`sm-place ask door${loud ? ' loud' : ''}`} style={{ '--ring': g.color } as CSSProperties} data-pane="inbox" data-invite={m.def}>
      <div className="peek">
        <Vtuber who={g.id} cut label={g.id} mood="happy" pose={LOOKS_IN} />
      </div>
      <b className="big">{INBOX_TEXT.invite.line.replace('{name}', g.id)}</b>
      <span className="brings">
        {afterwards(s) ? INBOX_TEXT.invite.after : INBOX_TEXT.invite.title}
        <em>{t === 'tomorrow' ? '' : fmtTimer(t)}</em>
      </span>
      <div className="sm-yesno">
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
