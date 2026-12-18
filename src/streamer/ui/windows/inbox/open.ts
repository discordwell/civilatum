// Which mail the inbox's reading pane opens on when the inbox is brought up by its key: the first mail still waiting,
// the top of the list (play-first10: Alt+9 opened the pane on day 1's lapsed "Auto-reload is off" instead of the mail
// at the top of the list). Whatever mail was open before: verify-hands-w3h-r2 found Alt+9 kept an older waiting mail
// open while a new mail's toast said "Alt 9 opens it". A reply half typed stays with its mail (mail.typed).
import { waiting } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { Action, GameState } from '../../../sim/types'

/** The inbox folder's list: the mail still waiting, newest first. */
export const waitingList = (s: GameState): Mail[] => waiting(s).sort((a, b) => b.id - a.id)

/** The action that opens the first waiting mail, when it is not open already. */
export function openWaiting(s: GameState): Action[] {
  const first = waitingList(s)[0]
  return first && first.id !== s.inbox.open ? [{ type: 'inbox/open', id: first.id }] : []
}
