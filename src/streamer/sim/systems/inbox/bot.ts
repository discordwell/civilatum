// How the headless player reads its mail and treats the guests (sim/bot.ts calls this for a profile with `mail`). It
// checks the inbox every few seconds the way a player glances at it, opens what is waiting, types a reply out when one
// is needed, and takes the choice a sensible streamer would: claim money, read ads it can talk through, accept the
// guests' email, archive noise and scams. While a guest's line is open it answers it, unless told to leave them on read.
import { MAIL_BY_ID } from '../../../content/mail'
import type { MailDef } from '../../../content/mail'
import type { Action, GameState } from '../../types'
import { openLine } from '../guests'
import { replyOf, waiting } from './index'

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

/** The choice a sensible streamer takes on this mail, by index. */
function pick(s: GameState, d: MailDef, policy: GuestPolicy): number {
  const index = (verb: string): number => d.choices.findIndex((c) => c.verb === verb && !c.decoy)
  if (d.kind === 'invite') return policy === 'decline' ? index('archive') : index('accept')
  if (d.kind === 'payout' || d.kind === 'tokens') return Math.max(index('claim'), index('archive'))
  if (d.kind === 'sponsor') {
    // An ad read it can talk through, one at a time; a deal on the stream box only if it fits what is on air now.
    const accept = d.choices.findIndex((c) => c.verb === 'respond')
    const e = d.choices[accept]?.effects[0]
    const busy = s.inbox.deals.some((x) => x.kind === 'adRead')
    if (e?.do === 'adRead' && !busy && !e.mustLookHappy && !d.sketchy) return accept
    if (e?.do === 'onAir' && s.audience.share[e.source] >= e.share && !e.betLevel) return accept
    return index('archive')
  }
  return index('archive')
}

export function mailActions(s: GameState, bot: MailBot): Action[] {
  if (s.clock.phase !== 'live') return []
  const now = s.clock.sec
  const out: Action[] = []

  const line = openLine(s)
  if (line && bot.guests === 'answer') {
    bot.answerAt ??= now + ANSWER_AFTER_SEC
    if (now >= bot.answerAt) {
      const wrong = line.def.ask?.wrong ?? -1
      out.push({ type: 'guests/answer', id: line.id, option: wrong === 0 ? 1 : 0 })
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
    // The guests' email first, then money, then the rest, oldest first.
    const order = (k: string): number => (k === 'invite' ? 0 : k === 'payout' || k === 'tokens' ? 1 : 2)
    const next = [...waiting(s)].sort((a, b) => order(a.kind) - order(b.kind))[0]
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
