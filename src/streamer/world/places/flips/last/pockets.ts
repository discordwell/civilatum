import { add, clamp, cross, hex, lerp, mul, smooth, stamp, Sink, turned, unit, type Frame, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { wears } from '../../../hero/worn'
import { beats, nearer, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { smalls } from '../../../things/small'
import { STUFF, type Actor, type Site, type State } from '../../../types'
import { F, LOOP } from '../plan'

// Whoever stands on his head in a loop loses what he has in his pockets. It lies all over the lot when he comes out, and at the very end something falls that nobody could have had in there. The second time they are
// empty: a moth.

const ID = 'flips.loop.last'
const theirs = (s: State): Beat | undefined => s.cast[ID] as Beat | undefined
/** What, where it lands beyond the loop's foot and beside its middle, how many ticks after the first it falls, how high it hops. */
const THINGS: readonly (readonly [name: string, x: number, z: number, after: number, hops: number])[] = [
  ['coin', 4, -1.9, 24, 1.2], ['clothesPeg', 5.5, 2.2, 30, 1], ['coinTails', 8, -2.2, 38, 1.4], ['die', 9.5, 1.9, 46, 1.7], ['paperClip', 11, -1.8, 52, 1], ['coin', 13, 2.3, 58, 1.5], ['buttonRed', 14.5, -2.1, 64, 1.3], ['coinTails', 16.5, 1.7, 71, 1.6], ['match', 18, -2, 77, 0.8],
  ['mug', 25.5, 3, 112, 0.6],
]
const HIGH = 2 * LOOP.r - 1.2, G = 14.5, DROPS = Math.sqrt((2 * HIGH) / G) * 60, HOPS = 26, LIES = 60 * 14
const FLUTTERS = 150

export function setPockets(site: Site): void {
  const made = new Map<string, Sink>()
  const part = (name: string): Sink => { let it = made.get(name); if (!it) made.set(name, (it = new Sink())), smalls[name]!.draw(it); return it }
  const me: Actor<Beat & { on: boolean }> = {
    id: ID, at: [LOOP.x + 10, F, LOOP.z1], wakes: 90, seen: 110, sudden: true,
    begin: () => ({ ...quiet(), on: false }),
    step(m, s) {
      const on = s.rail?.id === 'flips.loop' && !s.fall, t = s.tick - m.tick
      if (on && !m.on && s.ride.at[1] > F + HIGH - 1) { m.on = true; beats(m, s) }
      if (!on) {
        if (m.on && which(m, 2) === 1) say(s, 'leaf', 1, s.ride.at, 0.7), (m.tick = s.tick)
        m.on = false
      }
      if (which(m, 2) !== 0 || t > 330) return
      for (const [name, x, z, after] of THINGS) if (t === Math.round(after + DROPS)) say(s, name === 'mug' ? 'clang' : name === 'match' ? 'tk' : 'clink', name === 'mug' ? 3 : 1, [LOOP.x + x, F, LOOP.z1 + z], name === 'mug' ? 0.7 : 0.8)
    },
    draw(m, sink, s, shot) {
      const t = s.tick - m.tick
      if (m.n < 1 || which(m, 2) !== 0 || t > LIES || t < 0) return
      for (const [i, [name, x, z, after, hops]] of THINGS.entries()) {
        const u = (t - after) / DROPS, v = clamp((t - after - DROPS) / HOPS), w = clamp((t - after - DROPS - HOPS) / (HOPS * 0.6))
        if (u < 0) continue
        const down = Math.min(1, u), high = u < 1 ? HIGH * (1 - down * down) : hops * (4 * v * (1 - v) + 0.35 * 4 * w * (1 - w)), over = 1 - smooth(v), spin = u < 1 ? u * 9 + i : i + 9 + 3 * over
        const size = name === 'mug' ? 1 : 1.9, roll = name === 'mug' ? over * 6.283 * u : over * u * 7
        stamp(sink, part(name), turned([LOOP.x + lerp(1.5, x, down) + 0.8 * v, F + high + (over && u < 1 ? 0.3 : 0.02), LOOP.z1 + z * nearer(shot) * down + 0.2 * v], spin, roll, roll * 0.6), size)
      }
    },
  }
  site.actor(me)
}

// ---- the moth

const WING: RGB = [1.25, 1.1, 0.88], DUST: RGB = [1.5, 1.4, 1.2], DARK = hex(0x4a3f3a)
const MOTH = { on: (m: Beat | undefined, s: State): number => (m && m.n > 0 && which(m, 2) === 1 && s.rail?.id !== 'flips.loop' ? s.tick - m.tick : -1) }
/** Where it is, ahead of him, to his right, and up. */
const flies = (t: number): V3 => [0.4 + t * 0.02 + 0.35 * Math.sin(t * 0.13), 0.7 + Math.min(1.3, t * 0.03) + 0.35 * Math.sin(t * 0.09), 1.9 + Math.min(1.1, t * 0.022) + 0.28 * Math.sin(t * 0.21)]
wears(ID, {
  pose(p, s) {
    const t = MOTH.on(theirs(s), s)
    if (t < 6 || t > FLUTTERS || s.fall) return
    const [a, r, y] = flies(t)
    Object.assign(p, { gaze: [a + 0.3, y - 1.4, r], you: 0, brow: 0.5, wide: 0.3 })
  },
  draw(sink, s) {
    const t = MOTH.on(theirs(s), s)
    if (t < 0 || t > FLUTTERS || s.fall) return
    const [a, r, y] = flies(t), [c, n] = [Math.cos(s.ride.yaw), -Math.sin(s.ride.yaw)], o: V3 = [s.ride.at[0] + c * a - n * r, s.ride.at[1] + y, s.ride.at[2] + n * a + c * r]
    const f = turned(o, s.ride.yaw + 0.6 * Math.sin(t * 0.07) - 0.5, 0, 0.35), k = Math.min(1, t / 8) * (t > FLUTTERS - 14 ? (FLUTTERS - t) / 14 : 1), open = 0.2 + 1.15 * Math.abs(Math.sin(t * 0.55))
    moth(sink, f, 1.05 * k, open)
  },
})
function moth(s: Sink, f: Frame, k: number, open: number): void {
  const p = (x: number, y: number, z: number): V3 => add(add(add(f.o, f.x, x * k), f.y, y * k), f.z, z * k)
  for (const d of [-1, 1]) {
    const out = (r: number, x: number): V3 => p(x, Math.sin(open) * r, d * Math.cos(open) * r), nrm = unit(mul(cross(add(out(1, 0.3), p(0, 0, 0), -1), f.x), d))
    for (const [tip, back, c] of [[out(1, 0.42), out(0.72, -0.2), WING], [out(0.72, -0.2), out(0.5, -0.62), DUST]] as const) {
      s.room(3)
      for (const q of [p(0.12, 0, 0), tip, back]) s.corner(q[0], q[1], q[2], nrm[0], nrm[1], nrm[2], c, STUFF.cloth)
      s.room(3)
      for (const q of [p(0.12, 0, 0), back, p(-0.3, 0, 0)]) s.corner(q[0], q[1], q[2], nrm[0], nrm[1], nrm[2], c, STUFF.cloth)
    }
    const e = [p(0.32, 0.02, d * 0.03), p(0.62, 0.22, d * 0.2), p(0.6, 0.24, d * 0.16)]
    s.room(3)
    for (const q of e) s.corner(q[0], q[1], q[2], f.y[0], f.y[1], f.y[2], DARK, STUFF.matt)
  }
  const [a, b] = [p(0.34, 0, 0), p(-0.42, -0.04, 0)]
  for (const [y, z] of [[0.09, 0], [0, 0.09], [-0.09, 0], [0, -0.09]] as const) { const q = p(0, y, z), w = p(0, z, -y); s.room(6); for (const v of [a, q, w, b, w, q]) s.corner(v[0], v[1], v[2], f.y[0], f.y[1], f.y[2], DUST, STUFF.fur) }
}
