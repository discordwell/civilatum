import type { Game } from '../../types'
import { bot } from './bot'
import { eye, look } from './eye'
import { draw } from './draw'
import { mapOf } from './map'
import { Over } from './Over'
import { planOf } from './plan'
import { holds, steered, step } from './rules'
import { begin, type Kept, type Rules } from './state'

/** CAR GAME (1): cardboard with its name on it, and a mouse who believes it. */
export const game: Game<Rules> = {
  id: 'carGame', title: 'CAR GAME (1)', map: mapOf(0), maps: mapOf, ride: 'card', style: 'card', linger: 7,
  begin(s, _w, level, kept) {
    // If all it can do is go backwards, he has turned it round.
    if (s.bugs.includes('reverseOnly')) s.ride.yaw = Math.PI
    return begin(level, kept as Kept | undefined)
  },
  keep: (r): Kept => ({ best: r.best }),
  input: (r, s, _w, input) => steered(r, s, input),
  step,
  holds,
  draw: (r, sink, s) => draw(r, sink, s),
  bot,
  goal: (r) => ({ have: r.greens, need: 3, done: r.scene === 'won', unit: planOf(r.round).flight ? 'hits' : 'green things' }),
  eye: (r, s, _w, behind) => eye(r, s, behind),
  look,
  hear: (r) => ({ band: 'mouth', mouth: r.mouth }),
  showing: (_r, s) => s.bugs,
  Over,
}
