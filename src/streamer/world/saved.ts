import { fillLacking, isObj } from '../builds/json'
import { diceOf } from './ride/dice'
import type { State, World } from './types'

const words = (all: unknown): boolean => Array.isArray(all) && all.every((v) => typeof v === 'string')
/** Metres from the middle of the island, or metres a second: further, or quicker, nobody has ever been. */
const MOST = 1e4
const near = (v: unknown): boolean => typeof v === 'number' && Math.abs(v) < MOST
/** Somewhere on this island, and not in nowhere. */
export const placed = (at: unknown): boolean => Array.isArray(at) && at.length === 3 && at.every(near)
/** A number so large that whoever counts up to it never gets there. */
const endless = (v: unknown): boolean => (typeof v === 'number' ? !(Math.abs(v) < 1e15) : typeof v === 'object' && v !== null && Object.values(v).some(endless))

/** A run one can go on with, as far as one can tell without trying: with a speed of 1e308 the page had stood still for good, and with rules that were a word he did (2026-12-31). `fresh` as for `mend`, which comes before. */
export function sound(s: State, fresh: State): boolean {
  const { ride } = s
  return typeof s.tick === 'number' && isObj(s.game) && words(s.hats) && words(s.found) && placed(ride.at) && near(ride.v) && !endless(s) && (ride.kind !== fresh.ride.kind || Object.entries(fresh.ride).every(([k, v]) => typeof v !== 'number' || typeof ride[k as keyof typeof ride] === 'number'))
}

/**
 * A run that was saved, maybe by an older version, as this one has it: whatever has been added since begins there as it does in a new one, which is
 * `fresh`. It says how each of the cast begins too.
 */
export function mend(w: World, s: State, fresh: State): void {
  // What he has knocked over he knows by its number. Since then something may have been set down on the island, and then a cone would lie where a can had: all of it stands again.
  if (s.of !== fresh.of) Object.assign(s, { loose: [], of: fresh.of })
  fillLacking(s, fresh)
  for (const a of w.actors) fillLacking(s.cast[a.id], a.begin(diceOf(s.seed, a.id)))
}
