import type { Rules } from '../world/games/bigCheese/rules'
import { HOURS, lightAt } from '../world/isle/story/hour'
import { island } from '../world/land/island'
import { PRESS } from '../world/isle/trashkeys'
import { himself } from '../world/land/stage'
import { standsStill } from '../world/ride'
import type { Game } from '../world/types'
import type * as All from './big'
import { onward } from './film'
import { fetchHim } from './himLater'

// Big Cheese until it is there. In the first seconds nobody needs its rules: he rolls along a road, and whoever takes him over then rolls on. So the page has only this much of it until its
// first picture, and `whole` in game.ts puts the rest in its place, together with the rest of the island. What the game learns belongs into the whole one.

let all: typeof All | null = null
/** It is not enough that they have come: a run that began without them has nothing for them to work on until `whole` has given it that. */
export const here: typeof All.here = (r) => !!all && !!r.odd
export const fetchBig: typeof All.fetchBig = () => Promise.all([import('./big'), fetchHim()]).then(([m]) => { all = m })
export const pauseEye: typeof All.pauseEye = (...from) => all?.pauseEye(...from) ?? null
export const trash: typeof All.trash = () => all?.trash() ?? null
export const wakes: typeof All.wakes = (s) => all?.wakes(s)
export const looksOn: typeof All.looksOn = (s) => all?.looksOn(s)
export const climbOf: typeof All.climbOf = (s) => all?.climbOf(s) ?? null
/** Another round there is only once the button on the top has been down. */
export const wordsOf: typeof All.wordsOf = (level) => all!.wordsOf(level)

const morning = { hour: lightAt(HOURS.morning) }
const early: Game<Rules> = {
  id: 'bigCheese', title: 'Big Cheese', map: island, ride: 'wheel', style: 'trash',
  begin: () => ({ level: 0, pause: null, open: null, tour: null, end: null, won: false }) as unknown as Rules,
  // His eye goes over to him then, as it does in every pause.
  step: (r, s) => { if (r.pause) standsStill(s) },
  look: () => morning,
  hero: (_r, sink, s, w, shot) => himself(sink, w, s, shot, 'trash'),
  bot: (_r, s) => onward(s),
  goal: () => ({ have: 0, need: 1, done: false }),
  // He can be stopped from the first picture on: then everything stands still, and what is missing has nearly all of the time (Pause.tsx `Opens`).
  key(r, k) {
    if (/^p$/i.test(k)) r.pause = r.pause ? null : { windows: 1, sure: 0 }
    else if (k === 'Enter' || k === 'Escape' || k === PRESS.resume) r.pause = null
  },
  holds: (r) => r.pause !== null,
  showing: () => [],
}
const of = (r: Rules): Game<Rules> => (here(r) ? all!.big : early)
export const big: typeof All.big = {
  ...early,
  maps: (level) => all?.big.maps?.(level) ?? island,
  begin: (s, w, level, kept) => (all?.big ?? early).begin(s, w, level, kept),
  input: (r, s, w, i) => of(r).input?.(r, s, w, i) ?? i,
  step: (r, s, w, i) => of(r).step(r, s, w, i),
  key: (r, k, s, w) => of(r).key?.(r, k, s, w),
  keep: (r, s) => of(r).keep?.(r, s),
  holds: (r, s) => of(r).holds?.(r, s) ?? false,
  hear: (r, s, w) => of(r).hear?.(r, s, w) ?? null,
  eye: (r, s, w, own, shape) => of(r).eye?.(r, s, w, own, shape) ?? null,
  look: (r, s, w, wide) => of(r).look?.(r, s, w, wide) ?? null,
  draw: (r, sink, s, w, shot) => of(r).draw?.(r, sink, s, w, shot),
  hero: (r, sink, s, w, shot) => of(r).hero!(r, sink, s, w, shot),
  bot: (r, s, w) => of(r).bot(r, s, w),
  get Over() { return all?.big.Over },
}
