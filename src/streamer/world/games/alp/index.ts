import { alp } from '../../alp/map'
import { bellsOf, GREAT } from '../../alp/bells'
import { pilot } from '../../land/pilot'
import { himself } from '../../land/stage'
import type { Game, State } from '../../types'
import * as air from './air'
import { lightOf } from './day'
import { Over } from './Over'
import { begin, keep, keys, step } from './rules'
import type { Rules } from './state'
import * as wake from './wake'
import { eye } from './eye'

export type { Rules } from './state'

// The finished game: the alp (.drafts/streamer/FINISHED.md). What one does here nobody says: twelve bells hang about, each on top of something; whoever has rung them all has the great one before him, over the clouds.
//
//   rules.ts  the tick, and what is kept    wake.ts     the first minute        day.ts   the hour goes with the bells    struck.ts  a bell has rung, and one looks at it
//   air.ts    flashes, petals, birds        evening.ts  the great bell          help.ts  whoever tries five times        eye.ts     who has the picture     Over.tsx   title, keys, the strap

/** The autopilot's own memory of the way: beside the state, for it is nobody's business. */
const hands = new WeakMap<State, ReturnType<typeof pilot>>()
export const game: Game<Rules> = {
  id: 'alp', title: 'Big Cheese', map: alp, ride: 'wheel', style: 'alp',
  begin: (s, w, _level, kept) => begin(s, w, kept),
  keep, input: keys, step, eye, Over,
  bot(_r, s, w) {
    let own = hands.get(s)
    if (!own) hands.set(s, (own = pilot()))
    return own(w, s)
  },
  draw: (_r, sink, s, w, shot) => air.draw(sink, s, w, shot),
  hero(r, sink, s, w, shot) { if (!r.first || !wake.hero(r.first, sink, s, w, shot)) himself(sink, w, s, shot, 'alp') },
  look: (r) => ({ style: 'alp', hour: lightOf(r.day.now) }),
  goal: (r, _s) => ({ have: r.bells.length, need: Math.max(12, r.bells.length), done: false, unit: 'bells' }),
  showing: () => [],
}
void bellsOf
void GREAT
