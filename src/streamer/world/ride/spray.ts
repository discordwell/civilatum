import { dice, hex, mix3, turned, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { puff } from '../../roll/props/kit'
import { STUFF, type State, type World } from '../types'
import { skinAt } from './water'

// What water does when he gets into it: a crown of drops and a ring that runs away over it; and while he pedals the log, it
// throws water up behind him like the wheel of a steamer. All out of the state alone, as in carfx.ts.

const foam = hex(0xf6fbfa)
/** Two kinds of drops with the light in them, and what is left of that at night. */
const CLEAR = [hex(0xc4e9ea), hex(0xdcf0ec)] as const, MOONLIT = hex(0x4a6088)
const LONG = 46

/** Foam that runs away over the water in a ring, `r` wide to its outer edge. It is not drawn with a compass: here it is thick, there thin, and in some places there is none. `seed`: which one. */
function ring(s: Sink, o: V3, r: number, wide: number, seed: number): void {
  const n = 44
  /** How much of it there is at each of them. */
  const much = (i: number): number => clamp(1.25 * (0.5 + 0.5 * Math.sin((i / n) * Math.PI * 2 * 3 + seed * 1.7)) * dice(seed * 31 + (i % n)) + 0.55 * dice(seed * 17 + (i % n) * 3) - 0.18)
  const at = (i: number, k: number): V3 => {
    const a = (i / n) * Math.PI * 2, out = r - wide * (0.5 - k * much(i) * 0.5) + 0.05 * r * (dice(seed * 7 + (i % n)) - 0.5)
    return [o[0] + Math.cos(a) * out, o[1] + 0.05, o[2] + Math.sin(a) * out]
  }
  for (let i = 0; i < n; i++) if (much(i) + much(i + 1) > 0.3) s.quad(at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1), [0, 1, 0], foam, STUFF.matt)
}
/** A drop, longer the faster it is: `v` metres a second up. */
function ball(s: Sink, at: V3, size: number, i: number, v: number, night: number): void {
  if (size > 0.02) puff(s, turned(at, i), [size, size * (1 + 0.16 * Math.abs(v)), size], mix3(CLEAR[i % 3 ? 0 : 1], MOONLIT, night), 10, STUFF.glow)
}

export function spray(s: Sink, st: State, w: World): void {
  for (const m of st.moments) {
    const age = st.tick - m.tick
    if (m.kind !== 'splash' || age > LONG || m.what) continue
    const y = skinAt(w, st, m.at[0], m.at[2])
    if (y === null) continue
    const [t, big] = [age / 60, 0.45 + 0.75 * clamp(m.power)]
    const u = age / LONG
    ring(s, [m.at[0], y, m.at[2]], 0.8 + 4.6 * big * Math.sqrt(u), 0.62 * (1 - u) * big + 0.02, m.tick)
    if (u > 0.12) ring(s, [m.at[0], y, m.at[2]], 0.5 + 3.4 * big * Math.sqrt(u - 0.12), 0.44 * (1 - u) * big + 0.02, m.tick + 5)
    for (let i = 0; i < 40; i++) {
      const [a, b, c] = [dice(m.tick + i * 7), dice(m.tick + i * 7 + 1), dice(m.tick + i * 7 + 2)]
      const way = ((i + a * 0.7) / 40) * Math.PI * 2
      const [out, up] = [(1.6 + 2.6 * b) * big, (4 + 5.2 * c) * big]
      const h = up * t - 11 * t * t
      if (h > -0.1) ball(s, [m.at[0] + Math.cos(way) * (0.7 + out * t), y + h, m.at[2] + Math.sin(way) * (0.7 + out * t)], (0.035 + 0.075 * a * a) * big * (1 - u * 0.6), i, up - 22 * t, st.night ?? 0)
    }
  }
  const r = st.ride
  if (r.kind !== 'wheel' || st.fall || st.held || r.wet < 0.3 || Math.abs(r.v) < 0.5) return
  const y = skinAt(w, st, r.at[0], r.at[2])
  if (y === null) return
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const way = Math.sign(r.v)
  const much = clamp(Math.abs(r.v) / 3) * clamp(r.wet * 1.4)
  // Where he has just been, rings open and are gone.
  for (let i = 0; i < 4; i++) {
    const age = ((st.tick % 16) + i * 16) / 60
    const back = r.v * age
    ring(s, [r.at[0] - c * back, y, r.at[2] - n * back], 0.8 + 1.5 * age, 0.34 * (1 - age / 1.1) * much, Math.floor(st.tick / 16) - i)
  }
  // Up behind it, over the wheel's back edge.
  for (let i = 0; i < 9; i++) {
    const life = 24 + dice(i) * 10
    const born = st.tick / life + i / 9
    const [t, k] = [((born % 1) * life) / 60, Math.floor(born) * 9 + i]
    const [a, b, e] = [dice(k), dice(k + 1), dice(k + 2)]
    const [out, up] = [-way * (0.95 + (0.8 + 1.8 * b) * t), 2.6 + 2.6 * a]
    const h = up * t - 9 * t * t
    if (h > 0) ball(s, [r.at[0] + c * out - n * (e - 0.5) * 0.8, y + h, r.at[2] + n * out + c * (e - 0.5) * 0.8], (0.035 + 0.05 * b) * much, i, up - 18 * t, st.night ?? 0)
  }
}
