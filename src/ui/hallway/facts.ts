// Read-only facts the hallway draws from content and state. The rules (who opens the door, when they ask a favor,
// when they say no) belong to the neighbours system; this file only names what it decided, for drawing.
import type { AskDef, NeighborDef, PitchDef } from '../../content/types'
import { NEIGHBOR_TUNING, canKnock, friendshipToAsk, shutAgainstYou } from '../../sim/systems/neighbors'
import type { GameState, NeighborState } from '../../sim/types'
import { neighborSpot } from '../../sim/world'

/** "Marjorie" from "Marjorie Whitlock-Hale"; "[REDACTED]" stays whole. */
export function firstName(def: NeighborDef): string {
  return def.name.startsWith('[') ? def.name : def.name.split(' ')[0]!
}

/** The surname on the door's name plate. */
export function plateName(def: NeighborDef): string {
  if (def.name.startsWith('[')) return def.name
  const parts = def.name.split(' ')
  return (parts.length > 1 ? parts[parts.length - 1]! : parts[0]!).toUpperCase()
}

/** What a door looks like from the hallway. */
export type DoorLook =
  | { kind: 'knock' } // a knock would open it
  | { kind: 'open' } // you are talking to them right now
  | { kind: 'recruited' }
  | { kind: 'refused'; days: number }
  | { kind: 'lost'; days: number }
  | { kind: 'shut'; days: number } // walked off on them: not today
  | { kind: 'cold' } // so little friendship left that they will not open to you, whatever the day
  | { kind: 'wait' } // you are mid-visit with someone else

/** Whether the door opens is the sim's call (canKnock); this only says why not, for the tag on the door. */
export function doorLook(s: GameState, n: NeighborState): DoorLook {
  if (s.neighbors.convo?.neighborId === n.id) return { kind: 'open' }
  if (n.status === 'recruited') return { kind: 'recruited' }
  if (canKnock(s, n.id)) return { kind: 'knock' }
  if (shutAgainstYou(s, n.id) && n.cooldownDays <= 0) return { kind: 'cold' }
  const days = Math.max(0, Math.ceil(n.cooldownDays))
  if (days === 0) return { kind: 'wait' }
  return n.status === 'refused' ? { kind: 'refused', days } : n.status === 'lost' ? { kind: 'lost', days } : { kind: 'shut', days }
}

/** "tomorrow", "in 3 days". */
export function whenOpen(days: number): string {
  return days <= 1 ? 'tomorrow' : `in ${days} days`
}

/** A neighbour paired with its content. */
export interface Resident {
  state: NeighborState
  def: NeighborDef
}

/** The last thing you said this visit, if anything. */
export function lastPitch(def: NeighborDef, n: NeighborState): PitchDef | undefined {
  const id = n.usedPitches[n.usedPitches.length - 1]
  return id ? def.pitches.find((p) => p.id === id) : undefined
}

/** Where friendship sits on the bar from "shuts the door" to "opens an account", 0..1. */
export function friendshipShare(friendship: number, def: NeighborDef): number {
  const lo = NEIGHBOR_TUNING.shutAt
  const hi = friendshipToAsk(def)
  return hi > lo ? Math.max(0, Math.min(1, (friendship - lo) / (hi - lo))) : 0
}

/** Where an ask's errand sends you, in a word or two: right here, their door or spot, or a spot of the building. */
export function errandWhere(ask: AskDef): string {
  if (ask.errand.at === 'yours') return 'Right here'
  if (ask.errand.at === 'theirs') return neighborSpot(ask.who)?.name ?? ask.who
  return { mail: 'Mailboxes', roof: 'The roof', laundry: 'Laundry room', vending: 'Vending machine', bodega: 'The bodega' }[ask.errand.at]
}
