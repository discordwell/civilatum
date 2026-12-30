import { add } from '../../../deadwatch/ending/mesh'
import { cone } from '../../../roll/props/road'
import { hero } from '../../hero'
import { frameOf, HUGE } from '../../ride/cars'
import type { Game } from '../../types'
import { drawClouds, showing } from './bugs'
import { CUPS, lapsOf } from './cups'
import { drawEnd, drawUnder } from './end'
import { Over } from './Over'
import { eye } from './eye'
import { hear } from './hear'
import { MAPS } from './map'
import { begin, bot, keys, step } from './race'
import { drawFoam } from './quirks'
import { beamsOf, drawLamps, SKIES } from './weather'
import { drawStart } from './start'
import type { Rally } from './state'

export const coneRally: Game<Rally> = {
  id: 'coneRally', title: 'Cone Rally', map: MAPS[0], maps: (level) => MAPS[level % MAPS.length], ride: 'racer', style: 'toy',
  begin, step, bot, eye, input: keys,
  goal: (r) => ({ have: r.laps, need: lapsOf(r.cup), done: r.done > 0, unit: 'laps' }),
  linger: 9,
  // Only a storm has rain in it.
  look: (r, s) => ({ style: CUPS[r.cup].wet ? 'storm' : 'trash', weather: { ...SKIES[r.cup], rain: r.roof ? 0 : SKIES[r.cup].rain }, beams: beamsOf(r, s) }),
  draw(r, sink, s, w) {
    drawStart(sink, r, s, w)
    drawFoam(sink, s)
    drawClouds(sink, r, s)
    drawLamps(sink, r, s)
    drawEnd(sink, r, s, w)
  },
  hero(r, sink, s, w, shot) {
    if (drawUnder(sink, r, s)) return drawEnd(sink, r, s, w, true)
    const top = hero(sink, s, w, shot)
    if (r.coned > 0 && s.ride.kind === 'car' && !s.fall) {
      // It has come down over his helmet; he drives on with it.
      const u = Math.min(1, (s.tick - r.coned) / 16), f = frameOf(s.ride), big = s.bugs.includes('hugeCar') ? HUGE : 1
      cone(sink, { ...f, o: add(top, f.y, big * (3 * (1 - u * u) - 0.36 + 0.03 * Math.sin(s.tick * 0.7))) }, 0.92 * big)
    }
    drawEnd(sink, r, s, w, true)
  },
  showing,
  hear,
  keep: (r) => r.records,
  holds: (r) => r.paused,
  key(r, key) {
    // The ending has nine seconds and no more: a cone before it would hide it.
    if (r.done) return
    if (key === 'p' || key === 'P') r.paused = !r.paused
    else if (r.paused && (key === 'Enter' || key === ' ')) r.paused = false
  },
  Over,
}
