import { along } from '../arcs'
import { topAt } from '../clear'
import { courseOf, floor } from '../course'
import { ease } from '../math'
import { point, spotAt } from '../model'
import type { State } from '../types'

/** For the soft shadow under him: the place on the way, or on what stands there, right below his wheel, and how dark it is. The
 * higher he is over it the fainter; in a fall it goes, and comes back where he comes down. */
export function tread(s: State): [x: number, y: number, z: number, dark: number] {
  const c = courseOf(s)
  const f = s.fall
  if (f && f.time < f.leaves) return [...point(c, f.from, floor(c, f.from), s.z), 1 - ease(f.time / 0.15)]
  if (f) {
    const lands = point(c, f.to, floor(c, f.to))
    const { turn, out, up } = along(f.mouse, f.time)
    const [x, y, z] = spotAt([turn, out, up])
    return [...lands, 1 - ease(Math.hypot(x - lands[0], y - lands[1], z - lands[2]) / 3)]
  }
  const under = topAt(c, s.x, s.z)
  return [...point(c, s.x, under, s.z), 1 - 0.6 * ease((s.height - under) / 3)]
}
