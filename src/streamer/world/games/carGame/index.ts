import type { Game, State } from '../../types'
import { bot } from './bot'
import { eye } from './eye'
import { draw, sign } from './draw'
import { hero, huge } from './huge'
import { look } from './light'
import { mapOf } from './map'
import { Over } from './Over'
import { planOf } from './plan'
import { holds, steered, step } from './rules'
import { START } from './lanes'
import { begin, carOf, type Kept, type Rules } from './state'

/** When one can see that it is broken. */
const SHOWS: Record<string, (r: Rules, s: State) => boolean> = {
  fallThrough: (_, s) => !!carOf(s).bug.hole || s.moments.some((m) => m.kind === 'sky' && s.tick - m.tick < 60),
  wheelsOff: (_, s) => carOf(s).lost.length > 0,
  hornStuck: (r) => r.mouth.kind === 'beep',
  steerInverted: (_, s) => Math.abs(s.input.lean) > 0.4 && Math.abs(carOf(s).v) > 4,
  cameraStuck: (r, s) => r.began !== null && Math.hypot(carOf(s).at[0] - START.at[0], carOf(s).at[2] - START.at[2]) > 25,
  reverseOnly: (_, s) => carOf(s).v < -3,
  hugeCar: (r) => r.began !== null,
}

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
  hero(r, sink, s, w, shot) {
    hero(sink, s, w, shot)
    if (huge(s)) sign(r, sink, s)
  },
  bot,
  goal: (r) => ({ have: r.greens, need: 3, done: r.scene === 'won', unit: planOf(r.round).flight ? 'hits' : 'green things' }),
  eye: (r, s, _w, behind, shape) => eye(r, s, behind, shape),
  look,
  hear: (r) => ({ band: 'mouth', mouth: r.mouth }),
  showing: (r, s) => s.bugs.filter((id) => SHOWS[id]?.(r, s)),
  Over,
}
