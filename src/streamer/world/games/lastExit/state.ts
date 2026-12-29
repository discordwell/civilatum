// What Last Exit remembers: plain JSON.
import type { Input } from '../../types'
import type { Boot } from './boot'
import type { Chase } from './home'
import type { Odd } from './odd'
import type { Storm } from './storm'
import type { Talk } from './talk'
import type { Tower } from './tower'
import type { V3 } from '../../types'

/** Packing; out of the drive; the road; the stop at the filling station; the end. */
export type Phase = 'pack' | 'out' | 'drive' | 'wait' | 'end'
/** Something that has come off the roof and bounces down the road. */
export interface Dropped { id: string; at: V3; v: V3; turn: V3; spin: V3; tick: number; /** The storm has it. */ eaten: number }
export interface Trip {
  level: number
  phase: Phase
  /** The tick this phase began. */
  since: number
  /** Where the car is: metres along the road, and to its right. */
  way: number
  off: number
  boot: Boot
  tower: Tower
  storm: Storm
  dropped: Dropped[]
  /** What is gone for good, in the order it went. */
  gone: string[]
  /** Where the lamp came down, to the east: once the storm is there it has it. */
  lamp: number
  /** Everything that was to be packed. */
  all: string[]
  /** How far they hang out of the windows, to the right above 0, and how fast. */
  hang: number
  hangV: number
  /** The car a tick ago; the keys a tick ago, and for how many ticks each has been down. */
  was: { yaw: number; v: number; off: number; air: number }
  keys: Required<Input>
  /** What he presses in this tick, before anything is made of it (Game.input). */
  raw: Input | null
  held: [lean: number, drive: number]
  /** Packing: for how many ticks W has been down with something over the roof. */
  up_: number
  /** The tick something went onto the roof last, and what it was. */
  up: { tick: number; id: string } | null
  /** Grandma's handbag: the tick she swung it. */
  bag: number
  /** Half seconds it has been off the road and got nowhere; and where it was half a second ago. */
  stuck: number
  seen: [x: number, z: number]
  /** Ticks in which nobody has touched W and it hardly moves. */
  idle: number
  /** The filling station: how fast they came, and that it is behind them. */
  brake: number
  stopped: boolean
  /** The canyon: the tick of the sneeze; in the air, since when, how often over, and which way they are turning now; the tick they came down. */
  sneezed: number
  jump: { tick: number; flips: number; from: number; dir: number } | null
  landed: number
  /** The tick it stood at the end of the road, 0 before; and whether they have been here before: then Space skips it. */
  stopped_: number
  been: boolean
  odd: Odd
  /** The way home: the storm that runs. */
  chase: Chase | null
  /** stopEverySecond: how often the kid has had to go again. */
  again: number
  talk: Talk
  /** How far along the road they have said something about it. */
  told: number
  /** The tick he last looked at the cheese in the mirror; and the one at which nobody said anything about the cat. */
  glance: number
  /** Keys he has found: in the packing, and on the road. */
  used: { moved: boolean; turned: boolean; drove: boolean; steered: boolean }
  paused: boolean
  /** Space, pressed and not yet done, and when the last one was: somebody quick is not to lose one. */
  taps: number
  tapped: number
  /** The last key the piano struck. */
  key: number
  sad: number
}
