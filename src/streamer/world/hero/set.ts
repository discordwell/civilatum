import { box, hex, turned, WORLD } from '../../deadwatch/ending/mesh'
import { at, gold, ink, lathe, line, red, sides, tau, white } from '../../roll/props/kit'
import { world } from './demo'
import { landing } from './mark'
import type { Sink, State } from '../types'

/** Scenery for the proof only. Keep it outside the mouse's paper edge. */
export function set(m: Sink, s: State, stand: boolean) {
  const r = s.ride
  const wagon = r.kind === 'car' && r.model === 'wagon'
  const car = r.kind === 'car'
  const water = r.kind === 'wheel' && r.at[1] < 0
  const slope = r.kind === 'wheel' && r.up[0] < 0
  const radius = s.foot ? 1.37 : wagon ? 6.51 : car ? 4.3 : s.fall ? 3.64 : 1.88
  const x = wagon ? 2.3 : 0
  const y = s.rail || slope ? -0.94 : 0
  landing(m, s, world)
  if (stand) {
    const f = turned([x, y, 0], 0)
    lathe(m, f, [[-0.24, radius, ink], [-0.19, radius + 0.06, red], [-0.06, radius + 0.06, white],
      [0, radius, water ? hex(0x399ecc) : white]], white, 64)
    for (let i = 0; i < 24; i++) {
      const mark = at(f, [0, 0, 0], i * tau / 24)
      box(m, at(mark, [radius - 0.11, 0.002, 0]), [0.063, 0.004, 0.025], i % 6 ? gold : red)
    }
  }
  if (s.rail) {
    line(m, WORLD, [-1.64, -0.045, 0], [1.64, -0.045, 0], 0.047, ink)
    for (const d of sides) {
      box(m, turned([d * 1.59, -0.53, 0], 0), [0.09, 0.52, 0.1], red)
      box(m, turned([d * 1.59, -0.1, 0], 0), [0.1, 0.093, 0.13], gold)
    }
  }
  if (slope) {
    box(m, turned([0, -0.06, 0], 0, 0, 0.4115), [1.85, 0.06, 0.64], red)
    for (const d of sides) box(m, turned([1.41, -0.235, 0.45 * d], 0), [0.078, 0.71, 0.067], ink)
  }
  let from = 0
  if (water) {
    if (!stand) box(m, turned([0, -0.009, 0], 0), [32, 0.01, 32], hex(0x3daddc), 4)
    if (!stand) from = m.n
    for (let i = 0; i < 8; i++) {
      const a = i * tau / 8
      const dash = turned([0, 0, 0], a)
      const ripple = 1.07 + 0.27 * Math.sin(s.tick * 0.13 + i * 0.44) ** 2
      box(m, at(dash, [ripple, 0.009, 0]), [0.028, 0.008, 0.11 + i * 0.011], white)
    }
  }
  return { x, y, radius, car, water, from }
}
