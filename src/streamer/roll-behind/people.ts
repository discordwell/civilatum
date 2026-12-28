// Two people at the keys, for roll.check.ts: what a run is like for somebody who has never played, and for somebody
// who plays now and then.
import type { Hands } from './bot'

export const PEOPLE: Record<'beginner' | 'average', Hands> = {
  /** Slow, too hard on the keys, and holds the jump by guess. */
  beginner: { react: 0.35, gain: 1.5, dead: 0.1, press: 0.16, timing: 0.2, thunk: 0, judges: false, short: 0.1,
    drift: 0.12, dare: 0.02 },
  average: { react: 0.22, gain: 1.15, dead: 0.07, press: 0.1, timing: 0.1, thunk: 0.4, judges: true, short: 0.35,
    drift: 0.05, dare: 0.02 },
}
