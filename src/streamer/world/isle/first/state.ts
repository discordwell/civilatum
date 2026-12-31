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
  /** Whose turn it is, since when: one at a time has the stage, and nobody else comes. */
  stage: Beat | null
  due: number
  near: Near | null
  /** The duck that overtakes him: duck.ts. */
  duck: Runner | null
  /** What has come to him lately because nothing else did, the latest last; and what is on its way now. */
  came: string[]
  comer: Comer | null
  /** Since when nothing has answered him. */
  quiet: number
  /** For so many ticks he has wanted back, on the mountain: comers/scruff.ts. */
  backs?: number
  /** The ticks at which he has fallen back into the sea of late; for how many he has been dry since, how high the sea was, and how far over it he has been: comers/scruff.ts. */
  dips?: { at: number[]; dry: number; sea: number; high: number }
}
/** Something on small feet: where it is, how fast, and what it is about. */
export interface Runner { does: 'lies' | 'runs' | 'gone'; at: V3; yaw: number; v: number; since: number; hop: number }
export const lying = (at: V3, yaw = 0): Runner => ({ does: 'lies', at, yaw, v: 0, since: 0, hop: 0 })

export const firstOf = (s: State): First | undefined => s.cast[FIRST] as First | undefined

/** Seconds from the one before it to each; and none of these before so many after his first key. */
const AFTER: Readonly<Record<Beat, number>> = { title: 0, near: 0, hat: 2.5, window: 5, gift: 3.5, waves: 8, arrow: 12 }
const EARLIEST: Partial<Record<Beat, number>> = { window: 14 }
/** So long whoever has the stage may wait for a good moment before the next one is let on; and that long when he is already on his way. */
const GIVES_UP = 14, ON_HIS_WAY = 26

/** It is on from the first key: the autopilot is nobody new, and neither is a run that was saved before there was a play, which has one that never begins (saved.ts). */
const goesOn = (me?: First): me is First => !!me?.on && !!me.woke
/** Is it its turn? With no play on it is everybody's. */
export function turnOf(s: State, beat: Beat): boolean {
  const me = firstOf(s)
  return !goesOn(me) || me.stage === beat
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
  if (me.stage === beat) me.stage = null
}
/** Who has the stage from now on. The title and the shove see to themselves; all others wait until he has had both. */
export function cues(me: First, s: State): void {
  const left = BEATS.slice(2).filter((b) => me.had[b] === undefined)
  if (me.stage) {
    if (s.tick - me.due < (me.stage === 'gift' && me.duck ? ON_HIS_WAY : GIVES_UP) * 60 || left.length < 2) return
    // He finds no good moment here: the next one first, and he again after that.
    Object.assign(me, { stage: left[(left.indexOf(me.stage) + 1) % left.length], due: s.tick, duck: null })
    return
  }
  const next = left[0]
  if (!next || me.had.near === undefined) return
  const last = Math.max(...BEATS.map((b) => me.had[b] ?? 0))
  // Straight on from the plate lies the mountain, and once he is there one cannot see what hangs over it.
  const { at, yaw, v } = s.ride, soon = next === 'window' && v > 3 && (at[0] * Math.cos(yaw) - at[2] * Math.sin(yaw)) / Math.hypot(at[0], at[2]) < -0.6 && Math.hypot(at[0], at[2]) < 190
  if (s.tick - last >= (soon ? 2.5 : AFTER[next]) * 60 && (soon || s.tick - me.woke >= (EARLIEST[next] ?? 0) * 60)) Object.assign(me, { stage: next, due: s.tick })
}
