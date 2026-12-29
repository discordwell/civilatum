// What he buys and wears. A thing comes by itself, on trial, and sits on him; one press keeps it for the run, and if nothing
// is pressed it goes again. What each does is a rule of its own (bird.ts and the rest beside it), told as an act: the drawing
// and the sound follow that.
import type { StuffId } from '../../../content/stuff'

export type { StuffId }

/** What a thing is doing since clock sec `at`, and how much there is to it, 0 to 1. */
export interface StuffAct {
  kind: string
  at: number
  power: number
}

export interface Trial {
  id: StuffId
  /** Seconds it has been on him with his hands free to decide, of STUFF.trialSec. */
  sec: number
}

export interface StuffState {
  owned: { id: StuffId; day: number }[] // in the order he bought them
  trial: Trial | null
  /** It was not kept, and is on its way out. */
  going: { id: StuffId; until: number } | null
  offered: Partial<Record<StuffId, number>> // how often each has been on trial
  today: number // how many came today
  next: number // clock sec from which the next may come
  acts: Partial<Record<StuffId, StuffAct>>
  bird: BirdState
}

export interface BirdState {
  /** Clock sec from which it says his last words, and from which it says old ones; null: it has nothing to say. */
  echoAt: number | null
  oldAt: number | null
  /** Clock sec it last said either. */
  spokeAt: number
  oldSaidAt: number
}

export type StuffAction = { type: 'stuff/buy' }

export type StuffEvent =
  | { type: 'stuff/came'; id: StuffId }
  | { type: 'stuff/bought'; id: StuffId; price: number }
  | { type: 'stuff/short'; id: StuffId; price: number } // he pressed, and the money is not there
  | { type: 'stuff/went'; id: StuffId } // nobody bought it
  // The bird speaks: his last words, or old ones. Which they are only the page knows (ui/stuff/bird.ts), under this number.
  | { type: 'stuff/bird'; id: number; old: boolean }

export interface StuffTypes {
  slice: StuffState
  action: StuffAction
  event: StuffEvent
}
