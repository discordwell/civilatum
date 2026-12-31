import { add, cross, sub, unit } from '../../../deadwatch/ending/mesh'
import { STUFF, type Actor, type RGB, type Site, type V3 } from '../../types'
import { climbOf, TOP } from './gate'

// The green light on the top: one sees it from everywhere. The farther away one is, the larger it shines.

/** Brighter than white: so it shines over its edge (draw/film.ts). */
const heart: RGB = [1.5, 3.4, 2], ring: RGB = [0.2, 2.1, 0.62], ray: RGB = [0.13, 1.25, 0.38]
const AT: V3 = [TOP[0], TOP[1] + 1.2, TOP[2]]

const light: Actor<0> = {
  id: 'heap.light', at: AT, wakes: 1e9, seen: 1e9, begin: () => 0, step() {},
  draw(_me, sink, s, shot) {
    if (climbOf(s)) return
    const to = sub(shot.at, AT)
    const far = Math.hypot(...to)
    const size = Math.min(1, Math.max(0, (far - 55) / 60)) * far * 0.03
    if (size < 0.3) return
    const z = unit(to), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
    const t = s.tick / 60
    const at = (a: number, r: number, out = 0): V3 => add(add(add(AT, x, Math.cos(a) * r), y, Math.sin(a) * r), z, 3 + out)
    const beat = 1 + 0.07 * Math.sin(t * 3.1)
    sink.room(12 * 3 + 2 * 18 * 3)
    const tri = (a: V3, b: V3, c: V3, tint: RGB): void => {
      for (const p of [a, b, c]) sink.corner(p[0], p[1], p[2], z[0], z[1], z[2], tint, STUFF.glow)
    }
    // Thin rays, long and short, that turn as slowly as a second hand, and get thinner to nothing.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI + t * 0.1
      const long = (i % 2 ? 0.8 : 1.35) * size * (1 + 0.1 * Math.sin(t * 2.3 + i * 1.7))
      tri(at(a - 0.13, size * 0.3), at(a + 0.13, size * 0.3), at(a, long), ray)
    }
    for (let i = 0; i < 18; i++) {
      const [a, b] = [(i / 18) * 2 * Math.PI, ((i + 1) / 18) * 2 * Math.PI]
      tri(at(0, 0, 0.1), at(a, size * 0.33 * beat, 0.1), at(b, size * 0.33 * beat, 0.1), ring)
      tri(at(0, 0, 0.2), at(a, size * 0.2 * beat, 0.2), at(b, size * 0.2 * beat, 0.2), heart)
    }
  },
}
export function beacon(site: Site): void {
  site.actor(light)
}
