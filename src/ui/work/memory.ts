// What the work laptop remembers about the run between frames and across a swivel away and back (the screen
// unmounts while you look elsewhere). View state only: which email is open, what you did.
// The sim holds every rule and every number; nothing here changes the game.
import type { EmailAction, GameState } from '../../sim/types'

/** A pop over an item you just dealt with: how fast you were and what it did to your job security. */
export interface Pop {
  text: string
  tone: 'good' | 'bad'
  at: number // clock.elapsedSec when it happened
}

/** What you did to an email, read off the sim's events when you did it. */
export interface Did {
  action: EmailAction
  phish: boolean // the sim raised phishClicked: you (or your deputy) clicked it
}

export interface WorkMemory {
  pickedId: string | null // the email you have open
  focusPingId: string | null // a ping you brought forward
  sortKeys: Map<string, number> // email id -> its place in the inbox (see sortInbox)
  read: Set<string> // emails you have opened
  did: Map<string, Did> // email id -> what you did to it
  chosen: Map<string, number> // ping id -> the reply you picked
  holdLeft: Map<string, number> // node id -> seconds a probe had left when you started containing it
  pops: Map<string, Pop> // 'email:<id>' | 'ping:<id>' | 'call:<meetingId>' | 'node:<id>' -> its pop
  notice: NoticeState // the Agency Notice, where you left it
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
    m = { pickedId: null, focusPingId: null, sortKeys: new Map(), read: new Set(), did: new Map(), chosen: new Map(), holdLeft: new Map(), pops: new Map(), notice: { index: 0, checked: false, page: -1 } }
    memories.set(s, m)
  }
  return m
}

/** Forget items that have left the screen, so a long run does not grow the maps without end. */
export function forget(m: WorkMemory, s: GameState): void {
  for (const [key, pop] of m.pops) if (s.clock.elapsedSec - pop.at > 5 || s.clock.elapsedSec < pop.at) m.pops.delete(key)
  if (m.read.size + m.did.size + m.chosen.size + m.holdLeft.size < 96) return
  const live = new Set<string>()
  for (const e of s.work.emails) live.add(e.id)
  for (const p of s.work.pings) live.add(p.id)
  for (const n of s.incident.nodes) if (n.state === 'probed') live.add(n.id)
  for (const id of m.read) if (!live.has(id)) m.read.delete(id)
  for (const map of [m.did, m.chosen, m.sortKeys, m.holdLeft]) for (const id of map.keys()) if (!live.has(id)) map.delete(id)
}

/** The newest pop whose key starts with `prefix` ('ping:', 'call:'), for panels that show one at a time. */
export function latestPop(pops: ReadonlyMap<string, Pop>, prefix: string): Pop | undefined {
  let best: Pop | undefined
  for (const [key, pop] of pops) if (key.startsWith(prefix) && (!best || pop.at >= best.at)) best = pop
  return best
}
