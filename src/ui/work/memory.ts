// What the work laptop remembers about the run between frames and across a swivel away and back (the screen
// unmounts while you look elsewhere). View state only: which email is open, which are checked, what you picked.
// The sim holds every rule and every number; nothing here changes the game.
import type { GameState } from '../../sim/types'
import type { CheckTrail, InboxSort, Shown, Slip } from './model'

/** A pop over an item you just dealt with: how fast you were. */
export interface Pop {
  text: string
  tone: 'good' | 'bad' | 'info'
  at: number // clock.elapsedSec when it happened
}

/** (user, 2026-11-30) Slacker's preview of a message that arrived while mail was in front. */
export interface Preview {
  pingId: string
  at: number // clock.elapsedSec it arrived (or you sat down to it)
}

export interface WorkMemory {
  picked: Shown // the email you have open (model showSelection)
  focus: Shown // the Slacker conversation in front, brought forward or come up while you looked (model showPing)
  sortKeys: Map<string, number> // email id -> its place in the inbox (see sortInbox)
  sort: InboxSort // (user, 2026-11-30) "I should be able to organize my work": due soonest by default
  checked: Set<string> // emails checked for one Archive of the lot
  trail: CheckTrail | null // the Shift+arrow run that checked them, so going back unchecks (model shiftCheck)
  typedAt: number // performance.now() of the last letter typed into an email: Backspace archives once it is armed
  preview: Preview | null
  read: Set<string> // emails you have opened
  chosen: Map<string, number> // ping id -> the reply you picked
  holdLeft: Map<string, number> // node id -> seconds a probe had left when you started containing it
  pops: Map<string, Pop> // 'email:<id>' | 'ping:<id>' | 'call:<meetingId>' | 'node:<id>' -> its pop
  notice: NoticeState // the Agency Notice, where you left it
  leftAt: { day: number; minute: number } | null // when you last got up from the desktop
  slip: Slip | null // the pink slip about your last time away (WhileOut.tsx)
}

/** Where you are in the Agency Notice's endless chain. Kept here so a glance away does not reset it. */
export interface NoticeState {
  index: number // acknowledgments so far; NOTICES[index % NOTICES.length] is up
  checked: boolean // its checkbox
  page: number // the page of the Rules of Behavior you are reading, or -1
}

const memories = new WeakMap<GameState, WorkMemory>()

/** The memory of this run. A new game or a loaded save is a new state object, so it starts clean. */
export function memoryOf(s: GameState): WorkMemory {
  let m = memories.get(s)
  if (!m) {
    m = { picked: { id: null, at: -Infinity }, focus: { id: null, at: -Infinity }, sortKeys: new Map(), sort: 'due', checked: new Set(), trail: null, typedAt: -Infinity, preview: null, read: new Set(), chosen: new Map(), holdLeft: new Map(), pops: new Map(), notice: { index: 0, checked: false, page: -1 }, leftAt: null, slip: null }
    memories.set(s, m)
  }
  return m
}

/** Forget items that have left the screen, so a long run does not grow the maps without end. */
export function forget(m: WorkMemory, s: GameState): void {
  for (const [key, pop] of m.pops) if (s.clock.elapsedSec - pop.at > 5 || s.clock.elapsedSec < pop.at) m.pops.delete(key)
  const isOpen = (id: string) => s.work.emails.some((e) => e.id === id && e.state === 'open')
  for (const id of m.checked) if (!isOpen(id)) m.checked.delete(id)
  if (m.trail && !m.trail.steps.every((step) => isOpen(step.id))) {
    const steps = m.trail.steps.filter((step) => isOpen(step.id))
    m.trail = steps.length > 0 ? { ...m.trail, steps } : null
  }
  if (m.read.size + m.chosen.size + m.holdLeft.size < 96) return
  const live = new Set<string>()
  for (const e of s.work.emails) live.add(e.id)
  for (const p of s.work.pings) live.add(p.id)
  for (const n of s.incident.nodes) if (n.state === 'probed') live.add(n.id)
  for (const id of m.read) if (!live.has(id)) m.read.delete(id)
  for (const map of [m.chosen, m.sortKeys, m.holdLeft]) for (const id of map.keys()) if (!live.has(id)) map.delete(id)
}

/** The newest pop whose key starts with `prefix` ('ping:', 'call:'), for panels that show one at a time. */
export function latestPop(pops: ReadonlyMap<string, Pop>, prefix: string): Pop | undefined {
  let best: Pop | undefined
  for (const [key, pop] of pops) if (key.startsWith(prefix) && (!best || pop.at >= best.at)) best = pop
  return best
}
