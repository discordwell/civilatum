// What the mail and the guests tell the player in private, at the top of chat. A new mail is not news here: it is the
// envelope in the work row, and the guest meter and a deal's end have lines of their own at the foot of chat.
import { useEffect } from 'react'
import { AD_TEXT, INBOX_TEXT, MAIL_BY_ID, VISIT_TEXT } from '../../../content/mail'
import type { MailKind } from '../../../content/mail'
import type { GameEvent, GameState } from '../../../sim/types'
import { fmtMoney } from '../../format'
import { onEvents } from '../../store'
import { toast } from '../../toasts'
import type { ToastInput } from '../../toasts'
import { fill } from '../inbox/mailText'

const PAYS: ReadonlySet<MailKind> = new Set(['payout', 'sale', 'sponsor', 'tokens', 'invite'])

const money = (t: string, n: number): string => t.replace('{amount}', fmtMoney(n))

/** The toast a mail or guest event earns, if any. */
export function mailToast(ev: GameEvent, s: GameState): ToastInput | null {
  if (s.clock.phase !== 'live') return null
  switch (ev.type) {
    case 'inbox/lapsed': {
      // Filled as the mail is (play-w3f: "Missed: Your invoice: {spentYesterday}").
      const d = MAIL_BY_ID[ev.def]!
      const m = s.inbox.mail.find((x) => x.id === ev.id)
      // Nobody misses a trap, a notice or an ad: only what would have paid.
      if (!PAYS.has(d.kind)) return null
      return { title: INBOX_TEXT.toasts.lapsed.replace('{subject}', m ? fill(d.subject, m) : d.subject), tone: 'bad' }
    }
    case 'inbox/scammed':
      return { title: money(INBOX_TEXT.toasts.scammed, ev.amount), detail: MAIL_BY_ID[ev.def]!.tell ?? '', tone: 'bad' }
    case 'inbox/dealMissed':
      return { title: AD_TEXT.missed.replace('{sponsor}', MAIL_BY_ID[ev.def]!.from.name), tone: 'bad' }
    case 'guests/arrive':
      // A channel with hardly a fan left gets none.
      if (ev.credit <= 0) return null
      return { title: money(VISIT_TEXT.creditToast, ev.credit), detail: VISIT_TEXT.alertArrive.replace('{name}', ev.guest), tone: 'good' }
    case 'guests/missed':
      return { title: VISIT_TEXT.missToast.replace('{name}', ev.guest), tone: 'bad' }
    default:
      return null
  }
}

/** Raise them while mounted. */
export function useMailToasts(): void {
  useEffect(
    () =>
      onEvents((ev, s) => {
        const t = mailToast(ev, s)
        if (t) toast(t)
      }),
    [],
  )
}
