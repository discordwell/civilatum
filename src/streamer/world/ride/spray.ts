import { dice, hex, turned, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { puff } from '../../roll/props/kit'
import type { State, World } from '../types'
import { skinAt } from './water'

// What water does when he gets into it: a crown of drops and a ring that runs away over it; and while he pedals the log, it
// throws water up behind him like the wheel of a steamer. All out of the state alone, as in carfx.ts.

const foam = hex(0xffffff), drop = hex(0xd3f4fb)
const FLAT = 3
const LONG = 46

/** A white ring on the water, `r` wide to its outer edge. */
function ring(s: Sink, o: V3, r: number, wide: number): void {
  const n = 22
  const at = (i: number, k: number): V3 => {
    const a = (i / n) * Math.PI * 2
    return [o[0] + Math.cos(a) * k, o[1] + 0.05, o[2] + Math.sin(a) * k]
  }
  for (let i = 0; i < n; i++) s.quad(at(i, r - wide), at(i + 1, r - wide), at(i + 1, r), at(i, r), [0, 1, 0], foam, FLAT)
}
function ball(s: Sink, at: V3, size: number, i: number): void {
  if (size > 0.03) puff(s, turned(at, i), [size, size, size], i % 3 ? drop : foam, 6, FLAT)
}

export function spray(s: Sink, st: State, w: World): void {
  for (const m of st.moments) {
    const age = st.tick - m.tick
    if (m.kind !== 'splash' || age > LONG || m.what) continue
    const y = skinAt(w, st, m.at[0], m.at[2])
    if (y === null) continue
    const [t, big] = [age / 60, 0.45 + 0.75 * clamp(m.power)]
    const u = age / LONG
    ring(s, [m.at[0], y, m.at[2]], 0.8 + 4.6 * big * Math.sqrt(u), 0.42 * (1 - u) * big + 0.02)
    if (u > 0.12) ring(s, [m.at[0], y, m.at[2]], 0.5 + 3.4 * big * Math.sqrt(u - 0.12), 0.26 * (1 - u) * big + 0.02)
    for (let i = 0; i < 18; i++) {
      const [a, b, c] = [dice(m.tick + i * 7), dice(m.tick + i * 7 + 1), dice(m.tick + i * 7 + 2)]
      const way = ((i + a * 0.7) / 18) * Math.PI * 2
      const [out, up] = [(1.6 + 2.6 * b) * big, (4 + 5.2 * c) * big]
      const h = up * t - 11 * t * t
      if (h > -0.1) ball(s, [m.at[0] + Math.cos(way) * (0.7 + out * t), y + h, m.at[2] + Math.sin(way) * (0.7 + out * t)], (0.12 + 0.16 * a) * big * (1 - u * 0.6), i)
    }
  }
  const r = st.ride
  // With the duck on his head he goes like a boat, and what he throws up is drawn there (hats/works/sea.ts).
  if (r.kind !== 'wheel' || st.fall || st.held || r.wet < 0.3 || Math.abs(r.v) < 0.5 || st.top?.id === 'duck') return
  const y = skinAt(w, st, r.at[0], r.at[2])
  if (y === null) return
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const way = Math.sign(r.v)
  const much = clamp(Math.abs(r.v) / 3) * clamp(r.wet * 1.4)
  // Where he has just been, rings open and are gone.
  for (let i = 0; i < 4; i++) {
    const age = ((st.tick % 16) + i * 16) / 60
    const back = r.v * age
    ring(s, [r.at[0] - c * back, y, r.at[2] - n * back], 0.8 + 1.5 * age, 0.2 * (1 - age / 1.1) * much)
  }
  // Up behind it, over the wheel's back edge.
  for (let i = 0; i < 9; i++) {
    const life = 24 + dice(i) * 10
    const born = st.tick / life + i / 9
    const [t, k] = [((born % 1) * life) / 60, Math.floor(born) * 9 + i]
    const [a, b, e] = [dice(k), dice(k + 1), dice(k + 2)]
    const [out, up] = [-way * (0.95 + (0.8 + 1.8 * b) * t), 2.6 + 2.6 * a]
    const h = up * t - 9 * t * t
    if (h > 0) ball(s, [r.at[0] + c * out - n * (e - 0.5) * 0.8, y + h, r.at[2] + n * out + c * (e - 0.5) * 0.8], (0.08 + 0.1 * b) * much, i)
  }
}
