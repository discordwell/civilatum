import { hero } from '../../hero'
import type { Game } from '../../types'
import { CUPS, LAPS } from './cups'
import { drawEnd } from './end'
import { Over } from './Over'
import { eye } from './eye'
import { MAPS } from './map'
import { begin, bot, keys, step } from './race'
import { drawFoam } from './quirks'
import { drawLamps, SKIES } from './weather'
import { drawStart } from './start'
import type { Rally } from './state'

export const coneRally: Game<Rally> = {
  id: 'coneRally', title: 'Cone Rally', map: MAPS[0], maps: (level) => MAPS[level % MAPS.length], ride: 'racer', style: 'toy',
  begin, step, bot, eye, input: keys,
  goal: (r) => ({ have: r.laps, need: LAPS, done: r.done > 0, unit: 'laps' }),
  linger: 9,
  // Only a storm has rain in it.
  look: (r) => ({ style: CUPS[r.cup].wet ? 'storm' : 'trash', weather: SKIES[r.cup] }),
  draw(r, sink, s, w) {
    drawStart(sink, r, s, w)
    drawFoam(sink, r, s)
    drawLamps(sink, r, s, w)
    drawEnd(sink, r, s, w)
  },
  hero(r, sink, s, w, shot) {
    hero(sink, s, w, shot)
    drawEnd(sink, r, s, w, true)
  },
  showing: () => [],
  holds: (r) => r.paused,
  key(r, key) {
    if (key === 'p' || key === 'P') r.paused = !r.paused
    else if (r.paused && (key === 'Enter' || key === ' ')) r.paused = false
  },
  Over,
}
