import type { Game } from '../../types'
import { bot } from './bot'
import { draw, hero } from './draw/scene'
import { eyeOf } from './eye'
import { ROUND } from './float'
import { begin, LINGER, step } from './game'
import { light } from './hours'
import { mapOf } from './map'
import { Over } from './Over'
import { pulled } from './road'
import type { Run } from './run'

/** Tier 1. It is 1985, and an ox called Greg goes west. */
export const game: Game<Run> = {
  id: 'trailWest',
  title: 'Trail West',
  map: mapOf(0),
  maps: mapOf,
  ride: 'wagon',
  style: '1985',
  begin,
  keep: (r) => ({ best: r.best }),
  step,
  input: pulled,
  draw: (r, sink, s, _w, shot) => draw(r, sink, s, shot),
  hero: (r, sink, s, _w, shot) => hero(r, sink, s, shot),
  eye: (r, s, w, _own, shape) => eyeOf(r, s, w, shape),
  // Under water the tune is dull; on the grey plate there is none.
  hear: (r) => ({ dull: (r.float.round?.t ?? 0) > ROUND.falls && r.float.round!.t < ROUND.under + 14 ? 1 : 0, hush: r.now === 'west' }),
  look: (r, s) => ({ style: '1985', weather: light(r, s) }),
  bot,
  goal: (r, s) => ({ have: Math.round(Math.max(0, Math.min(572, 286 - s.ride.at[0]))), need: 572, done: r.done, unit: 'metres' }),
  showing: (r, s) => s.bugs.filter((b) => (b === 'fuelBackwards' && r.fuel > 100) || (b === 'stopEverySecond' && (r.goods?.n ?? 0) > 1) || (b === 'riverFloor' && r.now === 'floats')),
  linger: LINGER,
  Over,
}
