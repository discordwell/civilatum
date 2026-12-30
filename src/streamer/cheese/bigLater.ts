import type { Rules } from '../world/games/bigCheese/rules'
import { HOURS, lightAt } from '../world/isle/story/hour'
import { island } from '../world/land/island'
import { himself } from '../world/land/stage'
import type { Game } from '../world/types'
import type * as All from './big'
import { onward } from './film'

// Big Cheese until it is there. In the first seconds nobody needs its rules: he rolls along a road, and whoever takes him over then rolls on. So the page has only this much of it until its
// first picture, and `begun` in game.ts puts the whole of it in its place, together with the rest of the island. What the game learns belongs into the whole one.

let all: typeof All | null = null
export const here: typeof All.here = () => all !== null
export const fetchBig: typeof All.fetchBig = () => import('./big').then((m) => { all = m })
export const pauseFoot: typeof All.pauseFoot = (asked) => all!.pauseFoot(asked)

const morning = { hour: lightAt(HOURS.morning) }
const early: Game<Rules> = {
  id: 'bigCheese', title: 'Big Cheese', map: island, ride: 'wheel', style: 'trash',
  begin: () => ({ level: 0, pause: null, open: null, tour: null, end: null, won: false }) as unknown as Rules,
  step() {},
  look: () => morning,
  hero: (_r, sink, s, w, shot) => himself(sink, w, s, shot, 'trash'),
  bot: (_r, s) => onward(s),
  goal: () => ({ have: 0, need: 1, done: false }),
  showing: () => [],
}
const now = (): Game<Rules> => all?.big ?? early
export const big: typeof All.big = {
  ...early,
  maps: (level) => now().maps?.(level) ?? island,
  begin: (s, w, level, kept) => now().begin(s, w, level, kept),
  input: (r, s, w, i) => now().input?.(r, s, w, i) ?? i,
  step: (r, s, w, i) => now().step(r, s, w, i),
  key: (r, k, s, w) => now().key?.(r, k, s, w),
  holds: (r, s) => now().holds?.(r, s) ?? false,
  hear: (r, s, w) => now().hear?.(r, s, w) ?? null,
  eye: (r, s, w, own, shape) => now().eye?.(r, s, w, own, shape) ?? null,
  look: (r, s, w, wide) => now().look?.(r, s, w, wide) ?? null,
  draw: (r, sink, s, w, shot) => now().draw?.(r, sink, s, w, shot),
  hero: (r, sink, s, w, shot) => now().hero!(r, sink, s, w, shot),
  bot: (r, s, w) => now().bot(r, s, w),
  get Over() { return now().Over },
}
