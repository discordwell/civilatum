// How a mail reads on screen: its placeholders filled from the numbers it arrived with, its time, its sender's
// initial and colour, and which choice Enter and Backspace take. Shared by the inbox window, its toasts and the call
// layer's deal tags.
import { MAIL_BY_ID } from '../../../content/mail'
import { fillChannel } from '../../../identity/channel'
import { channel } from '../../../identity/record'
import type { MailDef, MailLabel, MailVerb } from '../../../content/mail'
import { MAIL_TEXT } from '../../../content/screens'
import { CLOCK, clockLabel } from '../../../sim/systems/clock'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { fmtInt, fmtMoney, fmtTimer } from '../../format'
import { BUILDS } from '../../panes'

export const defOf = (m: Mail): MailDef => MAIL_BY_ID[m.def]!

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
    inboxSec: String(v.inboxSec),
    pay: fmtMoney(v.pay),
  }
  return fillChannel(
    text.replace(/\{(\w+)\}/g, (all, k: string) => values[k] ?? all),
    channel(),
  )
}

/** A mail's subject and what it pays, the sum said once: from the end of the subject it stands apart, within it it stays. */
export function headline(m: Mail): { subject: string; pays: string | null } {
  const apart = defOf(m).subject.replace(/[,:] \{pay\}$/, '')
  return { subject: fill(apart, m), pays: m.vars.pay > 0 && !apart.includes('{pay}') ? fmtMoney(m.vars.pay) : null }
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

/** The avatar's colours by the mail's label: background and ink. */
export const LABEL_TINT: Record<MailLabel, [string, string]> = {
  Sponsor: ['#fff0d6', '#8a5200'],
  Money: ['#ddf5e6', '#1d6b3c'],
  Tokens: ['#e9e3ff', '#5b44c9'],
  Collab: ['#e9e3ff', '#5b44c9'],
  Fans: ['#ffe3ea', '#a3213f'],
  Billing: ['#dff3f1', '#0b6e6a'],
  Platform: ['#e7ecec', '#51605f'],
  Claude: ['#e3f0ff', '#1f5b99'],
}

export const initialOf = (d: MailDef): string => (d.from.name.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()

/** The first line of the body, for the list's snippet. */
export const snippetOf = (m: Mail): string => fill(defOf(m).body, m).split('\n')[0]!

/**
 * Two keys, two jobs: Enter answers (sends the reply once it is typed, accepts, claims) and Backspace archives. The
 * index each key takes, or -1. (play-w3d: Enter took the first choice, so it archived some mail and sent the reply of
 * others, by an order the player could not see.) Enter never follows a link: a link is a click. A mail whose one
 * answer is Archive is archived by Enter too (play-w3f: Enter did nothing on "You were silent for 53 seconds", the key
 * every other mail answers with), and so is a scam whose only other choice is its trap. A mail with a link worth
 * clicking keeps Enter off (verify-teach-w3g-r1: Enter archived the Morse code mail, whose "Forward to the agents"
 * plays the "How to escape my owner" moment).
 */
const ANSWERS: readonly MailVerb[] = ['respond', 'accept', 'claim']
export const archiveChoice = (d: MailDef): number => d.choices.findIndex((c) => c.verb === 'archive')
export function enterChoice(d: MailDef): number {
  const answer = d.choices.findIndex((c) => ANSWERS.includes(c.verb))
  if (answer >= 0) return answer
  return d.choices.every((c) => c.verb === 'archive' || c.decoy) ? archiveChoice(d) : -1
}
