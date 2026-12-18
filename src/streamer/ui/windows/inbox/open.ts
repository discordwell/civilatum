// Which mail the inbox's reading pane opens on when the inbox is brought up by its key: the one open now while it still
// waits, else the first waiting mail of the list (play-first10: Alt+9 opened the pane on day 1's lapsed "Auto-reload is
// off" instead of the mail at the top of the list).
import { waiting } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { Action, GameState } from '../../../sim/types'

const pending = (m: Mail): boolean => m.state === 'unread' || m.state === 'read'

/** The inbox folder's list: the mail still waiting, newest first. */
export const waitingList = (s: GameState): Mail[] => waiting(s).sort((a, b) => b.id - a.id)

/** The action that opens the first waiting mail, when the open one is not waiting (or none is open). */
export function openWaiting(s: GameState): Action[] {
  const open = s.inbox.mail.find((m) => m.id === s.inbox.open)
  if (open && pending(open)) return []
  const first = waitingList(s)[0]
  return first ? [{ type: 'inbox/open', id: first.id }] : []
}
