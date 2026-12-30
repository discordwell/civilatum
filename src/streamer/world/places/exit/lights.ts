import { box, dice, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { at, line } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { canopyFrame, PRICE_AT, PUMP_AT } from './desert'
import { HIGH } from './ground'
import { DRIPS, dripAt, EVERY } from './puddles'
import { bulb, BULBS, LOOSE, panel, PANELS } from './station'

// What moves at the filling station when nobody is there: a lamp with a loose contact that hums, bulbs that run round the board, moths, and drops from the edge of the roof.

/** How bright the loose lamp is: mostly on, then for a moment it cannot make up its mind. */
export function loose(tick: number): number {
  const t = tick % 420
  if (t > 96) return 1
  return dice(Math.floor(tick / 4) * 7) > 0.45 ? 1 : 0.15
}
const MOTHS = 7, wing = hex(0xffe9c2)
/** Round a light, each on a way of its own that never closes. */
function moths(s: Sink, st: State, f = PUMP_AT, high = 2.6, wide = 0.75, seed = 0): void {
  for (let i = 0; i < MOTHS; i++) {
    const t = st.tick / 60 + i * 9.7 + seed, a = t * (1.6 + 0.35 * (i % 4)) * (i % 2 ? 1 : -1), r = wide * (0.8 + 0.35 * Math.sin(t * 1.9 + i))
    const g = at(f, [Math.cos(a) * r, high + 0.3 * Math.sin(t * 2.3 + i * 2), Math.sin(a) * r], -a, Math.sin(t * 5) * 0.4)
    const flap = 0.9 * Math.sin(st.tick * 0.9 + i * 2)
    for (const k of [-1, 1]) box(s, at(at(g, [0, 0, 0], 0, k * flap), [0, 0, 0.055 * k]), [0.035, 0.004, 0.05], wing, STUFF.paper)
  }
}

const lights: Actor<Record<string, never>> = {
  id: 'exit-lights', at: [canopyFrame.o[0], HIGH, canopyFrame.o[2]], wakes: 70, seen: 190,
  begin: () => ({}),
  step(_me, s) {
    // One hears it before one sees which it is.
    if (s.tick % 420 === 2) say(s, 'buzz', 1, at(canopyFrame, [PANELS[LOOSE]![0], 6, PANELS[LOOSE]![1]]).o, 0.5)
  },
  draw(_me, s, st, shot) {
    panel(s, canopyFrame, LOOSE, loose(st.tick))
    // They run: every fourth one, and one that has been dead for years.
    for (const x of [-1, 1]) for (let i = 0; i < BULBS; i++) bulb(s, PRICE_AT, i, x, (i + Math.floor(st.tick / 14)) % 3 !== 0 && i !== 6)
    if (Math.hypot(shot.at[0] - PUMP_AT.o[0], shot.at[2] - PUMP_AT.o[2]) > 60) return
    moths(s, st)
    moths(s, st, at(canopyFrame, [PANELS[2]![0], 0, PANELS[2]![1]]), 5.6, 1.3, 31)
    // Each drop leaves the edge a second before its ring opens on the water (puddles.ts).
    for (let k = 1; k <= 3; k++) {
      const tick = Math.ceil(st.tick / EVERY) * EVERY + (k - 1) * EVERY, left = (tick - st.tick) / 60, which = dripAt(tick), [x, z, high] = DRIPS[which]!
      const fall = Math.sqrt(high / 4.9)
      if (left > fall) continue
      const t = fall - left, y = high - 4.9 * t * t
      line(s, turned([x, HIGH + y, z], 0), [0, 0, 0], [0, 0.05 + 0.03 * t, 0], 0.022, DROP, 4)
    }
  },
}
const DROP = hex(0xfff0d0)
export const theLights = (site: Site): void => site.actor(lights)
