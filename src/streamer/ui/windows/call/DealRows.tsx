// At the foot of chat, over the Say box: what the mail has put on the stream, a line each (a sponsor's deal with its
// clock, one that just settled), and the meter that brings the next guest once it matters.
import type { CSSProperties } from 'react'
import { VISIT_TEXT } from '../../../content/mail'
import { CLOCK, clockLabel } from '../../../sim/systems/clock'
import { GUESTS_TUNING, meterRate, noneToday } from '../../../sim/systems/guests'
import { timeLeft } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { fmtTimer } from '../../format'
import { DealLine } from '../inbox/DealLine'
import { dealDone } from './dealDone'
import { waitingInvite } from './invite'
import { useMailToasts } from './toasts'
import './call.css'

const METER_FROM = 25
/** To the half hour: how fast it fills goes up and down with what he does. */
const about = (sec: number): string => clockLabel(Math.ceil(sec / 15) * 15).replace(':00', '')

export function DealRows({ s }: { s: GameState }) {
  useMailToasts()
  const g = s.guests
  const settled = dealDone(s)
  const live = s.clock.phase === 'live'
  const meter = live && !g.visit && !waitingInvite(s) && (g.meter >= METER_FROM || g.invite !== 'none')
  if (!live || (s.inbox.deals.length === 0 && !settled && !meter)) return null
  const m = waitingInvite(s)
  const left = m ? timeLeft(s, m) : 0
  const at = s.clock.sec + (100 - g.meter) / meterRate(s)
  const word =
    g.invite === 'sent' ? VISIT_TEXT.meterSent.replace('{left}', fmtTimer(left === 'tomorrow' ? 0 : left)) : g.invite === 'due' ? VISIT_TEXT.meterDue : noneToday(s) || at > CLOCK.liveSec - GUESTS_TUNING.inviteFits ? VISIT_TEXT.meterLate : VISIT_TEXT.meterLine
  return (
    <div className="sm-deals" data-keeps-keys>
      {s.inbox.deals.map((d) => (
        <DealLine key={d.mail} s={s} deal={d} />
      ))}
      {settled && (
        <span className={`sm-deal done${settled.paid ? ' paid' : ' unpaid'}`} data-edge-done>
          {settled.paid ? '✓' : '✕'} {settled.text}
        </span>
      )}
      {meter && (
        <span className="sm-deal meter" title={VISIT_TEXT.meterHow.replace('{by}', clockLabel(CLOCK.liveSec - GUESTS_TUNING.inviteFits))}>
          <span className="what">{word.replace('{name}', g.next).replace('{time}', about(at))}</span>
          <i className="sm-made guest" style={{ '--f': (g.meter / 100).toFixed(3) } as CSSProperties} />
        </span>
      )}
    </div>
  )
}
