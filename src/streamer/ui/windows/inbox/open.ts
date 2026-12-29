// The order the mail lies in, wherever it is drawn: on the desk its top one is the envelope, open they lie behind each
// other, and a key that brings the inbox up opens the top one, whatever was open before. A reply half written stays with
// its letter (mail.typed).
import { waiting } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { Action, GameState } from '../../../sim/types'

/** A guest's first, then what Claude did yesterday, then what brings money, a payout or an offer, then the rest. */
const rank = (m: Mail): number => (m.kind === 'invite' ? 0 : m.did ? 0.5 : m.vars.pay > 0 || m.kind === 'sponsor' ? 1 : 2)

/** The mail still waiting, the top one first; the newest on top of its own sort. */
export const waitingList = (s: GameState): Mail[] => waiting(s).sort((a, b) => rank(a) - rank(b) || b.id - a.id)

/** The action that opens the top one, when it is not open already. */
export function openWaiting(s: GameState): Action[] {
  const first = waitingList(s)[0]
  return first && first.id !== s.inbox.open ? [{ type: 'inbox/open', id: first.id }] : []
}
