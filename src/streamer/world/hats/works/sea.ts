import { add, ball } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { waterAt } from '../../ride/water'
import { STUFF, type Look, type State } from '../../types'
import { eases, type Work } from './work'

// Two for the water.

/** How far under water he is, in metres, where he rolls on its ground; 0 anywhere else. */
export const sunk = (s: State): number => (s.top?.id === 'fish' ? s.top.n : 0)

/** With a goldfish bowl on his head he has his air with him: the cheese rolls on along the bottom of the sea. */
export const fish: Work = {
  id: 'fish',
  rides(me, s, w, r, c) {
    c.deep = true
    const level = waterAt(w, r.at[0], r.at[2])
    const was = me.n
    me.n = level === null ? 0 : Math.max(0, level - r.at[1])
    eases(me, me.n > 2, 0.1, 0.1)
    if (was < 1.6 && me.n >= 1.6) say(s, 'splash', 3, r.at, 0.7)
    if (me.n < 2) return
    // The water carries a part of him.
    c.light = 0.45
    c.falls = 5
    if (s.tick % 50 === 0) say(s, 'bubble', 1, r.at, 0.5)
  },
  draws(sink, me, s, _shot, top) {
    if (me.on < 0.3) return
    for (let i = 0; i < 12; i++) {
      const u = (s.tick / 90 + i * 0.283) % 1, a = i * 2.4
      const k = (0.05 + 0.09 * ((i * 0.37) % 1)) * Math.min(1, u * 5) * (u > 0.94 ? 0.3 : 1)
      if (4.5 * u > me.n) continue
      ball(sink, { o: add(top.o, [Math.cos(a + u * 3) * (0.2 + 0.4 * u), 4.5 * u, Math.sin(a + u * 3) * (0.2 + 0.4 * u)]), x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [k, k, k], [0.85, 1, 1], STUFF.gloss, 7)
    }
  },
}
/** Whether the eye has gone under after him: isle/eyes.ts says it with every picture. */
export const eyeUnder = new WeakMap<State, boolean>()
/** Down there the light is green, and one does not see far. */
export function sunkLook(s: State): Look | null {
  if (!sunk(s) || !eyeUnder.get(s)) return null
  return { weather: { top: [0.05, 0.42, 0.55], low: [0.07, 0.5, 0.58], sun: [0.2, 1, 0.15], glow: [0.62, 0.95, 0.9], shade: [0.2, 0.5, 0.62], haze: [4, 58], clouds: -0.25, rain: 0 } }
}

/** A duck cannot sink, and is quicker than anybody. */
export const duck: Work = {
  id: 'duck',
  rides(me, s, _w, r, c) {
    c.swims = 10
    const on = r.wet > 0.4 && !s.fall
    eases(me, on, 0.2, 0.1)
    if (!on) return
    r.log = undefined
    if (me.n++ % 46 === 0 && Math.abs(r.v) > 3) say(s, 'quack', 1, r.at, 0.6, 'hat')
  },
}
