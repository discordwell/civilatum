import { add, dice, mul, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Actor, Site, State } from '../../../types'
import { burning, standing } from '../../lanterns'
import { ALP } from '../../stuff'
import { doorOf, leafOf } from './door'
import { DOOR, FLOOR } from './stone'

// Somebody lives here. When it is night a lantern burns on the floor of the cellar, a little aside from the way in, and nobody has ever seen who has set it down. Its light stands under the door and in the gap beside the leaf, as wide as
// that is open, and falls from there over the flagstones.

const STANDS: V3 = [17.9, FLOOR, 37.6], YAW = 1.1
/** From how much of a night on, and when all of it is there (alp/hours.ts: at the red of the evening it is 0.12). */
const DUSK = [0.2, 0.42] as const
const much = (s: State): number => Math.max(0, Math.min(1, ((s.night ?? 0) - DUSK[0]) / (DUSK[1] - DUSK[0]))) * (0.97 + 0.03 * Math.sin(s.tick * 0.19) * Math.sin(s.tick * 0.071))
const SHINES: RGB = [0.62, 0.3, 0.095]

const home: Actor<Record<string, never>> = {
  id: 'yard.home', at: [14, FLOOR + 2, DOOR.out], wakes: 130, seen: 150,
  begin: () => ({}),
  step() {},
  lamps(_me, s) {
    const k = much(s)
    if (k < 0.01) return []
    const { tip } = leafOf(doorOf(s)), from = Math.max(DOOR.from, Math.min(DOOR.to - 0.2, tip[0]))
    const ajar = from > DOOR.to - 2
    // Through a gap as narrow as that comes next to nothing: then it is what creeps out under the leaf that lights the stones before it.
    return ajar ? [{ at: [14.8, FLOOR + 0.75, DOOR.out + 2.4], much: 4.4 * k, small: 0.4 }] : [{ at: add(STANDS, [0, 1.6, 0]), much: 8.5 * k, door: [(from + DOOR.to) / 2, (DOOR.to - from) / 2, DOOR.out] }]
  },
  draw(_me, sink, s) {
    const k = much(s)
    if (k < 0.01) return
    standing(sink, STANDS, YAW)
    burning(sink, STANDS, k, s.tick / 60)
    // Under the leaf: a line of it, brightest towards the side on which it stands.
    const { hinge, tip, out } = leafOf(doorOf(s)), N = 11, at = (u: number, y: number): V3 => [hinge[0] + (tip[0] - hinge[0]) * u - out[0] * 0.2, y, hinge[2] + (tip[2] - hinge[2]) * u - out[2] * 0.2]
    for (let i = 0; i < N; i++) { const [a, b] = [i / N, (i + 1) / N]; const high = (n: number): number => FLOOR + 0.05 + 0.13 * dice(n + 40); sink.quad(at(a, FLOOR - 0.15), at(b, FLOOR - 0.15), at(b, high(i + 1)), at(a, high(i)), out, mul(SHINES, k * (0.35 + 0.65 * (a + b) / 2)), ALP.glow) }
  },
}
export const isHome = (site: Site): void => site.actor(home)
