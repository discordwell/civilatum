import type { Game } from '../../types'
import { LAPS } from './cups'
import { eye } from './eye'
import { MAPS } from './map'
import { begin, bot, keys, step } from './race'
import type { Rally } from './state'

export const coneRally: Game<Rally> = {
  id: 'coneRally', title: 'Cone Rally', map: MAPS[0], maps: (level) => MAPS[level % MAPS.length], ride: 'racer', style: 'toy',
  begin, step, bot, eye, input: (r, _s, _w, input) => keys(r, input),
  goal: (r) => ({ have: r.laps, need: LAPS, done: r.done > 0, unit: 'laps' }),
  linger: 9,
  showing: () => [],
}
