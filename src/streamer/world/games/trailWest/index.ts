import type { Game, Input, State, World } from '../../types'
import { bot } from './bot'
import { draw, hero } from './draw/scene'
import { eyeOf } from './eye'
import { ROUND } from './float'
import { begin, step } from './game'
import { light } from './hours'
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
  look: (r) => ({ style: '1985', weather: light(r) }),
  // Under water the tune is an octave lower; on the grey plate there is none.
  hear: (r) => ({ dull: r.float.round && r.float.round.t > ROUND.falls && r.float.round.t < ROUND.up ? 1 : 0, band: r.now === 'west' ? 'none' : 'beeps' }),
  bot,
  goal: (r, s) => ({ have: Math.round(Math.max(0, Math.min(572, 286 - s.ride.at[0]))), need: 572, done: r.done, unit: 'metres' }),
  showing: () => [],
  linger: 11,
  Over,
}
