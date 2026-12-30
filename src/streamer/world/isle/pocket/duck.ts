import { hex, type Frame } from '../../../deadwatch/ending/mesh'
import { duck as rubberDuck } from '../../cast/duck'
import { blink } from '../../cast/craft/alive'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import type { Sink } from '../../types'
import { call } from './flock'
import type { Kind, Mood } from './kind'

// A rubber duck. It is pressed flat once a turn and says so, and every duckling who hears it comes along.

// Not yellow: in a yellow cheese nobody would see that it is a duck.
const SKIN = [0x1cb6d2, 0x3fd0e4, 0xff7a14, 0xe34a0c].map(hex)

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
    rubber(sink, f, k, open, m)
  },
}

const FOOT = 0.52, TOP = 1.52
/** Half as large as a duck of the race: so it fills the gap from side to side. */
const SIZE = 0.53
/** `k`: how high it is, 1 as it stands; what it loses there it gains to all sides. */
function rubber(s: Sink, g: Frame, k: number, open: number, m: Mood): void {
  const fat = (1 + (1 - k) * 0.62) * SIZE, high = k * SIZE
  const f: Frame = { o: [g.o[0] + g.y[0] * FOOT, g.o[1] + g.y[1] * FOOT, g.o[2] + g.y[2] * FOOT],
    x: [g.x[0] * fat, g.x[1] * fat, g.x[2] * fat], y: [g.y[0] * high, g.y[1] * high, g.y[2] * high], z: [g.z[0] * fat, g.z[1] * fat, g.z[2] * fat] }
  // Pressed flat it does not believe it.
  const hurt = Math.max(0, (0.85 - k) * 2.4)
  rubberDuck(s, f, { small: true, quack: open, flap: 0.25 * m.glad * Math.abs(Math.sin(m.t * 11)), mien: { paints: SKIN, wide: Math.min(1, hurt), shut: hurt > 0.9 ? 1 : blink(m.t, 9), brow: hurt > 0.2 ? 1 : undefined, seed: 9 } })
}
