import { mul, turned, type Frame } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride/moments'
import { smalls } from '../../../things'
import type { V3 } from '../../../types'
import type { Comer, ComerKind } from '../comers'
import { byHim, flat, isFree } from '../feet'
import { behind, now, rolls, roomFor, secs, seenBy, sideFor } from './move'

// A coin rolls up beside him, keeps him company for a few metres, runs out of road in ever smaller rounds and falls over: wowowowow. Heads, a mouse. Tails, a cheese.

/** Larger than it is, as a hat is that wants to be found; its radius then. */
const LARGE = 1.8, R = 0.2 * LARGE
/** Seconds beside him; and seconds it takes to lie still. */
const ALONG = 4.2, FALLS = 1.5
/** Standing on its rim, `lean` from upright, rolled `far`. */
function rim(c: Comer, lean: number, far: number): Frame {
  const [cs, n] = [Math.cos(lean), Math.sin(lean)], a = -far / R
  const go: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)], side: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)]
  const y: V3 = [side[0] * cs, n, side[2] * cs], up: V3 = [-side[0] * n, cs, -side[2] * n]
  const [u, v] = [Math.cos(a), Math.sin(a)]
  const x: V3 = [go[0] * u + up[0] * v, up[1] * v, go[2] * u + up[2] * v], z: V3 = [y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]]
  return { o: [c.at[0] + up[0] * R, c.at[1] + up[1] * R + 0.01, c.at[2] + up[2] * R], x, y, z: [-z[0], -z[1], -z[2]] }
}
export const coin: ComerKind = {
  can: (s, w) => s.ride.v < 13 && roomFor(s, w, 9, 1.9),
  begin(c, s, w) {
    c.side = sideFor(s, w, 9, 1.9) || c.side
    behind(c, s, w, 11, 1.9)
    Object.assign(c, { v: s.ride.v + 6, does: 'comes' })
    say(s, 'clink', 2, c.at, 0.8)
  },
  step(c, s, w) {
    const r = s.ride, t = secs(c, s), { ahead } = seenBy(s, c.at)
    if (c.does === 'lies') return t < 5 && flat(c.at, r.at) < 60
    if (c.does === 'falls') {
      // Round and round, nearer and nearer to the ground.
      c.v = Math.max(0, 2.2 * (1 - t / FALLS))
      c.yaw += 0.12 + t * 0.35
      c.at = [c.at[0] + Math.cos(c.yaw) * c.v / 60, c.at[1], c.at[2] - Math.sin(c.yaw) * c.v / 60]
      if (Math.floor(t * (6 + t * 9)) !== c.m) {
        c.m = Math.floor(t * (6 + t * 9))
        say(s, 'tk', 1, c.at, 0.5 * (1 - t / FALLS))
      }
      if (t < FALLS) return true
      now(c, s, 'lies')
      say(s, 'clink', 2, c.at, 0.9)
      return true
    }
    if (c.does === 'comes' && ahead > 3.6) now(c, s, 'along')
    // It leans a little towards him now and then, as if it had something to say.
    rolls(c, byHim(s, ahead + 3, (2.3 + (c.does === 'along' ? 2.6 : 0.4) * Math.sin(t * 3.4)) * c.side), c.does === 'comes' ? r.v + 6 : Math.max(2, (r.v + (4 - ahead) * 1.6) * 1.12), w, 0.16)
    if (Math.floor(c.hop / 2.6) !== c.m) {
      c.m = Math.floor(c.hop / 2.6)
      // A whole coin that drops, every 2.6 metres, was one note that stood for nine seconds (2026-12-31).
      say(s, 'tk', 1, c.at, 0.25)
    }
    if (c.does === 'along' && t > ALONG || !isFree(s) || s.tick - c.tick > 60 * 9) {
      now(c, s, 'falls')
      c.m = 0
    }
    return true
  },
  draw(c, sink, s) {
    const t = secs(c, s), thing = c.n % 2 ? smalls.coinTails! : smalls.coin!
    const large = (f: Frame): Frame => ({ o: f.o, x: mul(f.x, LARGE), y: mul(f.y, LARGE), z: mul(f.z, LARGE) })
    if (c.does === 'lies') return thing.pose(sink, large(turned(c.at, c.yaw)), {})
    thing.pose(sink, large(rim(c, c.does === 'falls' ? (Math.PI / 2 - 0.1) * Math.min(1, t / FALLS) ** 0.7 : 0.16 * Math.sin(t * 3.4), c.hop)), {})
  },
}
