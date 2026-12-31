import type { Sink } from '../../../deadwatch/ending/mesh'
import type { Shot, State, V3, World } from '../../types'
import { ball } from './comers/ball'
import { car } from './comers/car'
import { chick } from './comers/chick'
import { coin } from './comers/coin'
import { kite } from './comers/kite'
import { scruff } from './comers/scruff'

// What comes to him when nothing else does. Whichever way he goes: a ball of paper overtakes him, a toy car wants to race, a duckling comes along, a coin rolls beside him and falls
// over, a kite made of a newspaper swoops down, and where he is about to roll into the sea the arrow has him by the scruff; on the mountain it helps him up.

export type ComerId = 'ball' | 'car' | 'chick' | 'coin' | 'kite' | 'scruff'
/** On its way now. `n` is how often this one has come before; `does` and `m` are its own. */
export interface Comer { kind: ComerId; tick: number; at: V3; yaw: number; v: number; side: 1 | -1; n: number; hop: number; does: string; since: number; m: number; shoves?: boolean; /** The arrow takes him off the mountain. */ out?: boolean; /** The arrow and the way up the mountain: from there to there in its metres (comers/scruff.ts). */ goes?: { how: 'over' | 'up'; d: number; to: number; waits: boolean } }
export interface ComerKind {
  /** Is there room for it here? */
  can(s: State, w: World): boolean
  /** Where it begins; it is asked for only where it `can`. */
  begin(c: Comer, s: State, w: World): void
  /** False: it is over. */
  step(c: Comer, s: State, w: World): boolean
  draw?(c: Comer, sink: Sink, s: State, shot: Shot): void
}
export const COMERS: Readonly<Record<ComerId, ComerKind>> = { ball, car, chick, coin, kite, scruff }
/** Whoever is out of danger is offered these; the arrow comes only where he needs it. */
const OFFERS: readonly ComerId[] = ['ball', 'chick', 'car', 'coin', 'kite']

/** The one that has not come for longest, of those there is room for; never the same twice in a row. */
export function choose(came: readonly string[], s: State, w: World): ComerId | null {
  const old = [...OFFERS].sort((a, b) => came.lastIndexOf(a) - came.lastIndexOf(b))
  return old.find((k) => k !== came.at(-1) && COMERS[k].can(s, w)) ?? null
}
export function comes(kind: ComerId, came: readonly string[], s: State, w: World): Comer {
  const c: Comer = { kind, tick: s.tick, at: s.ride.at, yaw: s.ride.yaw, v: 0, side: s.tick % 2 ? 1 : -1, n: came.filter((k) => k === kind).length, hop: 0, does: '', since: s.tick, m: 0 }
  COMERS[kind].begin(c, s, w)
  return c
}
