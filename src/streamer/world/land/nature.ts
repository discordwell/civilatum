import { ball, box, hex, rod, turned, WORLD, type Sink } from '../../deadwatch/ending/mesh'
import type { Prop, RGB, Site } from '../types'

// What grows on the land and belongs to no place: woods on the hills between the places, stones at the shore.

const [bark, leaf, light, stone] = [0x7d4232, 0x3fae62, 0x7ccb5c, 0xb6a9b8].map(hex)
const at = (x: number, y: number, z: number) => ({ ...WORLD, o: [x, y, z] as const })

const round: Prop = {
  id: 'round tree', floor: 'wood',
  draw(s) {
    rod(s, [0, -0.4, 0], [0, 3.2, 0], 0.34, bark, 0, 7)
    ball(s, at(0, 4.6, 0), [2.3, 2.1, 2.3], leaf, 0, 11)
    ball(s, at(0.7, 6.1, -0.4), [1.5, 1.4, 1.5], light, 0, 9)
  },
  far(s) { ball(s, at(0, 4.9, 0), [2.3, 2.7, 2.3], leaf, 0, 6) },
  solid(s) { rod(s, [0, -0.4, 0], [0, 4, 0], 0.42, leaf, 0, 6) },
}
const pointed: Prop = {
  id: 'pointed tree', floor: 'wood',
  draw(s) {
    rod(s, [0, -0.4, 0], [0, 1.8, 0], 0.32, bark, 0, 6)
    for (const [y, r, h, c] of [[1.4, 2.3, 3.2, leaf], [3.2, 1.8, 2.8, leaf], [4.9, 1.2, 2.6, light]] as const) spike(s, y, r, h, c, 9)
  },
  far(s) { spike(s, 1.2, 2.2, 6.3, leaf, 5) },
  solid(s) { rod(s, [0, -0.4, 0], [0, 4, 0], 0.42, leaf, 0, 6) },
}
function spike(s: Sink, y: number, r: number, h: number, c: RGB, n: number): void {
  s.room(n * 6)
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * 2 * Math.PI, ((i + 1) / n) * 2 * Math.PI]
    const m = (a + b) / 2
    const p = [Math.cos(a) * r, y, Math.sin(a) * r] as const
    const q = [Math.cos(b) * r, y, Math.sin(b) * r] as const
    const [k, up] = [h / Math.hypot(h, r), r / Math.hypot(h, r)]
    for (const v of [p, q, [0, y + h, 0] as const]) s.corner(...v, Math.cos(m) * k, up, Math.sin(m) * k, c, 0)
    for (const v of [p, q, [0, y + 0.3, 0] as const]) s.corner(...v, 0, -1, 0, c, 0)
  }
}
const rock: Prop = {
  id: 'rock', floor: 'stone', solid: true,
  draw(s) {
    box(s, turned([0, 0.5, 0], 0.4, 0.2, 0.15), [1.2, 0.9, 0.9], stone)
    box(s, turned([0.9, 0.25, 0.7], 1.2, -0.2, 0.2), [0.7, 0.6, 0.6], stone)
  },
}

/** Woods: middle, how wide, how many, and how many of ten are pointed. */
const WOODS: readonly (readonly [x: number, z: number, wide: number, n: number, pointed: number])[] = [
  [66, -122, 27, 30, 8], [-66, -120, 20, 13, 6], [124, 48, 13, 8, 0], [70, 122, 15, 9, 1], [-60, 122, 18, 8, 0], [-116, -64, 16, 10, 3], [106, -62, 13, 8, 2],
  [164, 246, 36, 26, 3], [-126, 226, 25, 14, 0], [116, -234, 20, 13, 5], [-116, -236, 19, 12, 5], [240, -34, 26, 18, 2], [-250, -18, 25, 14, 2],
]

export function* grow(site: Site): Generator<void, void, void> {
  for (const [x0, z0, wide, n, sharp] of WOODS) {
    const there: [number, number][] = []
    for (let i = 0; i < n * 4 && there.length < n; i++) {
      const [a, r] = [site.dice() * 6.283, wide * Math.sqrt(site.dice())]
      const [x, z, kind, size, yaw] = [x0 + Math.cos(a) * r, z0 + Math.sin(a) * r, site.dice(), 0.75 + site.dice() * 0.6, site.dice() * 6]
      if (there.some(([p, q]) => Math.hypot(p - x, q - z) < 4.2) || site.road(x, z) < 4 || site.land(x, z) < 3) continue
      there.push([x, z])
      site.put(kind * 10 < sharp ? pointed : round, x, z, { yaw, size })
    }
    yield
  }
  for (let i = 0; i < 700; i++) {
    const [a, r] = [site.dice() * 6.283, 262 + site.dice() * 100]
    const [x, z, size, yaw] = [Math.cos(a) * r, Math.sin(a) * r, 0.5 + site.dice() ** 3 * 1.6, site.dice() * 6]
    const y = site.land(x, z)
    if (y < -2.2 || y > 0.4 || Math.abs(site.land(x + 3, z) - site.land(x - 3, z)) + Math.abs(site.land(x, z + 3) - site.land(x, z - 3)) < 5) continue
    site.put(rock, x, z, { yaw, size, y: -0.2 })
  }
}
