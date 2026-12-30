import { hex, type Frame } from '../../../deadwatch/ending/mesh'
import { at, ink, puff, sides, white } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import type { Sink } from '../../types'
import { call } from './flock'
import type { Kind } from './kind'

// A rubber duck. It is pressed flat once a turn and says so, and every duckling who hears it comes along.

// Not yellow: in a yellow cheese nobody would see that it is a duck.
const skin = hex(0x16b9d4), lit = hex(0x3fd0e4), bill = hex(0xff7a14), under = hex(0xe34a0c)

export const duck: Kind = {
  id: 'duck', says: 'quack', foot: 0.5, mid: 0.95,
  rim: [[-0.42, 1.03], [0, 1.1], [0.42, 1.03]],
  // He waddles.
  rides(g, _s, _w, r, c) {
    c.tug = r.air ? 0 : 1.5 * (g.n % 2 ? 1 : -1) * clamp(Math.abs(r.v) / 5) * Math.sin(Math.min(1, Math.abs(Math.sin(r.turn / 2))) * Math.PI)
  },
  round(_g, s, _w, r) {
    call(s, r)
  },
  comes(_g, s, _w, r) {
    say(s, 'quack', 3, r.at, 1, 'rubber')
  },
  draw(sink, f, m) {
    let k = 1 + 0.03 * Math.sin(m.t * 5), open = 0
    if (m.stuck) {
      const { down, high, air } = m.stuck
      if (!air && Math.cos(down) > 0.25) {
        const room = high / Math.cos(down)
        if (room < TOP) k = Math.max(0.3, (room - FOOT) / (TOP - FOOT))
      }
      open = down < 0.35 && down > -0.9 ? 1 : 0
    } else {
      open = m.glad > 0.4 && Math.sin(m.t * 11) > 0.55 ? 1 : 0
      k -= 0.12 * open
    }
    rubber(sink, f, k, open)
  },
}

const FOOT = 0.52, TOP = 1.52
/** `k`: how high it is, 1 as it stands; what it loses there it gains to all sides. */
function rubber(s: Sink, g: Frame, k: number, open: number): void {
  const fat = 1 + (1 - k) * 0.62
  const f: Frame = { o: [g.o[0] + g.y[0] * FOOT, g.o[1] + g.y[1] * FOOT, g.o[2] + g.y[2] * FOOT],
    x: [g.x[0] * fat, g.x[1] * fat, g.x[2] * fat], y: [g.y[0] * k, g.y[1] * k, g.y[2] * k], z: [g.z[0] * fat, g.z[1] * fat, g.z[2] * fat] }
  puff(s, at(f, [-0.04, 0.31, 0]), [0.6, 0.31, 0.5], skin, 20, 1)
  puff(s, at(f, [-0.5, 0.5, 0], 0, 0, -0.62), [0.25, 0.12, 0.24], skin, 12, 1)
  puff(s, at(f, [0.2, 0.7, 0]), [0.31, 0.3, 0.3], lit, 18, 1)
  puff(s, at(f, [0.07, 1.0, 0], 0, 0, 0.7), [0.13, 0.06, 0.07], lit, 8, 1)
  for (const k of sides) {
    puff(s, at(f, [-0.12, 0.36, 0.46 * k], 0.12 * k, 0.12 * k, 0.16), [0.33, 0.17, 0.1], lit, 12, 1)
    const eye = at(f, [0.38, 0.78, 0.185 * k], -0.62 * k)
    puff(s, eye, [0.045, 0.078, 0.064], ink, 9, 1)
    puff(s, at(eye, [0.034, 0.03, 0.012]), [0.02, 0.026, 0.024], white, 6, 3)
  }
  puff(s, at(f, [0.56, 0.69 + 0.035 * open, 0], 0, 0, 0.1 + 0.42 * open), [0.21, 0.05, 0.19], bill, 12, 1)
  puff(s, at(f, [0.53, 0.63 - 0.05 * open, 0], 0, 0, -0.1 - 0.5 * open), [0.18, 0.042, 0.16], under, 12, 1)
}
