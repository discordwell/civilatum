// The shout-out by keys: Alt+S (ui/keys.ts) and the button on the name's card say it, from any window, and take no keys from anybody.
// Until 2026-12-29 they opened a line with it, and newcomers waited for him to say it. Too late, it says so
// (play-first10: Alt+S after the name left did nothing at all, or seemed to work).
import { CHAT } from '../../../sim/systems/chat'
import type { Action, GameState } from '../../../sim/types'
import { altCap } from '../../KeyCap'
import { sayTheName } from '../../line'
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
 * The actions that shout a name out now. With no rainbow name in chat it says why in a toast and changes nothing (an empty list: the key
 * was ours). Null off the live stream or while it is paused.
 */
export function shoutOut(s: GameState): Action[] | null {
  if (s.clock.phase !== 'live' || s.clock.paused) return null
  const r = s.chat.rainbow
  if (!r) {
    toast({ ...noShoutOut(s), tone: 'bad' })
    return []
  }
  return [{ type: 'chat/select', id: r.id }, ...sayTheName(s)]
}
