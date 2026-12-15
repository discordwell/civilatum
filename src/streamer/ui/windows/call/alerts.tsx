// The guests' stream alerts: a guest joined the call, the call ended. They are part of the broadcast, so they join
// the frame's one stack of alerts (ui/desk/Frame.tsx) with the donations and gifts. Regression (verify-events-w3c-r1):
// drawn in a layer of their own at a fixed height, they covered the stack's second alert whenever two were up.
import { VISIT_TEXT } from '../../../content/mail'
import type { GameEvent } from '../../../sim/types'
import type { StreamAlert } from '../../desk/Frame'
import { MailIcon } from '../inbox/MailIcon'

export function callAlert(ev: GameEvent): StreamAlert | null {
  if (ev.type !== 'guests/arrive' && ev.type !== 'guests/leave') return null
  return {
    big: <MailIcon name="mic" size={16} />,
    title: ev.type === 'guests/arrive' ? VISIT_TEXT.alertArrive.replace('{name}', ev.guest) : VISIT_TEXT.alertLeave,
    tone: 'call',
  }
}
