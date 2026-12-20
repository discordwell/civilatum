// The deal that settled just now, for the frame's edge to say so for a moment where its tag was (play3: a read was
// paid and the strip went back to how it was, nothing visible changed). The toast says it too, but over chat.
import { AD_TEXT, INBOX_TEXT, MAIL_BY_ID } from '../../../content/mail'
import type { GameState } from '../../../sim/types'
import { fmtMoney } from '../../format'
import { onEvents } from '../../store'

/** How long the edge says it, in stream seconds. */
export const DONE_SEC = 5

let done: { text: string; paid: boolean; day: number; sec: number } | null = null
onEvents((ev, s) => {
  if (ev.type !== 'inbox/dealDone') return
  const name = MAIL_BY_ID[ev.def]!.from.name
  const text = ev.paid
    ? INBOX_TEXT.toasts.dealDone.replace('{sponsor}', name).replace('{amount}', fmtMoney(ev.pays))
    : AD_TEXT.frowned.replace('{sponsor}', name)
  done = { text, paid: ev.paid, day: s.clock.day, sec: s.clock.sec }
})

/** The deal settled within DONE_SEC of the stream: what it paid, or that it paid nothing; else null. */
export function dealDone(s: GameState): { text: string; paid: boolean } | null {
  if (!done || s.clock.phase !== 'live' || done.day !== s.clock.day) return null
  const ago = s.clock.sec - done.sec
  return ago >= 0 && ago <= DONE_SEC ? done : null
}
