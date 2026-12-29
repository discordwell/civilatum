import type { Game } from '../../types'
import { EVENING, begin, keys, step, wake, type Evening } from './evening'
import { map, mapOf } from './map'

// Flip Lot: a red stunt car, a bounce that is far too high, and a very serious mouse who gets out at the top.

export type { Evening }

export const game: Game<Evening> = {
  id: 'flipLot', title: 'Flip Lot', map, maps: mapOf, ride: 'stunt', style: 'sunset',
  begin: (s, w, level, kept) => begin(s, w, level, kept),
  keep: (r) => r.best,
  input: keys,
  step: (r, s, w, key) => step(r, s, w, key),
  holds: (r) => r.phase === 'title',
  key: (r, _key, s) => wake(r, s),
  bot: () => ({ drive: 1 }),
  goal: (r) => ({ have: 1 + Number(r.total >= r.target) + Number(r.seen), need: 3, done: r.phase === 'won', unit: 'tens' }),
  showing: () => [],
}
void EVENING
