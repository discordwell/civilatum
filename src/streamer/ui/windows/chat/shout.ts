// The shout-out by keys: aim at the rainbow name, have the Say box offer a line to it, which any key writes, and give chat
// the keys until it is said (stream.md section 7). Alt+S (ui/keys.ts) and
// chat's button both start it, from any window: chat is where the name is, not where the hands are. Too late, it says so
// (play-first10: Alt+S after the name left did nothing at all, or seemed to work).
import { CHAT } from '../../../sim/systems/chat'
import { isGamePane } from '../../../sim/systems/desk'
import { handsOnGame } from '../../../sim/systems/senses'
import type { Action, GameState } from '../../../sim/types'
import { altCap } from '../../KeyCap'
import { openTheShout, shoutFor } from '../../line'
import { prefillSay, shoutLine } from '../../say'
import { onEvents } from '../../store'
import { toast } from '../../toasts'

/** How long after a rainbow name leaves Alt+S is still "too late for them" rather than "nobody there". */
export const LATE_SEC = 10

/** The rainbow name that left chat last, and when by the stream's clock. */
let left: { name: string; day: number; sec: number } | null = null
onEvents((ev, s) => {
  if (ev.type === 'chat/rainbowLeft') left = { name: ev.name, day: s.clock.day, sec: s.clock.sec }
})

/** What a shout-out with no rainbow name in chat says: who left a moment ago, or that nobody waits. */
export function noShoutOut(s: GameState): { title: string; detail: string } {
  const late = left && left.day === s.clock.day && s.clock.sec - left.sec <= LATE_SEC ? left.name : null
  if (late)
    return { title: `${late} left`, detail: `A rainbow name stays ${CHAT.rainbowSec} s. Catch the next one sooner.` }
  return { title: 'No rainbow name in chat', detail: `One comes now and then. ${altCap('S')} while its card shows.` }
}

/**
 * The actions that start a shout-out now, with the Say box filled. With no rainbow name in chat it says why in a toast
 * and changes nothing (an empty list: the key was ours). Null off the live stream or while it is paused.
 */
export function shoutOut(s: GameState): Action[] | null {
  if (s.clock.phase !== 'live' || s.clock.paused) return null
  const r = s.chat.rainbow
  if (!r) {
    toast({ ...noShoutOut(s), tone: 'bad' })
    return []
  }
  // A game that waits for his words has them over his face, and keeps his hands.
  const game = handsOnGame(s)
  const line = game === 'deadwatch' || game === 'roblox' ? shoutFor(s) : null
  if (line) {
    prefillSay(line, r.name)
    return [{ type: 'chat/select', id: r.id }, ...openTheShout()]
  }
  const { focus } = s.desk
  if (isGamePane(focus)) prefillSay(shoutLine(r.name), r.name, focus)
  else prefillSay(shoutLine(r.name), r.name)
  return [{ type: 'chat/select', id: r.id }, ...(s.desk.focus === 'chat' ? [] : [{ type: 'desk/focus', pane: 'chat' } as const])]
}
