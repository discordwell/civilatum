import type { Bare, Place } from '../types'
import { bareCoast } from './coast/bare'
import { bareExit } from './exit/bare'
import { bareFlips } from './flips/bare'
import { bareHeap } from './heap/bare'
import { plateFirst } from './plate/first'
import { bareRally } from './rally/bare'
import { ringFirst } from './ring/first'
import { bareRunner } from './runner/bare'
import { bareTrail } from './trail/bare'
import { bareUnder } from './under/bare'

// The island as Big Cheese's own page has it until its first picture is there (cheese/island.ts): all of its ground, and what stands where he begins. What
// stands in the other places is the larger part of the game. Whoever comes by a link does not wait for that: it comes while he rolls.

const later = (p: Bare): Place => ({ ...p, later: true, build() {} })
/** The same places in the same order as in index.ts, which says why it is this one. */
export const PLACES: readonly Place[] = [later(bareHeap), plateFirst, later(bareTrail), later(bareExit), later(bareCoast), later(bareFlips), later(bareRally), later(bareRunner), later(bareUnder), ringFirst]
export const FIRST: readonly string[] = PLACES.filter((p) => !p.later).map((p) => p.id)
