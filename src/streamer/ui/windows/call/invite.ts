// The guest's email while it waits, answered from wherever the keys are (play-w3d defect 10: on day 12 the email's
// 60 s ran out during a playtest, where every key is the build's and the inbox is out of sight). Alt+Y accepts and
// Alt+N turns it down from any window; the invite card (InviteCard.tsx) shows both over the focused window.
import { MAIL_BY_ID } from '../../../content/mail'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { Action, GameState } from '../../../sim/types'

/** The guest's email still waiting for an answer, on a live stream. */
export function waitingInvite(s: GameState): Mail | null {
  if (s.clock.phase !== 'live') return null
  return s.inbox.mail.find((m) => m.kind === 'invite' && (m.state === 'unread' || m.state === 'read')) ?? null
}

/**
 * Accept the guest's email or turn it down, as the inbox's own buttons would: open it (the inbox takes a choice only
 * from a mail that was read, and the card is its reading) and take its accept or archive choice. Null when no email
 * waits.
 */
export function answerInvite(s: GameState, yes: boolean): Action[] | null {
  const m = waitingInvite(s)
  if (!m) return null
  const choice = MAIL_BY_ID[m.def]!.choices.findIndex((c) => c.verb === (yes ? 'accept' : 'archive'))
  if (choice < 0) return null
  return [
    { type: 'inbox/open', id: m.id },
    { type: 'inbox/choose', id: m.id, choice },
  ]
}
