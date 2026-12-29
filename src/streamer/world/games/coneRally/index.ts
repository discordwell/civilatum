import type { Game } from '../../types'
import { LAPS } from './cups'
import { fieldOf } from './field'
import { MAPS } from './map'
import { begin, bot, keys, step } from './race'
import type { Rally } from './state'

export const coneRally: Game<Rally> = {
  id: 'coneRally', title: 'Cone Rally', map: MAPS[0], maps: (level) => MAPS[level % MAPS.length], ride: 'racer', style: 'toy',
  begin, step, bot, input: (r, _s, _w, input) => keys(r, input),
  goal: (r) => ({ have: r.laps, need: LAPS, done: r.done > 0, unit: 'laps' }),
  linger: 9,
  // Dull inside the giant cone, out of breath on the last lap.
  hear: (r, s) => ({ dull: r.s % 520 > 136 && r.s % 520 < 176 ? 0.75 : 0, rush: r.laps === LAPS - 1 && !r.done ? 1 : 0,
    motors: fieldOf(s)?.ducks.map(({ who, car }) => ({ id: who, motor: 'racer', at: car.at, v: car.v })) }),
  showing: () => [],
}
