// What Last Exit remembers: plain JSON.
import type { Tower } from './tower'

export type Phase = 'pack' | 'out' | 'drive' | 'wait' | 'end'
export interface Trip {
  level: number
  phase: Phase
  /** The tick this phase began. */
  since: number
  /** Where the car is: metres along the road, and to its right. */
  way: number
  off: number
  tower: Tower
  /** How far they hang out of the windows, to the right above 0, and how fast. */
  hang: number
  hangV: number
  /** The car a tick ago. */
  was: { yaw: number; v: number; off: number }
}
