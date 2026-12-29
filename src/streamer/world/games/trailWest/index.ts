import type { Game, Input, State, World } from '../../types'
import { draw } from './draw/scene'
import { eyeOf } from './eye'
import { begin, step } from './game'
import { EGA, trailwest } from './map'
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
  draw: (r, sink, s, _w, shot) => draw(r, sink, s, shot),
  eye: (r, s, w) => eyeOf(r, s, w),
  look: () => ({ style: '1985' }),
  bot: () => ({}),
  goal: () => ({ have: 0, need: 560, done: false }),
  showing: () => [],
}
void EGA
