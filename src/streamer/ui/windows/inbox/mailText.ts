// How a mail reads on screen: its placeholders filled from the numbers it arrived with, its time, and which choice Enter
// and Backspace take. Shared by the letter, its envelope, its toasts and the call layer's deal tags.
import { INBOX_TEXT, MAILS, MAIL_BY_ID } from '../../../content/mail'
import { fillChannel } from '../../../identity/channel'
import { channel } from '../../../identity/record'
import type { MailDef, MailVerb } from '../../../content/mail'
import { MAIL_TEXT } from '../../../content/screens'
import { CLOCK, clockLabel } from '../../../sim/systems/clock'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { fmtInt, fmtMoney, fmtTimer } from '../../format'
import { BUILDS } from '../../panes'

export const defOf = (m: Mail): MailDef => MAIL_BY_ID[m.def]!

/** What stands there with nothing to read; another after every letter. */
export const emptyLine = (s: GameState): string => INBOX_TEXT.empty[(s.inbox.mail.at(-1)?.id ?? 0) % INBOX_TEXT.empty.length]!

/** The letter that brings `who` into chat once it is answered. */
export const letterOf = (who: string): MailDef | undefined =>
  MAILS.find((d) => d.choices.some((c) => c.chat?.some(([name]) => name === who)))

/**
 * A mail's subject or body with its placeholders filled, and the channel's name where it is greeted ("Hey {Ch}!"): mail
 * is written to the channel by its name, never a nickname, and the name goes in last, so it is never read for braces.
 */
export function fill(text: string, m: Mail): string {
  const v = m.vars
  const values: Record<string, string> = {
    day: String(v.day),
    build: BUILDS[Math.max(0, Math.min(BUILDS.length - 1, v.tier))]!,
    viewers: fmtInt(v.viewers),
    spentYesterday: fmtMoney(v.spentYesterday),
    silentYesterday: String(v.silentYesterday),
    silentBefore: String(v.silentBefore),
    inboxSec: String(v.inboxSec),
    pay: fmtMoney(v.pay),
  }
  return fillChannel(
    text.replace(/\{(\w+)\}/g, (all, k: string) => values[k] ?? all),
    channel(),
  )
}

/** Stream seconds left today while live; a whole day before the stream. Every deal not done by then is missed. */
export const dayLeft = (s: GameState): number => (s.clock.phase === 'live' ? CLOCK.liveSec - s.clock.sec : CLOCK.liveSec)

const UNIT_SEC: Record<string, number> = { s: 1, seconds: 1, minute: 60, minutes: 60 }

/**
 * A mail's words with no "within N s" or "Within N minutes" longer than the stream has left today (play3: "An ad read
 * is due within 90 s" with 40 s of the day left; every deal not done by the stream's end is missed, inbox onDayEnd.
 * verify-desk-w3k-r1: a timed deal's "Within 2 minutes" stood under "Needs 1:00 on stream; 0:45 left today.").
 */
export function dueWithin(text: string, s: GameState): string {
  const left = Math.floor(dayLeft(s))
  return text.replace(/\b([Ww])ithin (\d+) (s|seconds|minutes?)\b/g, (all, w: string, n: string, unit: string) => {
    if (Number(n) * UNIT_SEC[unit]! <= left) return all
    const by = MAIL_TEXT.byEnd.replace('{left}', String(left))
    return w === 'W' ? by[0]!.toUpperCase() + by.slice(1) : by
  })
}

/** A sponsor's timed deal the day cannot hold: "Needs 1:00 on stream; 0:45 left today." Else null. */
export function dayShort(s: GameState, d: MailDef): string | null {
  const left = dayLeft(s)
  const need = Math.max(0, ...d.choices.flatMap((c) => c.effects.flatMap((e) => (e.do === 'onAir' ? [e.seconds] : []))))
  if (need === 0 || need <= left) return null
  return MAIL_TEXT.short.replace('{need}', fmtTimer(need)).replace('{left}', fmtTimer(left))
}

/** When it came: '4:21 PM' today, 'Morning' overnight, 'Day 3' before. */
export function whenLabel(m: Mail, day: number): string {
  if (m.day !== day) return `Day ${m.day}`
  return m.at < 0 ? 'Morning' : clockLabel(m.at)
}

export const initialOf = (d: Pick<MailDef, 'from'>): string => (d.from.name.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()

/**
 * Two keys, two jobs: Enter answers (writes the reply out, sends it, accepts, claims) and Backspace archives. The index
 * each takes. (play-w3d: Enter took the first choice, so it archived some mail and sent the reply of others, by an order
 * the player could not see.) A letter that asks for nothing has Archive alone, and Enter takes it too. Enter never
 * follows a trap's link: a link is a click.
 */
const ANSWERS: readonly MailVerb[] = ['respond', 'accept', 'claim']
export const archiveChoice = (d: MailDef): number => d.choices.findIndex((c) => c.verb === 'archive')
export const answerChoice = (d: MailDef): number => d.choices.findIndex((c) => ANSWERS.includes(c.verb))
export const enterChoice = (d: MailDef): number => (answerChoice(d) >= 0 ? answerChoice(d) : archiveChoice(d))
