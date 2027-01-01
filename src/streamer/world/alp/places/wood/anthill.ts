import { dice, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { skin, steps } from './net'
import { ANTHILL } from './plan'

// The hill of the wood ants: needles, thousands and thousands, each carried there by somebody; steep in the middle, round on top, its foot runs out flat, open towards the morning. It never lies still. The ants on it are the painter's (draw/alp/grove/ants.ts): he asks `alarmed` how much they have to run.

const HILL = 'wood.ants'
const { x: X, z: Z, r: R, high: HIGH } = ANTHILL
/** How high it is so far from its middle, as a part of its height: the painter's ants go by the same line. */
export const slopes = (d: number): number => (d >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * d ** 1.12))
interface Me { hit: number }
/** Seconds since somebody ran into it; a great many for never. */
export const alarmed = (s: State): number => { const me = s.cast[HILL] as Me | undefined; return me?.hit ? (s.tick - me.hit) / 60 : 1e4 }

function hill(s: Sink, land: (x: number, z: number) => number, n: number, more: number): void {
  const paint: RGB = [0.4, 0.37, 0.34]
  skin(s, {
    cols: n, rows: steps(Math.round(n / 2)), round: true, stuff: ALP.duff, paint: (u, v) => { const k = 0.85 + 0.3 * dice(Math.floor(u * n) * 7 + Math.floor(v * 20)); return [paint[0] * k, paint[1] * k, paint[2] * k] },
    at: (u, v) => {
      const a = -u * 2 * Math.PI, d = v * 1.12, x = X + Math.cos(a) * d * R, z = Z + Math.sin(a) * d * R
      return [x, land(x, z) - 0.25 * rise(0.9, 1.1, d) + HIGH * slopes(d) * more + (hills(x / 1.7, z / 1.7, 87) * 0.3 + hills(x / 0.6, z / 0.6, 88) * 0.09) * rise(1.05, 0.7, d) * more, z]
    },
  })
}
export function anthill(site: Site): void {
  site.draw((s) => hill(s, site.land, 64, 1), { floor: 'dirt', seen: 420 })
  // It gives: he sinks in by a hand.
  site.draw((s) => hill(s, site.land, 26, 0.955), { solid: 'only', floor: 'dirt' })
  const at: V3 = [X, site.land(X, Z), Z]
  site.actor<Me>({
    id: HILL, at, wakes: 90, seen: 1, begin: () => ({ hit: 0 }),
    step(me, s) {
      const [x, , z] = s.ride.at, d = Math.hypot(x - X, z - Z)
      if (d > R * 1.02 || s.ride.air > 20) return
      if (!me.hit || s.tick - me.hit > 400) say(s, 'ants', 2, s.ride.at, 0.7)
      me.hit = s.tick
    },
    draw() { /* The painter of the wood does. */ },
  })
}
/** For each ant four numbers of its own: the round it goes, where on it, how fast, how large. */
export const ANT = 4
export function colony(): Float32Array {
  const out: number[] = []
  for (let i = 0; i < 560; i++) out.push(dice(i * 1.7), dice(i * 3.1 + 5), mix(0.6, 1.5, dice(i * 5.3 + 2)), mix(0.75, 1.15, dice(i * 7.7 + 1)))
  return Float32Array.from(out)
}
/** The ground under the hill, as a plane: the height in its middle, and metres up for one to the east and to the south. */
export function lies(y: (x: number, z: number) => number): readonly [number, number, number] {
  return [(y(X - R * 0.7, Z) + y(X + R * 0.7, Z) + y(X, Z - R * 0.7) + y(X, Z + R * 0.7)) / 4, (y(X + R * 0.8, Z) - y(X - R * 0.8, Z)) / (1.6 * R), (y(X, Z + R * 0.8) - y(X, Z - R * 0.8)) / (1.6 * R)]
}
