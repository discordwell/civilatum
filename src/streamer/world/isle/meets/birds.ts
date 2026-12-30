import { add, turned } from '../../../deadwatch/ending/mesh'
import { seagull } from '../../cast/seagull'
import { scale } from '../../hero/frame'
import type { Fall, Sink, State, V3 } from '../../types'
import { from, ramp, SEEN, sides, type MeetsMe } from '.'

/** The heading from one point to another. */
const towards = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])

/** On the way down it comes in beside him, looks at him for a while, and brakes. Or it has seen him come down: it sets down beside him and looks; and when he looks round, it was not looking. */
export function gull(m: Sink, s: State, me: MeetsMe, f?: Fall, t = 0): void {
  if (f) {
    const { a, b } = sides(f, me.side), comes = ramp(t, 0, 24), leaves = Math.max(0, t - 74) / 60
    const o = from(f.him.at, a, 0.7 - 2.5 * (1 - comes), b, 2.1 + 6 * (1 - comes) + leaves * 3, 0.1 + 7 * (1 - comes) + 22 * leaves * leaves + 0.08 * Math.sin(t * 0.3))
    const yaw = Math.atan2(-a[2], a[0]), blinks = t > 44 && t < 52
    // Its head comes round to him, and back, and round again.
    const look = me.side * 1.35 * (ramp(t, 20, 28) - ramp(t, 47, 52) + ramp(t, 56, 61))
    return void seagull(m, scale(turned(o, yaw, 0, -0.55 * (1 - ramp(t, 70, 80))), 1.05), { flap: leaves > 0 ? 0.5 + 0.5 * Math.sin(t * 0.55) : blinks ? 0.2 : 0.34 + 0.05 * Math.sin(t * 0.9), look })
  }
  const g = me.seen!
  const age = s.tick - g.tick, comes = ramp(age, 6, SEEN.comes), away = Math.max(0, s.tick - g.off - SEEN.stays) / 60
  if (age < 6) return
  const him = s.fall?.him.at ?? s.ride.at
  const yaw = towards(g.at, him)
  const back: V3 = [Math.cos(yaw + 2.2), 0, -Math.sin(yaw + 2.2)]
  const o = add(add(g.at, back, 7 * (1 - comes) + away * 9), [0, 1, 0], 5.5 * (1 - comes) + away * 7)
  const flies = comes < 1 || away > 0
  // He looks round: it looks at the sky.
  const since = s.tick - g.off, innocent = g.off < 1e8 ? ramp(since, 4, 12) : 0
  const tilts = flies ? 0 : 0.22 * Math.sin(Math.floor(age / 34) * 2.6) * (1 - innocent)
  seagull(m, scale(turned(o, away ? yaw + 2.2 : yaw, tilts), 1.05), { flap: flies ? 0.5 + 0.5 * Math.sin(age * 0.6) : 0, look: innocent * 1.5 + tilts })
}

const MANY = 13
/** They come across in a wedge, and he goes through the middle of it. One of them sits on him for a while after that. */
export function flock(m: Sink, s: State, me: MeetsMe, f: Fall): void {
  const { a, b } = sides(f, me.side)
  // From the side, so fast that the middle of it is there when he is.
  const met = me.met < 1e8, t = met ? s.tick - me.met : 0
  const left = met ? 0 : Math.max(0, f.him.at[1] - me.at[1]) / 27
  const mid: V3 = [f.him.at[0], me.at[1], f.him.at[2]]
  for (let i = 0; i < MANY; i++) {
    const k = i - (MANY - 1) / 2, off = Math.abs(k)
    if (met && i === 6) {
      // On his belly, where one sees both their faces. He has not noticed yet where he sits.
      const up = ramp(t, 40, 60)
      seagull(m, scale(turned(from(f.him.at, a, -0.5, b, 0, 0.62 + 5 * up), Math.atan2(-a[2], a[0]) + Math.PI, 0.1 * Math.sin(t * 0.4)), 0.5), { flap: up ? 0.5 + 0.5 * Math.sin(t) : 0, look: Math.sin(t * 0.16) * 1.2 })
      continue
    }
    const u = t / 60, wild = 7 + 5 * Math.abs(Math.sin(i * 5.1)), way = i * 2.39
    const o = add(from(mid, a, k * 1.15 + Math.cos(way) * wild * u, b, -left * 13 - off * 1.05 + 1.2 + Math.sin(way) * wild * u + (met ? 0 : 0), 0.25 * Math.sin(s.tick * 0.2 + i)), [0, 1, 0], u * (6 + 4 * Math.sin(i * 3.3)))
    const yaw = Math.atan2(-b[2], b[0]) + (met ? way * Math.min(1, u * 5) : 0)
    seagull(m, scale(turned(o, yaw, 0, met ? 0.4 * Math.sin(t * 0.5 + i) : 0), 0.5), { far: 1, flap: 0.5 + 0.5 * Math.sin(s.tick * (met ? 1.1 : 0.42) + i * 1.3) })
  }
}
