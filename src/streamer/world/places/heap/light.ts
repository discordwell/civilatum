import { add, cross, hex, sub, unit } from '../../../deadwatch/ending/mesh'
import { STUFF, type Actor, type Site, type V3 } from '../../types'
import { climbOf, TOP } from './gate'

// The green light on the top: one sees it from everywhere. The farther away one is, the larger it shines.

const green = hex(0x24ef63), pale = hex(0xb9ffcb)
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
    const tri = (a: V3, b: V3, c: V3, tint: typeof green): void => {
      for (const p of [a, b, c]) sink.corner(p[0], p[1], p[2], z[0], z[1], z[2], tint, STUFF.glow)
    }
    // Rays, long and short, that turn as slowly as a second hand.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI + t * 0.1
      const long = (i % 2 ? 0.74 : 1) * size * (1 + 0.08 * Math.sin(t * 2.3 + i * 1.7))
      tri(at(a - 0.11, size * 0.46), at(a + 0.11, size * 0.46), at(a, long), green)
    }
    for (let i = 0; i < 18; i++) {
      const [a, b] = [(i / 18) * 2 * Math.PI, ((i + 1) / 18) * 2 * Math.PI]
      tri(at(0, 0), at(a, size * 0.38 * beat), at(b, size * 0.38 * beat), green)
      tri(at(0, 0, 0.2), at(a, size * 0.22 * beat, 0.2), at(b, size * 0.22 * beat, 0.2), pale)
    }
  },
}
export function beacon(site: Site): void {
  site.actor(light)
}
