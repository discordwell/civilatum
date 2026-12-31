import type { State, V3 } from '../types'

// What somebody who lives here, or a place, may ask about the game that is played on the alp, without knowing its rules (games/alp/): places are built before there is a game, and stand there without one too.

/** The part of the rules (games/alp/state.ts) that is everybody's business. */
export interface Told {
  /** The bells that have rung, by their names, the first one first. */
  bells: readonly string[]
  /** The hour of the day: DAY in games/alp/day.ts. */
  day: { now: number }
  /** The great bell and what comes of it; null before all the others have rung. */
  help?: { /** The bell he has gone for again and again: it rings from so many metres farther off (games/alp/help.ts). */ id: string; more: number } | null
  eve: { is: 'calls' | 'rings' | 'back' | 'feast' | 'night'; tick: number } | null
}
export const told = (s: State): Partial<Told> => (s.game ?? {}) as Partial<Told>

/** Has it ever rung? Then it has its ribbon. */
export const rang = (s: State, id: string): boolean => !!told(s).bells?.includes(id)
/** All of them have, and it is evening: the lamp in the chapel is lit, and the crate no longer stands across the wire. */
export const wireFree = (s: State): boolean => !!told(s).eve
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
