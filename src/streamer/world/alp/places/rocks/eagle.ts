import type { V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import type { Site, State } from '../../../types'
import { ALP } from '../../stuff'
import type { Ground } from './plan'

// The eagle. Nobody ever sees it: once in two minutes its shadow goes over everything, as wide as a house, and whoever is small holds his breath.
// Whoever is among the rocks it has seen: it bends its way until it is right over him, and then it flies on. Past him at thirty metres nobody had noticed it, so low is the eye there.

const EVERY = 120, TAKES = 17
/** When it is over him, in seconds after it has come; and how near to the middle of the rocks he has to be for that. */
const OVER = 8.5, SEES = 130, ROCKS = [165, -290] as const
/** One wing, from the body out to the tip: how far out, where its front edge is and where its back edge. */
const WING = [[0, 3.6, -3.4], [2.5, 4.3, -3.2], [6, 5, -2.6], [10, 5.1, -1.5], [13.5, 4.2, -0.9], [16, 2.6, -1], [17.6, 0.9, -1.4], [18.4, -0.8, -1.7]] as const
interface Me { nth: number; /** How far its way is bent towards him, in metres. */ bend: readonly [number, number] }
/** So far ahead of its middle, and so far to the side. */
type Spot = readonly [number, number]
export function eagle(site: Site, top: Ground): void {
  /** On the ground: over the tips of the grass, and close on the snow, where one sees whatever hangs over it. */
  const over = (x: number, z: number): number => { const g = site.land(x, z), snow = x > 60 && z < -256 ? top(x, z) : g; return Number.isFinite(g) ? Math.max(g + 0.5, snow + 0.42) : NaN }
  /** The same from a net of a metre, remembered: asked anew for every corner it had cost two milliseconds in every picture. */
  const known = new Map<number, number>()
  const knot = (i: number, k: number): number => {
    const key = i * 4096 + k
    let y = known.get(key)
    if (y === undefined) {
      if (known.size > 12000) known.clear()
      known.set(key, (y = over(i, k)))
    }
    return y
  }
  const lies = (x: number, z: number): number => { const i = Math.floor(x), k = Math.floor(z), f = x - i; return mix(mix(knot(i, k), knot(i + 1, k), f), mix(knot(i, k + 1), knot(i + 1, k + 1), f), z - k) }
  /** Where it is, so many seconds after it has come: from the west over the wood and the rocks and out to sea, in a wide bow. */
  const way = (t: number, { nth, bend }: Me): { x: number; z: number; yaw: number } => {
    const at = (u: number): [number, number] => { const a = -2.7 + 2.5 * u, r = 250 - 40 * Math.sin(nth * 2.1); return [70 + Math.cos(a) * r, -150 + 40 * Math.sin(nth * 1.3) + Math.sin(a) * r * 0.62] }
    const u = t / TAKES, [x, z] = at(u), [x1, z1] = at(u + 0.01)
    return { x: x + bend[0], z: z + bend[1], yaw: Math.atan2(z - z1, x1 - x) }
  }
  const since = (s: State): number => s.tick / 60 + 0.72 * EVERY
  site.actor<Me>({
    id: 'rocks.eagle', at: [130, 100, -290], wakes: 520, seen: 520, begin: () => ({ nth: 0, bend: [0, 0] }),
    step(me, s) {
      const all = since(s), nth = Math.floor(all / EVERY)
      if (all - nth * EVERY < OVER) {
        const [x, , z] = s.ride.at, straight = way(OVER, { nth, bend: [0, 0] }), sees = Math.hypot(x - ROCKS[0], z - ROCKS[1]) < SEES
        me.bend = [mix(me.bend[0], sees ? x - straight.x : 0, 0.05), mix(me.bend[1], sees ? z - straight.z : 0, 0.05)]
      }
      if (nth === me.nth) return
      me.nth = nth
      say(s, 'eagle', 1, [130, 180, -290], 0.6)
    },
    draw(me, sink, s) {
      const all = since(s), t = all % EVERY
      if (t > TAKES || (s.night ?? 0) > 0.5) return
      const { x, z, yaw } = way(t, me), [c, n] = [Math.cos(yaw), Math.sin(yaw)], beat = 1 - 0.1 * rise(0.6, 1, Math.sin(t * 0.9)) * (1 + Math.sin(t * 7))
      const p = (ahead: number, side: number): V3 => { const q = [x + c * ahead + n * side * beat, z - n * ahead + c * side * beat] as const; return [q[0], lies(q[0], q[1]), q[1]] }
      const quad = (a: V3, b: V3, e: V3, d: V3): void => { if ([a, b, e, d].every((v) => v[1] === v[1]) && Math.abs(a[1] - e[1]) < 5) sink.quad(a, b, e, d, [0, 1, 0], [0.03, 0.04, 0.07], ALP.shade) }
      /** Four corners, each so far ahead and so far to the side, in pieces of a step and a half: in larger ones a bank of snow looked through it. */
      const lay = (a: Spot, b: Spot, e: Spot, d: Spot): void => {
        const [m, l] = [Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(e[0] - d[0])) / 1.5), Math.ceil(Math.abs(d[1] - a[1]) / 1.5)]
        const q = (i: number, j: number): V3 => p(mix(mix(a[0], b[0], i / m), mix(d[0], e[0], i / m), j / l), mix(mix(a[1], b[1], i / m), mix(d[1], e[1], i / m), j / l))
        for (let i = 0; i < m; i++) for (let j = 0; j < l; j++) quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1))
      }
      for (const k of [-1, 1]) for (let i = 1; i < WING.length; i++) {
        const [o, f0, b0] = WING[i - 1]!, [q, f1, b1] = WING[i]!
        lay([b0, o * k], [f0, o * k], [f1, q * k], [b1, q * k])
        // Fingers at the tips.
        if (i > 4) lay([b1 - 0.2, q * k], [b1 + 0.5, q * k], [b1 - 1.2, (q + 1.4) * k], [b1 - 1.5, (q + 1.2) * k])
      }
      lay([3.4, -1.5], [6.4, -0.6], [6.4, 0.6], [3.4, 1.5])
      for (const k of [-1, 1]) lay([-7.9, 0], [-3.2, 0], [-3.2, 1.6 * k], [-7.6, 3.1 * k])
    },
  })
}
