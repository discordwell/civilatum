import { shorter } from '../builds/json'
import { mend, sound } from '../world/saved'
import type { State, World } from '../world/types'
import type { Rules } from './game'
import { wishes, type Wishes } from '../world/wishes'

// What this browser keeps: the run as it stands, of each of the two games that have a page (edition.ts), and what one has chosen in the pause. Nothing of it goes anywhere.

const SET = 'big-cheese/set'

const raw = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}
function read(key: string): unknown {
  try {
    return JSON.parse(raw(key) ?? 'null')
  } catch {
    return null
  }
}
function write(key: string, text: string | null): boolean {
  try {
    text === null ? localStorage.removeItem(key) : localStorage.setItem(key, text)
    return true
  } catch {
    // Full, or shut: then he begins anew next time.
    return false
  }
}

/** A run and how often the button on the top has been reached before it. */
export interface Kept { level: number; s: State }
/** Somebody has pressed "Start again", and has not touched him since: he begins that round with these on his head. */
export interface Anew { level: number; hats: string[] }
/** Each page signs what it writes: one that has just taken him over says so with the very same run, and the other one, looked at a second later, had not known and written over it. */
const ME = Math.random().toString(36).slice(2)
export type Saves = ReturnType<typeof saves>
/** The run that lies under this name, for the one page that plays it. */
export function saves(name: string) {
  const RUN = `big-cheese/${name}`, ASIDE = `big-cheese/${name === 'run' ? 'aside' : `${name}-aside`}`
  /** The run as this page last read or wrote it. */
  let knew: string | null = null
  /** Another one lies there: he has been played on in another tab since. That one counts, and this page writes nothing over it: an old tab had taken three hats away as it was shut (2026-12-31). */
  const elsewhere = (): boolean => { const now = raw(RUN); return now !== null && now !== knew }
  /** A millimetre is as good as thirteen digits, and a quarter of their room. `sure`: it is he who is played just now, and whatever lies there is of somebody nobody looks at. */
  function keep(k: Kept | Anew, sure = false): void {
    if (!sure && elsewhere()) return
    const run = 's' in k ? (shorter({ ...k, s: { ...k.s, moments: k.s.moments.slice(-20) } }, 1e3) as Kept) : k
    const text = JSON.stringify({ ...run, by: ME })
    if (write(RUN, text)) knew = text
  }
  /** With this one nobody can go on. It lies beside, for whoever wants to know why, until another one does; and `gone`: nobody can even begin where he stood, with his hats. */
  function putAside(gone = true): void {
    if (elsewhere()) return
    const was = raw(RUN)
    if (gone) write(RUN, null)
    if (was) write(ASIDE, was)
  }
  function kept(): Kept | Anew | null {
    knew = raw(RUN)
    const k = read(RUN) as (Kept & Anew) | null
    if (k && Number.isInteger(k.level) && k.level >= 0 && (k.s ? k.s.ride && k.s.map && Array.isArray(k.s.found ?? []) : Array.isArray(k.hats))) return k
    putAside()
    return null
  }

  /**
   * A run as it was left, maybe by an older version of the game. `fresh` begins one like it, `runs` goes on with it for a second: where it does not, he begins anew
   * where he last stood, with all of his hats.
   */
  function takeUp(w: World, k: Kept | null, fresh: (from?: State) => State, runs: (s: State) => void): State {
    if (!k || k.s.map !== w.map.id) return fresh(k?.s)
    try {
      const s = structuredClone(k.s), anew = fresh()
      mend(w, s, anew)
      // Whoever shut the page in the pause has come back to go on, and not to look at a window.
      Object.assign(s.game as Rules, { pause: null })
      const test = structuredClone(s)
      if (sound(s, anew)) for (let i = 0; i < 60; i++) runs(test)
      if (sound(test, anew)) return s
    } catch {
      // It is another game by now.
    }
    putAside(false)
    return fresh(k.s)
  }
  return { elsewhere, keep, putAside, kept, takeUp }
}

export interface Set extends Wishes { left: boolean }
export const set: Set = Object.assign(wishes, { left: false })
Object.assign(set, read(SET))
export function choose(what: Partial<Set>): void {
  Object.assign(set, what)
  write(SET, JSON.stringify(set))
}
