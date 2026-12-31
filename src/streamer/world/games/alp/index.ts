import { lightAt } from '../../alp/hours'
import { stillness } from '../../alp/now'
import { alp } from '../../alp/map'
import { himself } from '../../land/stage'
import type { Game, State } from '../../types'
import * as air from './air'
import { hands, type Hands } from './hands'
import { Over } from './Over'
import { begin, keep, key, keys, step } from './rules'
import type { Rules } from './state'
import * as wake from './wake'
import { eye } from './eye'

export type { Rules } from './state'

// The finished game: the alp (.drafts/streamer/FINISHED.md). What one does here nobody says: twelve bells hang about, each on top of something; whoever has rung them all has the great one before him, over the clouds.
//
//   rules.ts  the tick, and what is kept    wake.ts     the first minute        day.ts   the hour goes with the bells    struck.ts  a bell has rung, and one looks at it
//   air.ts    flashes, petals, birds        evening.ts  the great bell          help.ts  whoever tries five times        eye.ts     who has the picture     Over.tsx   title, keys, the strap

/** What the autopilot is about: beside the state, for it is nobody's business. */
const bots = new WeakMap<State, Hands>()
export const game: Game<Rules> = {
  id: 'alp', title: 'Big Cheese', map: alp, ride: 'wheel', style: 'alp',
  begin: (s, w, _level, kept) => begin(s, w, kept),
  keep, input: keys, step, eye, Over, key,
  holds: (r) => !!r.pause, esc: (r) => !!r.pause,
  bot(r, s, w) {
    let own = bots.get(s)
    if (!own) bots.set(s, (own = hands('average', s.seed)))
    return own(r, s, w)
  },
  draw: (_r, sink, s, w, shot) => air.draw(sink, s, w, shot),
  hero(r, sink, s, w, shot) { if (!r.first || !wake.hero(r.first, sink, s, w, shot)) himself(sink, w, s, shot, 'alp') },
  look(r, s, w) {
    const hour = lightAt(r.hour), { sun, glow } = hour.light, blade = sun && wake.sunOf(r.first, s, w, sun)
    // Out of the dark one sees it brighter than it is.
    return { style: 'alp', hour: blade && glow ? { ...hour, light: { ...hour.light, sun: blade, glow: [glow[0] * 1.7, glow[1] * 1.6, glow[2] * 1.4] } } : hour }
  },
  // The tune gets richer with each bell; while the great one sounds nobody plays.
  hear: (r, s) => ({ rich: r.eve && r.eve.is !== 'calls' ? 1 : (r.bells.length / 12) ** 0.8, ...(stillness(s) !== null && { hush: true }) }),
  goal: (r, _s) => ({ have: r.bells.length, need: Math.max(12, r.bells.length), done: false, unit: 'bells' }),
  showing: () => [],
}
