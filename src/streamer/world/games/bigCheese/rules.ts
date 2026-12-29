import type { Input, State, World } from '../../types'
import { nowhere, type Seen } from '../../isle/arrive'
import type { Opening } from '../../places/plate/opening'

/** What Big Cheese keeps of its own in State.game: plain JSON. */
export interface Rules {
  level: number
  seen: Seen
  /** The folder window lies over the picture. */
  paused: boolean
  /** The tick at which the button went down, 0 before. */
  pressed: number
  /** The deleted game he has put his cheese into, for the stream's window. */
  machine: string | null
  /** The title he goes through, and the first keys. By places/plate. */
  opening: Opening
}
export const begin = (level: number, opening: Opening): Rules => ({ level, opening, seen: nowhere(), paused: false, pressed: 0, machine: null })
export type { Input, State, World }
