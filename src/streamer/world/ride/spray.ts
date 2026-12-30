import { add, ball, dice, mul, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { splash } from '../isle/pocket/smoke'
import { STUFF, type State, type World } from '../types'
import { skinAt } from './water'

// What water does when he gets into it: a crown of it stands up all round him, tears, and falls as drops; and while he pedals the log, he throws it up behind him like the wheel
// of a steamer. All out of the state alone, as in carfx.ts. What stays on the water, the ring that runs away and the foam behind him, the water draws itself (draw/foam.ts).

/** How fast it falls, and for how many ticks any of it is in the air. */
const G = 17, LONG = 62
const DROP: RGB = [0.86, 0.96, 1]

/** Thrown from `o` with `v`, `t` seconds ago. */
const flies = (o: V3, v: V3, t: number): { at: V3; v: V3 } => ({ at: add(add(o, v, t), [0, 1, 0], -0.5 * G * t * t), v: add(v, [0, 1, 0], -G * t) })
/** A drop, as round as one, and drawn out a little the way it falls. */
export function drop(s: Sink, at: V3, r: number, v: V3): void {
  if (r > 0.008) ball(s, { o: at, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [r, r * (1 + Math.min(0.9, Math.abs(v[1]) * 0.09)), r], DROP, STUFF.gloss, 8)
}

/** He is in: the more so the harder. */
function crown(s: Sink, o: V3, big: number, t: number, seed: number): void {
  const r = (i: number, k: number): number => dice(seed + i * 7 + k)
  // The wall of it, all round him and a little outwards, no two rags alike; low ones between the high.
  for (let i = 0; i < 26; i++) {
    const high = i % 2, a = ((i + 0.8 * r(i, 0)) / 26) * 6.2832, out: V3 = [Math.cos(a), 0, Math.sin(a)]
    const born = high ? 0 : 0.03 + 0.05 * r(i, 1), life = (high ? 0.72 : 0.5) * (0.75 + 0.45 * r(i, 2)) * Math.sqrt(big), u = (t - born) / life
    if (u < 0 || u > 1) continue
    const p = flies(add(o, out, 0.55), add(mul(out, (high ? 1.5 : 2.8) * (0.7 + 0.7 * r(i, 3)) * big), [0, 1, 0], (high ? 5.2 : 2.9) * (0.6 + 0.6 * r(i, 4)) * Math.sqrt(big)), t - born)
    if (p.at[1] < o[1] - 0.25) continue
    splash(p.at, p.v, (0.2 + 0.16 * r(i, 5) + 0.42 * u) * big, 0.98 * (1 - u) ** 0.7, i + seed % 89)
  }
  // Hard enough, and it closes over him: up shoots what had to go somewhere.
  if (big > 0.8) for (let i = 0; i < 8; i++) {
    const born = 0.1 + 0.02 * i, life = 0.62 + 0.25 * r(i, 11), u = (t - born) / life
    if (u < 0 || u > 1) continue
    const p = flies(o, [(r(i, 12) - 0.5) * 1.5, (7.4 - 0.5 * i) * Math.sqrt(big), (r(i, 13) - 0.5) * 1.5], t - born)
    if (p.at[1] > o[1] - 0.25) splash(p.at, p.v, (0.22 + 0.36 * u) * big, 0.95 * (1 - u) ** 0.8, i * 3 + seed % 71)
  }
  for (let i = 0; i < 34; i++) {
    const a = r(i, 21) * 6.2832, out: V3 = [Math.cos(a), 0, Math.sin(a)]
    const p = flies(add(o, out, 0.6), add(mul(out, (1.2 + 3.4 * r(i, 22)) * big), [0, 1, 0], (3.4 + 5 * r(i, 23)) * Math.sqrt(big)), t)
    if (p.at[1] > o[1]) drop(s, p.at, (0.018 + 0.036 * r(i, 24) ** 2) * Math.min(1, t * 14), p.v)
  }
}

export function spray(s: Sink, st: State, w: World): void {
  for (const m of st.moments) {
    const age = st.tick - m.tick
    if (m.kind !== 'splash' || age > LONG || m.what) continue
    const y = skinAt(w, st, m.at[0], m.at[2])
    if (y !== null) crown(s, [m.at[0], y, m.at[2]], 0.45 + 0.75 * clamp(m.power), age / 60, m.tick)
  }
  const r = st.ride
  // With the duck on his head he goes like a boat, and what he throws up is drawn there (hats/works/sea.ts).
  if (r.kind !== 'wheel' || st.fall || st.held || r.wet < 0.3 || Math.abs(r.v) < 0.5 || st.top?.id === 'duck') return
  const y = skinAt(w, st, r.at[0], r.at[2])
  if (y === null) return
  // Up behind it, over the wheel's back edge.
  const way = Math.sign(r.v), back: V3 = [-Math.cos(r.yaw) * way, 0, Math.sin(r.yaw) * way], side: V3 = [-back[2], 0, back[0]]
  const much = clamp(Math.abs(r.v) / 3) * clamp(r.wet * 1.4)
  for (let i = 0; i < 16; i++) {
    const life = 0.42 + 0.2 * dice(i), born = st.tick / 60 / life + i * 0.618, u = born % 1, k = Math.floor(born) * 16 + i, t = u * life
    const [a, b, e] = [dice(k), dice(k + 1), dice(k + 2)]
    const p = flies([r.at[0] + back[0] * 0.8 + side[0] * (e - 0.5) * 0.7, y, r.at[2] + back[2] * 0.8 + side[2] * (e - 0.5) * 0.7], add(add(mul(back, 0.5 + 1.7 * b), side, (e - 0.5) * 1.2), [0, 1, 0], (2.5 + 2.3 * a) * (0.6 + 0.4 * much)), t)
    if (p.at[1] < y - 0.1) continue
    if (i % 2) splash(p.at, p.v, (0.13 + 0.3 * u) * (0.6 + 0.4 * much), 0.92 * (1 - u) ** 0.8 * much, k % 97)
    else drop(s, p.at, (0.016 + 0.026 * b) * much, p.v)
  }
}
