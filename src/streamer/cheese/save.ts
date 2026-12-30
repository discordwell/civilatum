import { shorter } from '../builds/json'
import { mend } from '../world/saved'
import type { State, World } from '../world/types'
import type { Rules } from './game'
import { wishes, type Wishes } from '../world/wishes'

// What this browser keeps: the run as it stands, and what one has chosen in the pause. Nothing of it goes anywhere.

const RUN = 'big-cheese/run', SET = 'big-cheese/set'

function read(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}
function write(key: string, what: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(what))
  } catch {
    // Full, or shut: then he begins anew next time.
  }
}

/** A run and how often the button on the top has been reached before it. `of`: by which island what he has knocked over is numbered. */
export interface Kept { level: number; s: State; of?: number }
/** Another number when the places are built in another order (cheese/island.ts): then everything that lay about stands again. */
const ISLAND = 2
/** A millimetre is as good as thirteen digits, and a quarter of their room. */
export const keep = (k: Kept): void => write(RUN, shorter({ ...k, of: ISLAND, s: { ...k.s, moments: k.s.moments.slice(-20) } }, 1e3))
export function forget(): void {
  try {
    localStorage.removeItem(RUN)
  } catch {
    // Shut: there is nothing to forget.
  }
}
export function kept(): Kept | null {
  const k = read(RUN) as Kept | null
  if (!k || typeof k.level !== 'number' || !k.s?.ride || !k.s.map) return null
  return k.of === ISLAND ? k : { ...k, s: { ...k.s, loose: [] } }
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
  write(SET, set)
}
