import { lastSaid } from '../ride/moments'
import { clamp } from '../ride/tuning'
import type { Moment, Shot, State, Thought, V3, World } from '../types'
import { wishing } from './wish'

// One at a time has a bubble. White discs over everybody who wanted something were what one saw first, and him second (an art director, 2026-12-31). So whoever is spoken to in words is heard alone; else he who has just
// got on shows what he wants, or of all who wait and are in the picture the one who is nearest to the mouse. All of it is told from the state, so that a film tells it the same way.

/** Ticks one needs to read what somebody says. */
export const lasts = (text: string): number => 66 + 3 * text.length
/** From farther off nobody reads it. */
export const HEARD = 75
/** So many ticks his own "eek!" has for itself (signs/cry.ts), before whoever answers it is read; and how long it stands there if nobody does. */
export const EEK = { alone: 18, lasts: 42 } as const

/** His last own squeak: flamingos and hats squeak too. */
export function squeaked(s: State): Moment | null {
  for (let i = s.moments.length - 1; i >= 0; i--) {
    const m = s.moments[i]!
    if (m.kind === 'squeak' && m.what === undefined) return m
  }
  return null
}
/** The line that is being said now where one can read it, the last one that was begun (places/exit/speak.ts `tell`). */
export function spoken(s: State, shot: Shot): Moment | null {
  const m = lastSaid(s, 'say')
  if (!m?.what || s.tick < m.tick || Math.hypot(m.at[0] - shot.at[0], m.at[2] - shot.at[2]) > (shot.talk ?? HEARD)) return null
  return s.tick < m.tick + lasts(m.what.slice(m.what.indexOf(': ') + 2)) ? m : null
}

/** Between two who are as near as each other it goes over from one to the other within so many metres: the one's bubble has closed before the other's opens. */
const OVER = 0.8
const words = new WeakMap<Shot, { tick: number; now: Thought | null }>()
const inPicture = (at: V3, shot: Shot): boolean => {
  const p = shot.see(at)
  return !!p && p.x > 0 && p.x < shot.w && p.y > 0 && p.y < shot.h
}
/** Whose thought is to be seen in this picture, and how much of it. */
export function thinking(w: World, s: State, shot: Shot): Thought | null {
  const known = words.get(shot)
  if (known?.tick === s.tick) return known.now
  const now = whose(w, s, shot)
  words.set(shot, { tick: s.tick, now })
  return now
}
function whose(w: World, s: State, shot: Shot): Thought | null {
  const cry = squeaked(s)
  // What somebody wants who has just got on is large over all of them (wish.ts), and nobody else says a word.
  // Nor does anybody else as long as the picture is about him and whoever waits for him next (pair.ts `onwardEye`): a billboard had asked whether they were there yet, and one never learned what that one wants (2026-12-31).
  const about = (at: V3): boolean => !!shot.also && Math.hypot(at[0] - shot.also[0], at[2] - shot.also[2]) < 2
  if (wishing(w, s) || (s.words ?? 0) > s.tick || shot.talk === 0 || (!shot.also && spoken(s, shot)) || (cry && s.tick - cry.tick < EEK.lasts)) return null
  const him = s.fall?.him.at ?? s.ride.at
  const all = w.actors.flatMap((a) => {
    const me = a.thinks && s.cast[a.id], it = me === undefined ? null : a.thinks!(me, s, shot, w)
    return it && inPicture(it.at, shot) ? [{ ...it, far: about(it.at) ? -2e3 : it.first ? -1e3 : Math.hypot(it.at[0] - him[0], it.at[1] - him[1], it.at[2] - him[2]) }] : []
  }).sort((a, b) => a.far - b.far)
  const i = all.findIndex(({ at }) => !w.solid.ray(shot.at, at)), one = all[i], next = all[i + 1]
  return one ? { ...one, much: one.much * (next ? clamp((next.far - one.far) / OVER) : 1) } : null
}
/** How much of his bubble there is now, 0 to 1. `who`: as his `thinks` calls him. */
export const hasTheWord = (w: World, s: State, shot: Shot, who: string): number => {
  const now = thinking(w, s, shot)
  return now?.who === who ? now.much : 0
}
