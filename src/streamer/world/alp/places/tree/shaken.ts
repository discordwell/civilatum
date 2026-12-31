import type { State, V3 } from '../../../types'

// Something has come down hard in the crown: where, when, how hard. The leaves sigh (draw/alp/crown.ts), and what is ripe comes down (apples.ts).

export const CROWN = 'tree.crown'
export interface CrownMe {
  shaken: { at: V3; tick: number; hard: number }
}
/** The twig with the bell (way.ts): how far its end has gone, and how fast that changes. */
export const TWIG = 'tree.twig'
export interface Gives { give: V3; giveV: V3 }
export const giveOf = (s: State): V3 => (s.cast[TWIG] as Gives | undefined)?.give ?? [0, 0, 0]
export const crownOf = (s: State): CrownMe | undefined => s.cast[CROWN] as CrownMe | undefined
export function shake(s: State, at: V3, hard: number): void {
  const me = crownOf(s)
  if (!me) return
  // What still trembles from before counts, if it was harder.
  const ago = (s.tick - me.shaken.tick) / 60
  if (hard > me.shaken.hard * Math.exp(-ago * 1.5)) me.shaken = { at, tick: s.tick, hard }
}
