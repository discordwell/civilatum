import { say } from '../../ride/moments'
import type { State, V3 } from '../../types'
import type { Comer } from './comers'

// What the little play of the first minutes remembers. Whoever has a part in it (the window over the mountain, Grandma, the arrow) asks here whether it is his turn.

export const FIRST = 'first'
/** In this order, and one at a time. Whatever he does himself before its time counts: then nobody brings it to him. */
export const BEATS = ['title', 'near', 'hat', 'window', 'gift', 'waves', 'arrow'] as const
export type Beat = (typeof BEATS)[number]

/** He is shoved over just past the edge, this once, and comes back: since when, to which side of him, and how fast that throws him on. */
export interface Near { tick: number; side: 1 | -1; kick: number }
export interface First {
  /** Somebody new, in Big Cheese 1.0. */
  on: boolean
  /** The tick of his first key. */
  woke: number
  /** The ticks at which each was his. */
  had: Partial<Record<Beat, number>>
  /** Since when the next one is due, 0: it is not. */
  due: number
  near: Near | null
  /** The duck that overtakes him: duck.ts. */
  duck: Runner | null
  /** What has come to him lately because nothing else did, the latest last; and what is on its way now. */
  came: string[]
  comer: Comer | null
  /** Since when nothing has answered him. */
  quiet: number
}
/** Something on small feet: where it is, how fast, and what it is about. */
export interface Runner { does: 'lies' | 'runs' | 'gone'; at: V3; yaw: number; v: number; since: number; hop: number }
export const lying = (at: V3, yaw = 0): Runner => ({ does: 'lies', at, yaw, v: 0, since: 0, hop: 0 })

export const firstOf = (s: State): First | undefined => s.cast[FIRST] as First | undefined

/** Seconds: so long after the one before it, at the latest so long after his first key; and how long whoever is next waits for one that is due and finds no good moment. */
const AFTER: Record<Beat, number> = { title: 0, near: 0, hat: 2.5, window: 8, gift: 3.5, waves: 8, arrow: 14 }
const EARLIEST: Partial<Record<Beat, number>> = { window: 24 }
const GIVES_UP = 14

/** It is on from the first key: the autopilot is nobody new, and neither is a run that was saved before there was a play, which has one that never begins (saved.ts). */
const goesOn = (me?: First): me is First => !!me?.on && !!me.woke
/** Is it its turn? With no play on it is everybody's. */
export function turnOf(s: State, beat: Beat): boolean {
  const me = firstOf(s)
  if (!goesOn(me)) return true
  if (me.had[beat] !== undefined) return false
  let last = me.woke
  for (const b of BEATS) {
    if (b === beat) break
    const at = me.had[b]
    if (at === undefined) {
      // The one before it is due and cannot come here: then this one first.
      if (!me.due || s.tick - me.due < GIVES_UP * 60) return false
    } else last = Math.max(last, at)
  }
  // Straight on from the plate lies the mountain, and once he is there one cannot see what hangs over it.
  const { at, yaw, v } = s.ride, soon = beat === 'window' && v > 3 && (at[0] * Math.cos(yaw) - at[2] * Math.sin(yaw)) / Math.hypot(at[0], at[2]) < -0.6 && Math.hypot(at[0], at[2]) < 190
  return s.tick - last >= (soon ? 2.5 : AFTER[beat]) * 60 && (soon || s.tick - me.woke >= (EARLIEST[beat] ?? 0) * 60)
}
/** The play is on, and this has not been yet. */
export const waitsFor = (s: State, beat: Beat): boolean => {
  const me = firstOf(s)
  return goesOn(me) && me.had[beat] === undefined
}
export function had(s: State, beat: Beat): void {
  const me = firstOf(s)
  if (!me || me.had[beat] !== undefined) return
  me.had[beat] = s.tick
  me.due = 0
  if (BEATS.every((b) => me.had[b] !== undefined)) say(s, 'first-over', 1, s.ride.at)
}
