import { atIn, dice, hex, mul, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, Distant, tri } from '../../../roll/props/kit'
import { letter } from '../../signs'
import { wound } from '../../signs/cut'
import { FLIP } from '../../signs/flip'
import { outline } from '../../signs/outline'
import { screw, sticker } from '../../things/wear'
import { STUFF, type LooseKind } from '../../types'

// The side of the L faces the run-up. Put the wear on the upright edges, in the bouncing part's frame.
export function battered(c: string, seed: number): LooseKind {
  const kind = letter(c, 'jelly', 6, seed)
  const path = FLIP['FLIP.OT'.indexOf(c)]
  return { ...kind, draw(s) {
    kind.draw(s)
    if (s instanceof Distant) return
    const edge = wound(outline(c, path).shapes[0].edge)
    for (const [i, a] of edge.entries()) {
      const b = edge[(i + 1) % edge.length]
      const h = Math.abs(b[1] - a[1]) * 6
      if (h < 1.1 || Math.abs(b[0] - a[0]) * 12 > h) continue
      const k = Math.sign(b[1] - a[1]), low = k > 0 ? a : b
      const up: V3 = unit([0, h, (a[0] - b[0]) * k * 6])
      const n: V3 = [0, k * up[2], -k * up[1]]
      const f: Frame = { o: [0, (low[1] - 0.5) * 6, -low[0] * 6], x: [-k, 0, 0], y: up, z: n }
      const p = (u: number, v: number, d = 0.005) => atIn(f, [u, v, d])
      for (const x of [-0.67, 0.67]) for (const y of [0.16, h - 0.16]) screw(s, f, x, y, 0.065)
      if (h > 3.3 && c !== 'T') {
        sticker(s, at(f, [-0.29, h * 0.7, 0], 0, 0, -0.19), 0.8, hex(0x238c99), i)
        sticker(s, at(f, [0.33, h * 0.57, 0], 0, 0, 0.28), 0.63, hex(0xe99526), i + 6)
      }
      const rub = hex(0xad254e), tyre = hex(0x562038)
      const y = h > 3 ? 0.82 : 0.28
      for (const sign of [-1, 1]) {
        const x = sign * 0.78, end = sign * 0.034
        s.quad(p(x, y), p(end, y - 0.06), p(end, y + 0.27), p(x, y + 0.22), n, rub, STUFF.rubber)
      }
      for (let j = 0; j < 21; j++) {
        const x = 1.5 * dice(j + i * 37 + seed * 23) - 0.75, v = y - 0.08 + 0.39 * dice(3 * j + i)
        const reach = x - Math.sign(x) * Math.min(Math.abs(x), 0.48 * dice(j + 8))
        tri(s, p(x, v, 0.012), p(reach, v + x * 0.14, 0.017), p(x, v + 0.015 + 0.05 * dice(j), 0.012),
          n, j % 4 ? mul(rub, 0.75) : tyre, STUFF.rubber)
      }
    }
  } }
}
