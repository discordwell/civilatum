// The private toasts the mail and the guests raise (look.md section 9: over chat, never in the frame): mail arriving
// live, a deal paid or pulled, a scam's cost, a guest left on read, the guest meter passing a quarter.
import { useEffect } from 'react'
import { AD_TEXT, INBOX_TEXT, MAIL_BY_ID, VISIT_TEXT } from '../../../content/mail'
import type { MailKind } from '../../../content/mail'
import { CLOCK } from '../../../sim/systems/clock'
import { timeLeft } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { GameEvent, GameState } from '../../../sim/types'
import { fmtMoney, fmtTimer } from '../../format'
import { keyCap } from '../../KeyCap'
import { onEvents, onPublish } from '../../store'
import { revise, toast } from '../../toasts'
import type { ToastInput } from '../../toasts'
import { fill } from '../inbox/mailText'

const money = (t: string, n: number): string => t.replace('{amount}', fmtMoney(n))

/** Mail with money in it: a payout, a sale, a sponsor's offer, or any with an amount (a refund). */
const MONEY_KINDS: readonly MailKind[] = ['payout', 'sale', 'sponsor']

/** A toast's phrase held on one line: it wraps before or after it, never inside (verify-hands-w3h-r1: "Alt / 9"). */
const whole = (t: string): string => t.replace(/ /g, '\u00a0')

/**
 * What a new mail's toast adds after who sent it (play-first10: a keys player first learned mail is due today from the
 * day's summary, "10 emails went unanswered"): for mail with money in it, when it lapses, and the key that opens the
 * inbox, unless the inbox has the keys already. Each phrase keeps to one line.
 */
export function arrivedTail(s: GameState, m: Mail | undefined, kind: MailKind, amount?: number): string[] {
  const out: string[] = []
  if (m && (MONEY_KINDS.includes(kind) || (amount ?? 0) > 0)) {
    const left = timeLeft(s, m)
    if (left === 'tomorrow') out.push(whole('due tomorrow'))
    else out.push(whole(m.due.sec < CLOCK.liveSec ? `due in ${fmtTimer(left)}` : 'due tonight'))
  }
  if (s.desk.focus !== 'inbox') out.push(keyPhrase())
  return out
}

/** The phrase a mail's toast names the inbox's key with. */
const keyPhrase = (): string => whole(`${keyCap('inbox')} opens it`)

/**
 * The mail toasts showing that name the inbox's key. Alt+9 opens the newest waiting mail (inbox/open.ts), so the phrase
 * is true of the newest mail's toast alone: once a newer mail toasts, or the inbox has the keys, the older ones drop it
 * (hands-open-defects: an older toast went on saying "Alt 9 opens it" of a mail Alt+9 no longer opened).
 */
let keyed: { id: number; detail: string }[] = []

function dropKey(): void {
  for (const k of keyed) revise(k.id, { detail: k.detail.split(' · ').filter((p) => p !== keyPhrase()).join(' · ') })
  keyed = []
}

/**
 * Once the inbox has the keys, no toast names its key: dropped at the publish that gave them, Alt+9's or a click's.
 * Regression (verify-offers-w3i-r1): after Alt+9 opened the newest mail, its toast read "Alt 9 opens it" for seconds,
 * until the next event, as focusing the inbox raises none.
 */
export function dropKeyOnceInbox(s: GameState): void {
  if (keyed.length > 0 && s.desk.focus === 'inbox') dropKey()
}

/** Raise the toast an event earns, after taking the key's phrase off the older mail toasts it makes untrue. */
export function raiseMailToast(ev: GameEvent, s: GameState): void {
  dropKeyOnceInbox(s)
  const t = mailToast(ev, s)
  if (!t) return
  if (ev.type === 'inbox/arrived') dropKey()
  const id = toast(t)
  if (t.detail?.split(' · ').includes(keyPhrase())) keyed.push({ id, detail: t.detail })
}

/** The toast a mail or guest event earns, if any. */
export function mailToast(ev: GameEvent, s: GameState): ToastInput | null {
  if (s.clock.phase !== 'live') return null
  switch (ev.type) {
    case 'inbox/arrived': {
      const d = MAIL_BY_ID[ev.def]!
      const m = s.inbox.mail.find((x) => x.id === ev.id)
      const subject = m ? fill(d.subject, m) : d.subject
      if (ev.kind === 'invite') return { title: `${d.from.name}: ${subject}`, detail: d.from.address, tone: 'good' }
      const tail = (who: string): string => [who, ...arrivedTail(s, m, ev.kind, ev.amount)].join(' · ')
      if (ev.kind === 'sponsor' && ev.amount)
        return { title: money(INBOX_TEXT.toasts.sponsorOffer, ev.amount), detail: tail(d.from.name) }
      if ((ev.kind === 'payout' || ev.kind === 'sale') && ev.amount)
        return { title: money(INBOX_TEXT.toasts[ev.kind], ev.amount), detail: tail(d.from.name) }
      return { title: INBOX_TEXT.toasts.arrived, detail: tail(`${d.from.name}: ${subject}`) }
    }
    case 'inbox/lapsed': {
      // Filled as the arrived toast is (play-w3f: "Missed: Your invoice: {spentYesterday}").
      const d = MAIL_BY_ID[ev.def]!
      const m = s.inbox.mail.find((x) => x.id === ev.id)
      return { title: INBOX_TEXT.toasts.lapsed.replace('{subject}', m ? fill(d.subject, m) : d.subject), tone: 'bad' }
    }
    case 'inbox/scammed':
      return { title: money(INBOX_TEXT.toasts.scammed, ev.amount), detail: MAIL_BY_ID[ev.def]!.tell ?? '', tone: 'bad' }
    case 'inbox/dealDone': {
      const name = MAIL_BY_ID[ev.def]!.from.name
      if (!ev.paid) return { title: AD_TEXT.frowned.replace('{sponsor}', name), tone: 'bad' }
      return { title: money(INBOX_TEXT.toasts.dealDone.replace('{sponsor}', name), ev.pays), tone: 'good' }
    }
    case 'inbox/dealMissed':
      return { title: AD_TEXT.missed.replace('{sponsor}', MAIL_BY_ID[ev.def]!.from.name), tone: 'bad' }
    case 'guests/arrive':
      return {
        title: money(VISIT_TEXT.creditToast, ev.credit),
        detail: VISIT_TEXT.alertArrive.replace('{name}', ev.guest),
        tone: 'good',
      }
    case 'guests/missed':
      return { title: VISIT_TEXT.missToast.replace('{name}', ev.guest), tone: 'bad' }
    case 'guests/meter': {
      // Full, the meter no longer says the guest drops by when it fills (verify-events-w3c-r1). The email's own toast
      // comes in the same tick; an email that waits for the next stream says so here.
      if (ev.step === 100 && s.guests.invite !== 'due') return null
      return {
        title: VISIT_TEXT.meterToast.replace('{step}', String(ev.step)),
        detail: (ev.step === 100 ? VISIT_TEXT.meterDue : VISIT_TEXT.meterLine).replace('{name}', ev.guest),
        tone: 'info',
      }
    }
    default:
      return null
  }
}

/** The mail's toasts: raised by events, and the key's phrase dropped the moment the inbox has the keys. */
export function installMailToasts(): () => void {
  const offEvents = onEvents(raiseMailToast)
  const offPublish = onPublish(dropKeyOnceInbox)
  return () => {
    offEvents()
    offPublish()
  }
}

/** Raise the mail's toasts while mounted. */
export function useMailToasts(): void {
  useEffect(() => installMailToasts(), [])
}
