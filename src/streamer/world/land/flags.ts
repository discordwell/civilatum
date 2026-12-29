import { add, hex, mul, tube, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { cone } from '../../roll/props'
import type { Actor, Prop, Site } from '../types'

// The third invitation. From the first picture on one sees the mountain in the middle and the gold of the prairie to its left; to
// its right, over the trees, race flags fly, and somebody has put three cones on top of each other until it was a tower.

/** On both sides of the road to the rally, the last two beyond the ring. */
const AT: readonly (readonly [x: number, z: number, high: number])[] = [[125, 66, 22], [135.5, 54, 24], [133.5, 74, 25], [144.5, 60.5, 27], [149, 95, 26], [163, 66, 29]]
export const CONES = { x: 176, z: 60, size: 9 } as const
/** Each flag so long and so high, in so many pieces along and across. */
const LONG = 9.6, HIGH = 6.2, PARTS = 6
/** Where the wind blows (draw/tufts.ts bends the grass the same way), and square to it. */
const WAY: V3 = [0.8, 0, 0.6], SIDE: V3 = [-0.6, 0, 0.8]
const [red, white, blue, gold, black, steel] = [0xef273a, 0xfff6df, 0x2374de, 0xffbd17, 0x2a2440, 0xd8dbe6].map(hex) as [RGB, RGB, RGB, RGB, RGB, RGB]
const COLOURS = [red, gold, blue] as const

function flags(foot: readonly V3[]): Actor<0> {
  return {
    id: 'land.flags', at: [140, 8, 70], wakes: 420, seen: 420, begin: () => 0, step() {},
    draw(_me, sink, s) {
      const t = s.tick / 60
      foot.forEach((o, i) => {
        const top = AT[i]![2]
        tube(sink, [[0, 0.24], [top, 0.13]].map(([y, r]) => ({ o: add(o, [0, 1, 0], y!), x: WAY, z: SIDE, rx: r!, rz: r! })), { c: steel, segs: 5, caps: false })
        // It hangs on its mast at one end, and the other flaps.
        const p = (u: number, v: number): V3 => {
          const wave = Math.sin(t * 5.2 - u * 5.4 + i * 1.9) * 0.95 * u + Math.sin(t * 2.3 + i) * 0.7 * u * u
          return add(add(add(o, [0, 1, 0], top - 0.2 - v * HIGH - u * u * 0.7), WAY, u * LONG), SIDE, wave)
        }
        for (let k = 0; k < PARTS; k++) for (let j = 0; j < 2; j++) {
          const [a, b, c, d] = [p(k / PARTS, j / 2), p((k + 1) / PARTS, j / 2), p((k + 1) / PARTS, (j + 1) / 2), p(k / PARTS, (j + 1) / 2)]
          // Every other one is chequered.
          const tint = i % 2 ? ((k + j) % 2 ? black : white) : k === 2 || k === 3 ? white : COLOURS[(i / 2) % 3]!
          const slope = Math.cos(t * 5.2 - ((k + 0.5) / PARTS) * 5.4 + i * 1.9) * 0.45 * ((k + 0.5) / PARTS)
          const n = add(SIDE, WAY, slope)
          sink.quad(a, b, c, d, n, tint, 0)
          sink.quad(d, c, b, a, mul(n, -1), mul(tint, 0.9), 0)
        }
      })
    },
  }
}

const tower: Prop = { id: 'land.cones', solid: true, floor: 'rubber', seen: 520, draw: (s) => {
  // As cones are stacked, only by somebody in a hurry.
  for (const [y, x, z] of [[0, 0, 0], [0.42, 0.05, 0.03], [0.85, -0.04, 0.09]] as const) cone(s, { o: [x, y, z], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] })
} }

export function invite(site: Site): void {
  site.actor(flags(AT.map(([x, z]): V3 => [x, site.land(x, z) - 0.2, z])))
  site.put(tower, CONES.x, CONES.z, { size: CONES.size, y: -0.3, yaw: 0.4 })
}
