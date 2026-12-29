import type { Frame, V3 } from '../../types'
import type { Odd } from '../bigCheese/odd'
import type { Deleting } from './deleting'
import type { Shy } from './shy'
import type { Kind } from './plan'

/** The rules of MOUSE GAME (1), plain JSON. */
export interface Rules {
  level: number
  kind: Kind
  /** 1, and a tenth more each round from the fifth on. */
  pace: number
  /** The tick of the first key, 0 before. */
  began: number
  /** The arrow: its point, how it moves, and the ticks of its last tk. `size` 0 it is not there. */
  arrow: Arrow
  /** Dotted corners of what is gone. */
  traces: Trace[]
  greens: Shy[]
  need: number
  /** What the first round is at. */
  car: Deleting | null
  /** The bite. */
  shark: { since: number; up: number; mouth: number; done: boolean }
  /** Falls into the gap: after two the arrow helps. */
  missed: number
  helped: number
  /** What the later rounds are at: their own JSON. */
  more: unknown
  /** The tick at which the last green thing fainted, 0 before; and the window that asks whether to save it. */
  won: number
  /** Where that window stands: before him, as he stood when it came. */
  asks: Frame | null
  used: { jump: boolean; steer: boolean }
  /** What the bugs of his cheese remember: the same ones as on the island. */
  odd: Odd
}
export interface Arrow {
  tip: V3
  from: V3
  /** The tick it set off, and for how many it is on its way. */
  since: number
  long: number
  tk: number
  shown: boolean
}
export interface Trace { o: V3; yaw: number; half: V3; tick: number }
