// What he buys for the stream and wears: a thing sits on him, on whoever he is, wherever his face is drawn. Each is drawn once
// about its own foot, (0, 0), up is minus, in the units of a VTuber's drawing (vtuber/kit.ts), and moves by the attributes its
// `paint` gives for this moment. seats.ts says where on whom. Pure: no DOM, no clock.
import type { ReactNode } from 'react'
import type { StuffId } from '../../content/stuff'
import type { Painted } from '../vtuber/kit'
import type { Names } from '../vtuber/parts'

export type { StuffId }

/** What a thing is doing: which of its acts, how many seconds it has been at it, and how much there is to it, 0 to 1. */
export interface Act {
  kind: string
  age: number
  power: number
}

/** All that a thing can move by. */
export interface Moment {
  t: number // seconds, for whatever moves by itself
  live: number // 0 with reduced motion: nothing moves by itself then
  act: Act | null
  interest: number // chat's, 0 to 1
  turns: number // how often what turns by that has gone round so far
  talking: number // 0 to 1: he talks
  look: [number, number] // where something moves on the stream, as his eyes go: -1 to 1, right and up
  words: string // what stands on it: a sign's letters, one that is out as an underscore
}

export interface Thing {
  id: StuffId
  Drawing: (p: Names) => ReactNode
  /** What of it lies over him and all he wears, `room`: he is not cut out, and it has the room beside him too. */
  Over?: (p: Names & { room: boolean }) => ReactNode
  paint: (m: Moment) => Painted
}
