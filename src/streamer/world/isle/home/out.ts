import type { State } from '../../types'

// What the rest of the island asks about those who are home: is somebody at the long table just now, and so not where he lives?

/** Those who sit at the table, by what they are: the oxen send one of them, the ducks and their mother all come. */
export type Guest = 'flamingo' | 'one' | 'grandma' | 'cake' | 'ducks' | 'ox' | 'green' | 'pigeon' | 'dummy'
export const HOME = 'home'

export interface HomeMe {
  /** Whom he has brought where they wanted to be, by the id of the lift, the first one first. */
  who: string[]
  /** The same by what they are: each has his place at the table. */
  home: Guest[]
  /** Who sits at the table now, and the tick at which each came there while somebody looked. */
  there: Guest[]
  came: Partial<Record<Guest, number>>
  /** Whose places on the island are empty because of it: ids of lifts. */
  out: string[]
  /** By day they are together until this tick: somebody has just been brought home. */
  until: number
  /** It is night: the lamps are lit. */
  lit: boolean
  /** He has got down and sits there himself: sits.ts. */
  sits: Sits | null
  /** Ticks he has done nothing beside his chair. */
  calm: number
  /** The latest thing they all laughed about; and since when he has been close by. */
  laughs: number
  met: number
  /** Which way each turns his head: to his left, and up. guests.ts */
  eyes: Partial<Record<Guest, [left: number, up: number]>>
}
/** Since when; how far he has got down, 0 to 1; whether he gets up again; and where he stood. */
export interface Sits { since: number; down: number; up: boolean; from: { at: [number, number, number]; yaw: number; turn: number } }

export const homeOf = (s: State): HomeMe | undefined => s.cast[HOME] as HomeMe | undefined
/** He is home, but at the table now. */
export const outNow = (s: State, id: string): boolean => !!homeOf(s)?.out.includes(id)
