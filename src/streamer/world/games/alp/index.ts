import { lightAt } from '../../alp/hours'
import { gapOf } from '../../alp/places/yard/door'
import { GREAT } from '../../alp/bells'
import { alp } from '../../alp/map'
import { himself } from '../../land/stage'
import type { Game, State } from '../../types'
import * as air from './air'
import { hands, type Hands } from './hands'
import { Over } from './Over'
import { begin, keep, key, keys, step } from './rules'
import { pilots, watched } from './shots'
import type { Rules } from './state'
import * as wake from './wake'
import { eye } from './eye'

export type { Rules } from './state'

// The finished game: the alp (.drafts/streamer/FINISHED.md). What one does here nobody says: twelve bells hang about, each on top of something; whoever has rung them all has the great one before him, over the clouds.
//
//   rules.ts  the tick, and what is kept    wake.ts     the first minute        day.ts   the hour goes with the bells    struck.ts  a bell has rung, and one looks at it
//   air.ts    flashes, petals, birds        evening.ts  the great bell          help.ts  whoever tries five times     guide.ts  the jackdaw shows him the next one        eye.ts     who has the picture     Over.tsx   title, keys, the strap

/** What the autopilot is about: beside the state, for it is nobody's business. */
const bots = new WeakMap<State, Hands>()
export const game: Game<Rules> = {
  id: 'alp', title: 'Big Cheese', map: alp, ride: 'wheel', style: 'alp',
  begin: (s, w, _level, kept) => begin(s, w, kept),
  keep, input: keys, step, eye, Over, key,
  holds: (r) => !!r.pause, esc: (r) => !!r.pause, indoors: (r) => r.first?.is === 'sleeps',
  bot(r, s, w) {
    let own = bots.get(s)
    if (!own) bots.set(s, (own = hands('average', s.seed)))
    const keys = own(r, s, w), me = own
    pilots.set(s, { tick: s.tick, ...own.goes, way: () => me.way(s, w) })
    return keys
  },
  alone: watched,
  draw: (_r, sink, s, w, shot) => air.draw(sink, s, w, shot),
  hero(r, sink, s, w, shot) { if (!r.first || !wake.hero(r.first, sink, s, w, shot)) himself(sink, w, s, shot, 'alp') },
  look: (r, s) => ({ style: 'alp', hour: lightAt(r.hour), gap: gapOf(s) }),
  // With each bell one more plays; what comes of the great one the band knows by itself (noise/alp/band.ts); and at home they play for everybody.
  hear: (r) => ({ band: 'alp', bells: r.eve && r.eve.is !== 'calls' ? 12 : r.bells.filter((id) => id !== GREAT).length, plays: r.eve?.is === 'feast' }),
  goal: (r, _s) => ({ have: r.bells.length, need: Math.max(12, r.bells.length), done: false, unit: 'bells' }),
  showing: () => [],
}
