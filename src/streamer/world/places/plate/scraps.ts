import { dice, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { Brush, quarter, tau, type XY } from '../../things/kit'
import { strip } from '../../things/packing'
import { STUFF } from '../../types'
import { TOP } from './ground'

const graphite = hex(0x413954), rule = hex(0xadccdf)
const stain = [hex(0xad7040), hex(0xc49160), hex(0xd9ad80)]

/** The last quarter turn of the cup was dry. */
function coffee(b: Brush) {
  const p = (i: number, out: number): XY => {
    const a = tau * i / 63, r = 0.64 + 0.008 * dice(i) + out * (0.015 + 0.035 * (1 - Math.sin(a)))
    return [Math.cos(a) * r, Math.sin(a) * r]
  }
  for (let i = 0; i < 63; i++) {
    if (i > 6 && i < 20 && dice(i * 53) < 0.6) continue
    const colour = stain[Math.floor(3 * dice(i * 8))]
    b.cut([p(i, 0), p(i, 0.8), p(i + 1, 0.8), p(i + 1, 0)], 0.009, colour, 0, colour, STUFF.paper)
    b.cut([p(i, 0.8), p(i, 1.1), p(i + 1, 1.1), p(i + 1, 0.8)], 0.009, stain[0], 0, stain[0], STUFF.paper)
  }
  for (const [x, y, r] of [[-0.49, -0.65, 0.07], [-0.62, -0.62, 0.025], [0.78, 0.23, 0.04]]) {
    b.dot([x, y, 0.012], r, r * 0.86, stain[1], 9, STUFF.paper)
  }
}

/** The plan for the wheel. The whiskers went on last. */
function scribble(b: Brush) {
  const draw = (...path: XY[]) => {
    for (let i = 1; i < path.length; i++) {
      const [[x, y], [u, v]] = [path[i - 1], path[i]]
      const r = 0.012 + 0.011 * dice(i + x)
      b.at([(x + u) / 2, (y + v) / 2, 0.014], 0, 0, Math.atan2(v - y, u - x))
        .patch([0, 0, 0], Math.hypot(u - x, v - y) / 2 + 0.008, r, graphite, STUFF.flat)
    }
  }
  const loop = (x: number, y: number, radius: number, n = 9) => {
    draw(...Array.from({ length: n + 2 }, (_, i): XY => {
      const r = radius * (0.91 + 0.16 * dice(i + x))
      return [x + Math.cos(i * tau / n) * r, y + Math.sin(i * tau / n) * r]
    }))
  }
  loop(0, -0.45, 0.59, 19)
  loop(-0.21, -0.31, 0.11)
  loop(0.12, -0.72, 0.13)
  loop(0.28, -0.26, 0.065)
  draw([-0.2, 0.07], [-0.34, 0.45], [-0.22, 0.77], [0.08, 0.81], [0.58, 0.51], [0.26, 0.34], [0.17, 0.09])
  loop(-0.19, 0.86, 0.23)
  draw([-0.26, 0.24], [-0.64, 0.48], [-0.87, 0.43], [-1, 0.24], [-0.99, 0.12], [-0.8, 0.08], [-0.74, 0.22])
  draw([0.29, 0.48], [0.69, 0.68])
  draw([0.32, 0.46], [0.78, 0.38])
  b.dot([0.16, 0.63, 0.015], 0.04, 0.06, graphite, 8, STUFF.flat)
  b.dot([0.59, 0.54, 0.015], 0.06, 0.07, graphite, 8, STUFF.flat)
  draw([-1.16, -0.48], [-0.8, -0.43])
  draw([-1.4, -0.7], [-0.7, -0.63])
}

function sheet(b: Brush) {
  const page = hex(0xf4eedb)
  b.patch([0, 0, 0], 1.9, 1.45, page, STUFF.paper)
  // Torn along the line of punched holes.
  for (let j = 0; j < 12; j++) {
    const t = j * 2.9 / 12 - 1.45, y = t + 0.18 + dice(j) * 0.055, x = -2 - dice(j + 33) * 0.12
    b.cut([[-1.9, t], [-1.9, y], [x, y + 0.01], [x - 0.035, y - 0.07], [x + 0.02, t]], 0, page, 0, page, STUFF.paper)
  }
  for (let i = -7; i <= 7; i++) b.patch([i / 4, 0, 0.004], 0.006, 1.446, rule, STUFF.paper)
  for (let i = -5; i <= 5; i++) b.patch([0, i / 4, 0.004], 1.898, 0.006, rule, STUFF.paper)
  b.patch([-1.56, 0, 0.006], 0.008, 1.446, hex(0xe19e93), STUFF.paper)
  coffee(b.at([1.04, -0.44, 0]))
  scribble(b.at([-0.46, 0.07, 0], 0, 0, 0.09))
}

export function scraps(s: Sink) {
  const flat = (x: number, z: number, yaw: number) => turned([x, TOP + 0.01, z], yaw, -quarter)
  const film = [0.62, 0.43, 0.26] as const
  strip(s, flat(-5.8, 261.3, 0.38), 5, 0.8, 'both', film)
  strip(s, flat(5.6, 256, 1.38), 7.4, 0.8, 'both', film)
  strip(s, flat(-7.3, 250.4, -0.94), 5.9, 0.8, 'both', film)
  sheet(new Brush(s, flat(5.15, 262.3, 0.19)))
  const b = new Brush(s, flat(3.6, 264.4, 0))
  for (let i = 0; i < 14; i++) {
    const r = 0.024 + 0.083 * dice(i + 22)
    const bit = b.at([dice(i * 3) * 1.8 - 0.6, -dice(i * 7), 0.002], 0, 0, i)
    bit.cut([[-r, -r], [r, -r * 0.8], [0, r]], r * 0.16, hex(0xffc040), r * 0.3, hex(0xca7c24), STUFF.matt)
  }
}
