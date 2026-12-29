// How the headless player reads its mail and treats the guests (sim/bot.ts calls this for a profile with `mail`). It
// checks the inbox every few seconds the way a player glances at it, opens what is waiting, types a reply out when one
// is needed, and takes the choice a sensible streamer would: claim money, read ads it can talk through, accept the
// guests' email, archive noise and scams. While a guest's line is open it answers it, unless told to leave them on read.
import { MAIL_BY_ID } from '../../../content/mail'
import type { MailDef } from '../../../content/mail'
import type { Action, GameState } from '../../types'
import { keyedReply, openLine } from '../guests'
import { CLOCK } from '../clock'
import { replyOf, waiting } from './index'
import type { Mail } from './types'

/** What the bot does with the guests: answer their lines, accept and then leave them on read, or turn them down. */
export type GuestPolicy = 'answer' | 'ignore' | 'decline'

export interface MailBot {
  guests: GuestPolicy
  nextLook: number // clock sec it next glances at the inbox
  working: number | null // the mail it is answering
  answerAt: number | null // clock sec it answers the open guest line
}

export const makeMailBot = (guests: GuestPolicy): MailBot => ({ guests, nextLook: 0, working: null, answerAt: null })

const LOOK_EVERY_SEC = 6
const ANSWER_AFTER_SEC = 1.5

/** Mail that is money for a click: Twitch's payouts, sales, token credit. */
const money = (k: string): boolean => k === 'payout' || k === 'sale' || k === 'tokens'

/** The choice a sensible streamer takes on this mail, by index. */
export function pick(s: GameState, d: MailDef, policy: GuestPolicy): number {
  const index = (verb: string): number => d.choices.findIndex((c) => c.verb === verb && !c.decoy)
  if (d.trigger === 'allowed') return index('accept')
  if (d.kind === 'invite') return policy === 'decline' ? index('archive') : index('accept')
  if (money(d.kind)) return Math.max(index('claim'), index('archive'))
  if (d.kind === 'sponsor') {
    // An ad read it can talk through, one at a time; a deal on the stream box only if it fits what is on air now.
    const accept = d.choices.findIndex((c) => c.verb === 'respond')
    const e = d.choices[accept]?.effects[0]
    const busy = s.inbox.deals.some((x) => x.kind === 'adRead')
    if (e?.do === 'adRead' && !busy && !e.mustLookHappy && !d.sketchy) return accept
    if (e?.do === 'onAir' && s.audience.share[e.source] >= e.share && !e.betLevel) return accept
    return index('archive')
  }
  // Regression (build-events-w3c): a fan's gift has only Claim, so "archive" was -1 and the bot chose nothing, then
  // picked the same mail at every look and answered no other mail that day. Now that unanswered mail lapses, it shows.
  const claim = index('claim')
  if (claim >= 0) return claim
  const archive = index('archive')
  return archive >= 0 ? archive : d.choices.findIndex((c) => !c.decoy)
}

export function mailActions(s: GameState, bot: MailBot): Action[] {
  if (s.clock.phase !== 'live') return []
  const now = s.clock.sec
  const out: Action[] = []

  const line = openLine(s)
  if (line && bot.guests === 'answer') {
    bot.answerAt ??= now + ANSWER_AFTER_SEC
    if (now >= bot.answerAt) {
      out.push({ type: 'guests/answer', id: line.id, option: keyedReply(line.def) })
      bot.answerAt = null
    }
    return out
  }
  if (!line) bot.answerAt = null

  const ad = s.inbox.deals.find((d) => d.kind === 'adRead')
  if (ad && ad.kind === 'adRead' && !ad.reading) out.push({ type: 'inbox/adRead' })

  if (bot.working === null) {
    if (now < bot.nextLook) return out
    bot.nextLook = now + LOOK_EVERY_SEC
    // (user, 2026-12-15) "All emails have to be responded to within a day." The guest's email first, then the
    // soonest due, money first among equals, so every mail is answered in time.
    const order = (k: string): number => (k === 'invite' ? 0 : money(k) ? 1 : 2)
    const due = (m: Mail): number => m.due.day * CLOCK.liveSec + m.due.sec
    const first = (m: Mail): number => Math.min(order(m.kind), 1)
    const next = [...waiting(s)].sort(
      (a, b) => first(a) - first(b) || due(a) - due(b) || order(a.kind) - order(b.kind),
    )[0]
    if (!next) return out
    bot.working = next.id
    out.push({ type: 'inbox/open', id: next.id })
    return out
  }
  const m = s.inbox.mail.find((x) => x.id === bot.working)
  if (!m || (m.state !== 'read' && m.state !== 'unread')) {
    bot.working = null
    return out
  }
  const d = MAIL_BY_ID[m.def]!
  const choice = pick(s, d, bot.guests)
  const reply = d.choices[choice]?.verb === 'respond' ? replyOf(d) : undefined
  if (reply !== undefined && m.typed < reply.length) out.push({ type: 'inbox/type', keys: 3 })
  else {
    out.push({ type: 'inbox/choose', id: m.id, choice })
    bot.working = null
  }
  return out
}
