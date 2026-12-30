import { add, dice, hex, mul, turned, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { rise } from '../../land/noise'
import { STUFF, type Actor } from '../../types'
import { GIANT, LONG, tipOf } from './giant'
import { highAt, trackNear } from './line'
import type { Tip } from './tip'
import { TIP } from './tip'

// A cone that goes plop is a party popper. Somebody has filled it, long ago, and it has never run out: whoever is shot out of the tip flies in the middle of it all.

const PAPER: readonly RGB[] = [hex(0xff6018), hex(0xfff5d7), hex(0xffc21a), hex(0x35a9f0), hex(0xff5d86), hex(0x2fcf7a)]
/** Pieces of a burst and how many of them are streamers; seconds in the air, at most. */
const MANY = 170, LONG_ONES = 9, LASTS = 6.4
/** How the air holds paper: how soon its speed is gone, and how fast it comes down after that. */
const HOLDS = 1.55, FALLS = 1.75
const flies = (from: V3, v: V3, t: number): V3 => {
  const k = (1 - Math.exp(-HOLDS * t)) / HOLDS
  return [from[0] + v[0] * k, from[1] + v[1] * k - FALLS * (t - k), from[2] + v[2] * k]
}

/** One burst, `t` seconds old. */
function burst(s: Sink, seed: number, t: number, thin: boolean, eye: V3): void {
  const tip = add(GIANT.o, GIANT.x, LONG + 0.3), way = unit(add(GIANT.x, [0, 0.3, 0]))
  for (let i = 0; i < MANY; i += thin ? 2 : 1) {
    const d = (k: number): number => dice(seed * 13.7 + i * 5.1 + k)
    const a = d(0) * 6.2832, r = tipOf * 0.75 * Math.sqrt(d(1)), wide = 0.12 + 0.62 * d(2) ** 1.5, power = 13 + 17 * d(3)
    const from = add(add(tip, GIANT.y, Math.cos(a) * r), GIANT.z, Math.sin(a) * r)
    const v = mul(unit(add(add(way, GIANT.y, Math.cos(a) * wide + 0.18), GIANT.z, Math.sin(a) * wide)), power)
    const [x, y, z] = flies(from, v, t)
    // On the road it lies for a moment, and is gone.
    const foot = highAt(trackNear(x, z, 5).s) - 0.4, left = Math.min(1, (LASTS - t) / 0.7) * rise(-0.6, 0, y - foot)
    // None right before the eye: there it is a wall.
    const near = rise(3, 8, Math.hypot(x - eye[0], y - eye[1], z - eye[2]))
    if (left * near <= 0.02 || y < 2.6) continue
    const c = PAPER[Math.floor(d(4) * PAPER.length)]!
    if (i < LONG_ONES) {
      // A streamer: a strip that is still unrolling behind its head.
      const n = thin ? 8 : 20
      for (let k = 0; k < n; k++) {
        const at = (q: number): V3 => { const u = Math.max(0, t - q * 0.026), p = flies(from, v, u), w = q * 0.42 + t * 5; return [p[0] + Math.cos(w) * 0.3 * Math.min(1, t), p[1] + Math.sin(w * 1.3) * 0.22, p[2] + Math.sin(w) * 0.3 * Math.min(1, t)] }
        const [p, q] = [at(k * (20 / n)), at((k + 1) * (20 / n))], h = 0.065 * left * rise(6, 11, Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]))
        if (h < 0.01) continue
        s.quad([p[0], p[1] - h, p[2]], [q[0], q[1] - h, q[2]], [q[0], q[1] + h, q[2]], [p[0], p[1] + h, p[2]], unit([p[2] - q[2] || 0.01, 0.2, q[0] - p[0]]), c, STUFF.cloth)
      }
      continue
    }
    const f = turned([x + Math.sin(t * 3.1 + i) * 0.25, y, z + Math.cos(t * 2.7 + i) * 0.25], i + t * (d(5) - 0.5) * 7, t * (4 + 6 * d(6)) + i, i * 1.7), big = (0.075 + 0.08 * d(7)) * left * near * Math.min(1, t * 9)
    const p = (u: number, w: number): V3 => add(add(f.o, f.x, u * big * 1.5), f.z, w * big)
    s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.y, c, STUFF.leaves)
  }
}

interface Popper { pops: number[]; was: number }
export const popper: Actor<Popper> = {
  id: 'rally.popper', at: add(GIANT.o, GIANT.x, LONG + 8), wakes: 330, seen: 330, sudden: true,
  begin: () => ({ pops: [], was: -1e6 }),
  step(me, s) {
    const out = (s.cast[TIP] as Tip | undefined)?.out ?? me.was
    if (out > me.was && out === s.tick) me.pops.push(s.tick)
    me.was = Math.max(me.was, out)
    while (me.pops[0] !== undefined && s.tick - me.pops[0] > LASTS * 60) me.pops.shift()
    if (me.pops.length > 3) me.pops.shift()
  },
  draw(me, sink, s, shot) {
    const far = Math.hypot(shot.at[0] - GIANT.o[0], shot.at[2] - GIANT.o[2]) > 130
    for (const at of me.pops) if (s.tick - at < LASTS * 60) burst(sink, at % 997, (s.tick - at) / 60, far || me.pops.length > 1, shot.at)
  },
}
