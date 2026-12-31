import { shorter } from '../builds/json'
import { mend } from '../world/saved'
import type { State, World } from '../world/types'
import type { Rules } from './game'
import { wishes, type Wishes } from '../world/wishes'

// What this browser keeps: the run as it stands, and what one has chosen in the pause. Nothing of it goes anywhere.

const RUN = 'big-cheese/run', SET = 'big-cheese/set', ASIDE = 'big-cheese/aside'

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
/** The run as this page last read or wrote it. */
let knew: string | null = null
/** Another one lies there: he has been played on in another tab since. That one counts, and this page writes nothing over it: an old tab had taken three hats away as it was shut (2026-12-31). */
export const elsewhere = (): boolean => { const now = raw(RUN); return now !== null && now !== knew }
/** A millimetre is as good as thirteen digits, and a quarter of their room. */
export function keep(k: Kept): void {
  if (elsewhere()) return
  const text = JSON.stringify(shorter({ ...k, s: { ...k.s, moments: k.s.moments.slice(-20) } }, 1e3))
  if (write(RUN, text)) knew = text
}
/** With this one nobody can begin. It lies beside, for whoever wants to know why, until another one does. */
export function putAside(): void {
  if (elsewhere()) return
  const was = raw(RUN)
  write(RUN, null)
  if (was) write(ASIDE, was)
}
export function kept(): Kept | null {
  knew = raw(RUN)
  const k = read(RUN) as Kept | null
  if (k && Number.isInteger(k.level) && k.level >= 0 && k.s?.ride && k.s.map && Array.isArray(k.s.found ?? [])) return k
  putAside()
  return null
}

/**
 * A run as it was left, maybe by an older version of the game. `fresh` begins one like it, `runs` goes on with it for a second: where it does not, he begins anew
 * where he last stood, with all of his hats.
 */
export function takeUp(w: World, k: Kept | null, fresh: (from?: State) => State, runs: (s: State) => void): State {
  if (!k || k.s.map !== w.map.id) return fresh(k?.s)
  try {
    const s = structuredClone(k.s)
    mend(w, s, fresh())
    // Whoever shut the page in the pause has come back to go on, and not to look at a window.
    Object.assign(s.game as Rules, { pause: null })
    const test = structuredClone(s)
    for (let i = 0; i < 60; i++) runs(test)
    if (test.ride.at.every(Number.isFinite)) return s
  } catch {
    // It is another game by now.
  }
  return fresh(k.s)
}

export interface Set extends Wishes { left: boolean }
export const set: Set = Object.assign(wishes, { left: false })
Object.assign(set, read(SET))
export function choose(what: Partial<Set>): void {
  Object.assign(set, what)
  write(SET, JSON.stringify(set))
}
