// The shout-out by keys: aim at the rainbow name, fill the Say box with a line to it, and give chat the keys, so
// mashing the line and Enter says it to them (stream.md section 7). Alt+S (ui/keys.ts) and chat's button both start
// it, from any window: chat is where the name is, not where the hands are.
import type { Action, GameState } from '../../../sim/types'
import { prefillSay, shoutLine } from '../../say'

/** The actions that start a shout-out now, with the Say box filled; null when no rainbow name waits in chat. */
export function shoutOut(s: GameState): Action[] | null {
  const r = s.chat.rainbow
  if (!r || s.clock.phase !== 'live' || s.clock.paused) return null
  prefillSay(shoutLine(r.name), r.name)
  return [{ type: 'chat/select', id: r.id }, ...(s.desk.focus === 'chat' ? [] : [{ type: 'desk/focus', pane: 'chat' } as const])]
}
