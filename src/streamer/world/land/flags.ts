import { add, ball, box, hex, mul, tube, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { cone } from '../../roll/props'
import { STUFF, type Actor, type Prop, type Site } from '../types'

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

/** A mast of 25 m, red and white as far up as somebody could reach with a ladder, and a gold ball on it. */
const mast: Prop = {
  id: 'land.mast', floor: 'metal', seen: 420,
  draw(s) {
    const at = (y: number, r: number) => ({ o: [0, y, 0] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r, rz: r })
    for (let i = 0; i < 5; i++) tube(s, [at(i * 0.9, 0.26), at((i + 1) * 0.9, 0.26)], { c: i % 2 ? white : red, segs: 14, caps: false, stuff: STUFF.metal })
    tube(s, [at(4.5, 0.21), at(25, 0.12)], { c: steel, segs: 12, caps: false, stuff: STUFF.metal })
    ball(s, { o: [0, 25.1, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0.42, 0.42, 0.42], gold, 1, 8)
  },
  solid: (s) => box(s, { o: [0, 6, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0.22, 6, 0.22], steel),
}

// Store the weave direction with a negative blue channel. The reverse side is a little duller.
const cloth = AT.map((_, i) => Array.from({ length: PARTS * 2 }, (_, h) => {
  const k = h >> 1, j = h & 1
  const [r, g, b] = i % 2 ? ((k + j) % 2 ? black : white) : k === 2 || k === 3 ? white : COLOURS[i / 2]!
  const tint: RGB = [r, g, -b]
  return [tint, mul(tint, 0.9)] as const
}))

function flags(foot: readonly V3[]): Actor<0> {
  return {
    id: 'land.flags', at: [140, 8, 70], wakes: 420, seen: 420, begin: () => 0, step() {},
    draw(_me, sink, s) {
      const t = s.tick / 60
      foot.forEach((o, i) => {
        const top = AT[i]![2]
        // It hangs on its mast at one end, and the other flaps.
        const p = (u: number, v: number): V3 => {
          const wave = Math.sin(t * 5.2 - u * 5.4 + i * 1.9) * 0.95 * u + Math.sin(t * 2.3 + i) * 0.7 * u * u
          return add(add(add(o, [0, 1, 0], top - 0.2 - v * HIGH - u * u * 0.7), WAY, u * LONG), SIDE, wave)
        }
        for (let k = 0; k < PARTS; k++) for (let j = 0; j < 2; j++) {
          const [a, b, c, d] = [p(k / PARTS, j / 2), p((k + 1) / PARTS, j / 2), p((k + 1) / PARTS, (j + 1) / 2), p(k / PARTS, (j + 1) / 2)]
          // Every other one is chequered.
          const [tint, reverse] = cloth[i][2 * k + j]
          const slope = Math.cos(t * 5.2 - ((k + 0.5) / PARTS) * 5.4 + i * 1.9) * 0.45 * ((k + 0.5) / PARTS)
          const n = add(SIDE, WAY, slope)
          // Its two sides a hand apart: in one plane they would fight for every pixel.
          const [f, g] = [1, -1].map((side) => (q: V3): V3 => add(q, n, side * 0.05)) as [(q: V3) => V3, (q: V3) => V3]
          sink.quad(f(a), f(b), f(c), f(d), n, tint, STUFF.cloth)
          sink.quad(g(d), g(c), g(b), g(a), mul(n, -1), reverse, STUFF.cloth)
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
  for (const [x, z, high] of AT) site.put(mast, x, z, { size: high / 25, y: -0.2 })
  site.put(tower, CONES.x, CONES.z, { size: CONES.size, y: -0.3, yaw: 0.4 })
}
