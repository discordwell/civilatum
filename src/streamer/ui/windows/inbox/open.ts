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

/**
 * The list the arrows move through. While the inbox has the keys and its open mail is listed, mail that came since stays
 * out of the list, waiting above it (play3: new mail at the top moved every row under the arrows); otherwise the whole
 * list shows. `seen` is the ids shown so far. Returns the list to draw, how many wait above it, and the ids now shown.
 */
export function steadyList(
  full: Mail[],
  seen: ReadonlySet<number> | null,
  focused: boolean,
  open: number | null,
): { list: Mail[]; held: number; seen: Set<number> } {
  if (!seen || !focused || open === null || !seen.has(open)) return { list: full, held: 0, seen: new Set(full.map((m) => m.id)) }
  const list = full.filter((m) => seen.has(m.id))
  return { list, held: full.length - list.length, seen: new Set(list.map((m) => m.id)) }
}
