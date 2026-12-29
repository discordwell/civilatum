// What the page's address asks for. `?seed=` pins the dice, `?fixture=<name>` opens a named state, `?only=<part>`
// draws one part: the last two make a dev page, which never writes the player's save, best scores or preferences.
import { FIXTURES } from '../sim/fixtures'
import type { FixtureName } from '../sim/fixtures'
import { HAPPENINGS } from '../content/happenings'
import type { HappeningId } from '../content/happenings/script'

export function query(): URLSearchParams {
  return new URLSearchParams(typeof location === 'undefined' ? '' : location.search)
}

/** A hand-built state for building and checking screens, not the visitor's run. */
export function isDevSession(q = query()): boolean {
  return q.has('fixture') || q.has('only')
}

/** `?seed=<n>`, or a fresh roll. */
export function pickSeed(q = query()): number {
  return Number(q.get('seed')) || (Date.now() & 0x7fffffff)
}

export function urlFixture(q = query()): FixtureName | null {
  const f = q.get('fixture')
  return (FIXTURES as readonly string[]).includes(f ?? '') ? (f as FixtureName) : null
}

/** `&happening=<name>` beside a fixture: that one begins at once. */
export const urlHappening = (q = query()): HappeningId | null => HAPPENINGS.find((h) => h === q.get('happening')) ?? null
