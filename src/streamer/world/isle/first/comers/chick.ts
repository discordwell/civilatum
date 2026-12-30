import { say } from '../../../ride/moments'
import { giftsOf } from '../../pocket/rules'
import { call } from '../../pocket/flock'
import type { ComerKind } from '../comers'
import { byHim } from '../feet'
import { roomFor } from './move'

// A duckling has seen him, takes him for its mother, and goes along for a while: it is one of those who follow the rubber duck (pocket/flock.ts), and nobody has called it.

/** Ticks it goes along. */
const STAYS = 60 * 13
export const chick: ComerKind = {
  can: (s, w) => s.ride.kind === 'wheel' && s.ride.v > 1.5 && !s.gifts?.flock && roomFor(s, w, 3, 2.6),
  begin(_c, s) {
    if (s.ride.kind !== 'wheel') return
    const g = giftsOf(s)
    g.lone = s.tick + STAYS
    call(s, s.ride)
    say(s, 'peep', 2, byHim(s, 8, 4), 1, 'duckling')
  },
  // Now it is the flock's.
  step: (c, s) => s.tick - c.tick < 150,
}
