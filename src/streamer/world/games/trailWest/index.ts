import type { Game, Input, State, World } from '../../types'
import { draw, hero } from './draw/scene'
import { eyeOf } from './eye'
import { begin, step } from './game'
import { trailwest } from './map'
import { Over } from './Over'
import { pulled } from './road'
import type { Run } from './run'

/** Tier 1. It is 1985, and an ox called Greg goes west. */
export const game: Game<Run> = {
  id: 'trailWest',
  title: 'Trail West',
  map: trailwest,
  ride: 'wagon',
  style: '1985',
  begin,
  step: (r: Run, s: State, w: World, key: Input) => step(r, s, w, { drive: key.drive ?? 0, lean: key.lean ?? 0, jump: !!key.jump, squeak: !!key.squeak }),
  input: pulled,
  draw: (r, sink, s, _w, shot) => draw(r, sink, s, shot),
  hero: (r, sink, s, _w, shot) => hero(r, sink, s, shot),
  eye: (r, s, w) => eyeOf(r, s, w),
  look: () => ({ style: '1985' }),
  bot: () => ({}),
  goal: (r, s) => ({ have: Math.round(Math.max(0, Math.min(560, 270 - s.ride.at[0]))), need: 560, done: r.done, unit: 'metres' }),
  showing: () => [],
  linger: 11,
  Over,
}
