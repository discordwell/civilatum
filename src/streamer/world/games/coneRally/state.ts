import type { Car } from '../../types'
import type { Who } from './ducks'

/** A duck and what it sits in. */
export interface Duck {
  who: Who
  car: Car
  /** Where on the track it is, how far right of the middle, and metres since the gate: below 0 on the grid. */
  s: number
  off: number
  gone: number
  /** Metres right of its own line it keeps just now, to go past somebody. */
  lane: number
  /** On springs: he is near enough to see it. Far away it slides along its line. */
  near: boolean
  /** Ticks it has not got on, and the tick it was last bumped. */
  stuck: number
  bumped: number
  /** The tick it came in, 0 as long as it has not. */
  done: number
}
export interface Field { ducks: Duck[] }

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
}
