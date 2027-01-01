import type { V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import type { Ground } from './plan'

// The eagle. Nobody ever sees it: once in two minutes its shadow goes over everything, as wide as a house, and whoever is small holds his breath.

const EVERY = 120, TAKES = 17
/** One wing, from the body out to the tip: how far out, where its front edge is and where its back edge. */
const WING = [[0, 3.6, -3.4], [2.5, 4.3, -3.2], [6, 5, -2.6], [10, 5.1, -1.5], [13.5, 4.2, -0.9], [16, 2.6, -1], [17.6, 0.9, -1.4], [18.4, -0.8, -1.7]] as const
export function eagle(site: Site, top: Ground): void {
  const over = (x: number, z: number): number => { const g = site.land(x, z); return Number.isFinite(g) ? Math.max(g, x > 60 && z < -256 ? top(x, z) : g) + 0.55 : NaN }
  /** Where it is, so many seconds after it has come: from the west over the wood and the rocks and out to sea, in a wide bow. */
  const way = (t: number, nth: number): { x: number; z: number; yaw: number } => {
    const at = (u: number): [number, number] => { const a = -2.7 + 2.5 * u, r = 250 - 40 * Math.sin(nth * 2.1); return [70 + Math.cos(a) * r, -150 + 40 * Math.sin(nth * 1.3) + Math.sin(a) * r * 0.62] }
    const u = t / TAKES, [x, z] = at(u), [x1, z1] = at(u + 0.01)
    return { x, z, yaw: Math.atan2(z - z1, x1 - x) }
  }
  site.actor<{ nth: number }>({
    id: 'rocks.eagle', at: [130, 100, -290], wakes: 520, seen: 520, begin: () => ({ nth: 0 }),
    step(me, s) {
      const nth = Math.floor(s.tick / 60 / EVERY + 0.72)
      if (nth === me.nth) return
      me.nth = nth
      say(s, 'eagle', 1, [130, 180, -290], 0.6)
    },
    draw(_me, sink, s) {
      const all = s.tick / 60 + 0.72 * EVERY, nth = Math.floor(all / EVERY), t = all - nth * EVERY
      if (t > TAKES || (s.night ?? 0) > 0.5) return
      const { x, z, yaw } = way(t, nth), [c, n] = [Math.cos(yaw), Math.sin(yaw)], beat = 1 - 0.1 * rise(0.6, 1, Math.sin(t * 0.9)) * (1 + Math.sin(t * 7))
      const p = (ahead: number, side: number): V3 => { const q = [x + c * ahead + n * side * beat, z - n * ahead + c * side * beat] as const; return [q[0], over(q[0], q[1]), q[1]] }
      const quad = (a: V3, b: V3, e: V3, d: V3): void => { if ([a, b, e, d].every((v) => v[1] === v[1]) && Math.abs(a[1] - e[1]) < 14) sink.quad(a, b, e, d, [0, 1, 0], [0.03, 0.04, 0.07], ALP.shade) }
      for (const k of [-1, 1]) for (let i = 1; i < WING.length; i++) {
        const [o, f0, b0] = WING[i - 1]!, [q, f1, b1] = WING[i]!
        for (let j = 0; j < 3; j++) quad(p(mix(b0, f0, j / 3), o * k), p(mix(b0, f0, (j + 1) / 3), o * k), p(mix(b1, f1, (j + 1) / 3), q * k), p(mix(b1, f1, j / 3), q * k))
        // Fingers at the tips.
        if (i > 4) quad(p(b1 - 0.2, q * k), p(b1 + 0.5, q * k), p(b1 - 1.2, (q + 1.4) * k), p(b1 - 1.5, (q + 1.2) * k))
      }
      quad(p(3.4, -1.5), p(6.4, -0.6), p(6.4, 0.6), p(3.4, 1.5))
      for (const k of [-1, 1]) quad(p(-3.2, 0), p(-3.2, 1.6 * k), p(-7.6, 3.1 * k), p(-7.9, 0))
    },
  })
}
