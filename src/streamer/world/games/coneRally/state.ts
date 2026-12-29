import type { Car, Input, Spot, V3 } from '../../types'
import type { Who } from './ducks'
import type { Records } from './race'

/** A duck and what it sits in. */
export interface Duck {
  who: Who
  car: Car
  /** Where on the track it is, how far right of the middle, and metres since the gate: below 0 on the grid. */
  s: number
  off: number
  gone: number
  /** It goes over the jetty, and `s` is measured that way. */
  via: boolean
  /** Metres right of its own line it keeps just now, to go past somebody. */
  lane: number
  /** On springs: he is near enough to see it. Far away it slides along its line. */
  near: boolean
  /** Ticks it has not got on, and the tick it was last bumped. */
  stuck: number
  bumped: number
  /** The tick it came in, 0 as long as it has not. */
  done: number
  /** It sticks in the tip of the giant cone, which moves it; and the tick at which it was shot out of it. */
  held: boolean
  flew: number
  /** The tick it will be down again; how long and thin it is just now, 0 to 1; where it looks, to its left. */
  lands: number
  squeeze: number
  look: number
  /** The cones in its trolley, by their numbers in the world. */
  bag: number[]
  /** How hard it waves; the lap from which on it has not obeyed the sign yet, and ticks it has stood there; and how good a day it has. */
  waves: number
  told: number
  waits: number
  mood: number
  /** The tick at which a cone began to fall on its head, 0 without one; ticks it still sits there and sees stars. */
  hat: number
  dazed: number
}
export interface Field { ducks: Duck[] }

/** Whoever is in the result. */
export type Racer = Who | 'him' | 'seven'

/** What sticks in the tip of the giant cone, in the order it came in. */
export interface Cork {
  in: { who: Who | 'him'; place: number; tick: number; from: Spot; /** Ticks to get to its place, and the tick it was out again. */ takes: number; out: number }[]
  since: number
  /** When it lets go, and when it did: 0 as long as it holds. */
  until: number
  pops: number
}

/** The rules of a race, plain JSON. */
export interface Rally {
  /** How many cups have been driven before this one, and which this is. */
  level: number
  cup: number
  /** Ticks since the first picture, and the one at which they were let go; 0 before. */
  t: number
  go: number
  /** Where he is, as a duck has it. */
  s: number
  off: number
  gone: number
  /** Laps he has driven, and the gate he has to go through next. */
  laps: number
  gate: number
  /** Ticks of the race. */
  time: number
  /** 1 is first. */
  place: number
  /** The tick he came in, 0 as long as he has not. */
  done: number
  cork: Cork | null
  /** The tick at which each was last out of the tip; and the one at which he was shot out of it, 0 once he is down. */
  out: Record<string, number>
  flew: number
  /** The last good place on the road; how long something has been wrong, by its name; whether he goes the wrong way; and the hop back. */
  good: number
  waits: Record<string, number>
  /** How far round he was when he last got on. */
  from: number
  wrong: boolean
  hop: { tick: number; from: Spot; to: Spot } | null
  /** Why he was last set back, and how often he has been. */
  back: string
  helped?: number
  /** Ticks since he last pressed A or D. */
  free?: number
  /** The start: whether W is down, the tick of the race it went down at, and whether he left with the cone. */
  w: boolean
  pressed: number
  flying: boolean
  /** How many of the cones out of sight have been used. */
  spares: number
  /** His keys as he pressed them. */
  raw: Input
  /** Who came in as what, once he is in. */
  order: Racer[]
  /** Cones he has knocked over himself; the best time in this cup, in ticks. */
  cones: number
  /** So many things had been moved a tick ago. */
  moved: number
  /** The tick at which a cone landed on his own head, below 0 once he has lost it again. */
  coned: number
  /** He has pressed W, and A or D: then nobody has to show him. */
  knows: [w: boolean, ad: boolean]
  best: number
  paused: boolean
  /** He is in the giant cone: no rain, and the band sounds as from a bucket. */
  roof: boolean
  records: Records
  /** Number 7: how far round it is, which of its places it stands at, and the tick it was in. */
  seven: { gone: number; id: string; done: number }
  /** The tick he was last on the jetty. */
  plank: number
  /** What the bugs remember (bugs.ts): the trees have come to the road; the tick one of them threw him; the clouds that lie about; and when each was last seen. */
  trees: boolean
  sprung: number
  /** The trees that have thrown him. */
  threw?: number[]
  clouds: { at: V3; tick: number }[]
  saw: Record<string, number>
}
