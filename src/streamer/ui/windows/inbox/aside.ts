// The inbox opens off air over the right half (look.md 4), over chat. Left there while the player works elsewhere, it
// hid the asks and the rainbow names for good, and the next day's stream opened with it still over chat (play-first10).
// So when it lacks the keys and lies over chat, it steps aside: minimized, through the same action as Alt+M. Alt+9
// brings it back where it was, open on the newest mail still waiting when one waits (open.ts), else on the mail it
// had open.
import { inFrame, windowOf } from '../../../sim/systems/desk'
import type { Rect } from '../../../sim/systems/desk/types'
import type { Action, GameState } from '../../../sim/types'

const crosses = (a: Rect, b: Rect): boolean => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h

/** The minimize that takes the inbox off chat, or nothing: it has the keys, is on air, or chat lies over it. */
export function stepAside(s: GameState): Action[] {
  const d = s.desk
  if (s.clock.phase !== 'live' || d.focus === 'inbox') return []
  const w = windowOf(d, 'inbox')
  const chat = windowOf(d, 'chat')
  if (!w || w.minimized || w.active !== 'inbox' || w.tabs.length > 1) return []
  if (!chat || chat === w || chat.minimized || chat.z > w.z || inFrame(d, 'inbox')) return []
  return crosses(w.rect, chat.rect) ? [{ type: 'desk/minimize', window: w.id }] : []
}
