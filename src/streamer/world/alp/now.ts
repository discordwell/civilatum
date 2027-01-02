import type { State, V3 } from '../types'

// What somebody who lives here, or a place, may ask about the game that is played on the alp, without knowing its rules (games/alp/): places are built before there is a game, and stand there without one too.

/** The part of the rules (games/alp/state.ts) that is everybody's business. */
export interface Told {
  /** The bells that have rung, by their names, the first one first. */
  bells: readonly string[]
  /** The hour of the day, 0 to 1 (alp/hours.ts). */
  hour: number
  /** The great bell and what comes of it; null before all the others have rung. */
  /** The jackdaw shows him the next bell (games/alp/guide.ts; what she does for it is in folk/fetch.ts). */
  guide?: Guide | null
  /** A picture that somebody has composed has a part for her (games/alp/shots.ts): there she is in this tick, whatever else she is about, and looks to that side of it, 1 its right; and since when. Whoever draws her asks whether one sees her there, whole. */
  plays?: Plays | null
  help?: { /** The bell he has gone for again and again: it rings from so many metres farther off (games/alp/help.ts). */ id: string; more: number } | null
  eve: { is: 'calls' | 'rings' | 'back' | 'feast' | 'night'; tick: number; /** Since when one has been shown the lamp over there; 0: not yet. */ shown: number } | null
}
export interface Plays { at: V3; side: 1 | -1; since: number; tick: number }
/** Where the nearest bell is that he has not rung, and how one gets there. */
export interface Guide {
  id: string
  /** Since when she shows it. */
  since: number
  /** On top of its yoke: there she sits. */
  sits: V3
  /** The next stretch of a way he can ride, from where he was when it was looked for: a point every two metres or so; and how many metres all of it is, from there to the bell. */
  way: readonly V3[]
  left: number
  /** He is on his way up to it already. */
  climbs?: true
  /** It is the door of the cellar: there she sits in the light and calls, and does not come in. */
  stays?: true
  /** The tick at which that was. */
  seen: number
}
export const told = (s: State): Partial<Told> => (s.game ?? {}) as Partial<Told>

/** Has it ever rung? Then it has its ribbon. */
export const rang = (s: State, id: string): boolean => !!told(s).bells?.includes(id)
/** All of them have, and it is evening: the crate no longer stands across the wire. */
export const wireFree = (s: State): boolean => !!told(s).eve
/** The lamp in the chapel on the needle, 0 to 1: it goes on while one looks at it. */
export function lamp(s: State): number {
  const e = told(s).eve
  return !e ? 0 : e.is !== 'calls' ? 1 : e.shown ? Math.max(0, Math.min(1, (s.tick - e.shown - 70) / 40)) : 0
}
/** The great bell has rung: the lanterns are lit, and whoever lives here comes to the yard. */
export const lit = (s: State): boolean => { const is = told(s).eve?.is; return !!is && is !== 'calls' }
/** Ticks since it rang, or null: whoever lives here holds his breath meanwhile (12 s). */
export const stillness = (s: State): number | null => { const e = told(s).eve; return e?.is === 'rings' ? s.tick - e.tick : null }

/** Somewhere to look, for whoever is near: the last bell that has rung, for three seconds. */
export function heardLast(s: State): { at: V3; tick: number } | null {
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const m = s.moments[i]!
    if (s.tick - m.tick > 180) return null
    if (m.kind === 'bell') return { at: m.at, tick: m.tick }
  }
  return null
}
