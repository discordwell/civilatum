// How a mail reads on screen: its placeholders filled from the numbers it arrived with, its time, its sender's
// initial and colour, and which choice Enter and Backspace take. Shared by the inbox window, its toasts and the call
// layer's deal tags.
import { MAIL_BY_ID } from '../../../content/mail'
import type { MailDef, MailLabel } from '../../../content/mail'
import { clockLabel } from '../../../sim/systems/clock'
import type { Mail } from '../../../sim/systems/inbox/types'
import { fmtInt, fmtMoney } from '../../format'
import { BUILDS } from '../../panes'

export const defOf = (m: Mail): MailDef => MAIL_BY_ID[m.def]!

/** A mail's subject or body with its placeholders filled. */
export function fill(text: string, m: Mail): string {
  const v = m.vars
  const values: Record<string, string> = {
    day: String(v.day),
    build: BUILDS[Math.max(0, Math.min(BUILDS.length - 1, v.tier))]!,
    viewers: fmtInt(v.viewers),
    spentYesterday: fmtMoney(v.spentYesterday),
    deadAirYesterday: String(v.deadAirYesterday),
    inboxSec: String(v.inboxSec),
  }
  return text.replace(/\{(\w+)\}/g, (all, k: string) => values[k] ?? all)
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
  Agents: ['#e3f0ff', '#1f5b99'],
}

export const initialOf = (d: MailDef): string => (d.from.name.match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase()

/** The first line of the body, for the list's snippet. */
export const snippetOf = (m: Mail): string => fill(defOf(m).body, m).split('\n')[0]!

/** Enter takes the first choice, Backspace archives: the index each key takes, or -1. */
export const enterChoice = (d: MailDef): number => (d.choices.length > 0 ? 0 : -1)
export const archiveChoice = (d: MailDef): number => d.choices.findIndex((c) => c.verb === 'archive')
