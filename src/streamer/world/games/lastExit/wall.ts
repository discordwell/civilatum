// The storm as one sees it: a wall of cloud from one edge of the map to the other, 90 m high, with a face in it; and the head it
// stretches out to the tail of the car. Both are the cast's; here they get what they do and what they look at.
import { FLOATS, mul, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { puff } from '../../../roll/props/kit'
import { stormWall, type Storm as Pose } from '../../cast'
import { CLOUD } from '../../places/exit/storm'
import { STUFF } from '../../types'
import { setDown } from './goods'
import type { Trip } from './state'
import { awayOf } from './trip'

/** Behind the front come so many metres of grey, then so many in which the squares fall, and then the wall: close by, and as it is on the road. */
export const depth = (deep: number) => ({ grey: mix(7, 45, deep), drops: mix(8, 20, deep), wall: mix(27, 79, deep) })
/** Beside what its face stands: it looks at them past the canopy, and else over their shoulders. */
export const faceAt = (r: Trip, me: V3, narrow = false): number => (r.phase === 'wait' ? me[2] + (narrow ? 9.5 : 19) : r.sneezed || r.jump ? me[2] : me[2] * 0.7)

/** Nothing of the storm is ever eaten by it, and nothing of it pales. */
function asCloud(s: Sink, from: number) {
  for (let i = from + 9; i < s.n; i += FLOATS) s.data[i] = s.data[i] === STUFF.flat ? STUFF.cloudlit : STUFF.cloud
}

/** `x`: where the front of the wall stands; `wire`: the end of what it sucks in. */
export function wall(s: Sink, r: Trip, x: number, me: V3, tick: number, wire?: V3, ahead?: number, narrow = false) {
  // The bug stormAhead: it stands on the road before them and looks this way.
  if (ahead !== undefined) {
    const from = s.n
    stormWall(s, turned([ahead + 22, -2, me[2]], Math.PI), { target: [me[0], me[1] + 3, me[2]], chase: 0.5 + 0.5 * Math.sin(tick / 60), time: tick / 60 })
    return asCloud(s, from)
  }
  const from = s.n, z = faceAt(r, me, narrow) + awayOf(r, tick) * 74, t = tick / 60
  const pose: Pose = { ...mood(r, tick), time: t, chase: 0.5 + 0.5 * Math.sin(t * 0.9), target: [me[0], me[1] + 5, me[2]], wire, flash: flash(tick) }
  // It ducks to look under the canopy; at the canyon it stands up.
  const lift = r.phase === 'wait' ? -7 * ease((tick - r.since) / 60 - 0.4) : r.jump ? 9 : 0
  stormWall(s, turned([x - 24, -2 + lift, z], 0), pose)
  // Beyond the last bank its two arms come round one.
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) {
    const w = Math.sin(t * 0.5 + i * 2 + k), a = i / 5
    const o: V3 = [x - 30 + a * a * 170, 24 - a * 6 + w * 2, z + k * (128 + a * 62)]
    puff(s, turned(o, i), [30 - a * 6, 34 - a * 10, 27], i % 2 ? CLOUD.base : CLOUD.deep, 11, 0, 7)
    puff(s, turned([o[0] - 14, 52 - a * 22, o[2] + k * 8], i), [27, 24, 25], CLOUD.deep, 10, 0, 6)
  }
  // The lamp stays lit in there.
  if (r.gone.includes('lamp') && r.phase === 'drive' && r.storm.x > r.lamp) {
    const k = 3, f = turned([x + 4, 30 + Math.sin(t * 0.7) * 4, z + 46 + Math.cos(t * 0.5) * 5], t * 0.4, Math.sin(t) * 0.4, Math.cos(t * 0.8) * 0.5)
    const lit = s.n
    setDown(s, 'lamp', { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) })
    for (let i = lit + 9; i < s.n; i += FLOATS) s.data[i] = STUFF.flat
  }
  asCloud(s, from)
}
/** Lightning in it, now and then. */
const flash = (tick: number) => {
  const u = (tick % 411) / 60
  return u < 0.5 ? Math.max(0, Math.sin(u * 40)) * (1 - u * 2) * 0.6 : 0
}

/** What its face does, from what goes on. */
function mood(r: Trip, tick: number): Pose {
  const { mood: m, since } = r.storm, t = (tick - since) / 60
  const sneeze = r.sneezed && !r.landed ? (tick - r.sneezed) / 60 : 9
  if (sneeze < 1) return { sneeze: ease(sneeze / 0.35) * (1 - ease((sneeze - 0.6) / 0.4)), shut: 1 }
  if (m === 'hit') return { shut: 1 }
  if (m === 'sleeps') return { shut: 1 }
  // It has not been here at all.
  if (m === 'waits') return { target: undefined, glare: Math.sin(tick / 50), shut: Number(tick % 170 < 9) * 0.9 }
  if (r.stopped && t < 2.6 && r.way < 830) return { belch: Math.max(0, Math.sin((t - 0.7) * 1.7)) }
  return { shut: Number(tick % 233 < 8) }
}

/** Its head, small and near, on a long neck out of the wall: at the tail of the car. */
export function head(s: Sink, r: Trip, wallAt: V3, tail: Frame, tick: number, eye: V3): V3 {
  const hand = [0, 1, 2].reduce((sum, i) => sum + (eye[i]! - tail.o[i]!) * tail.z[i]!, 0) < 0 ? -1 : 1
  const from = s.n, { reach, mood: m, since, hits } = r.storm, t = (tick - since) / 60, u = ease(reach)
  // Turned a little to whoever looks on from the side of the road.
  const pushes = m === 'pushes', aside = pushes ? 0 : -0.62 * hand
  const back = -7.4 - (1 - u) * 24
  const to: V3 = [0, 1, 2].map((i) => tail.o[i]! + tail.x[i]! * back + tail.y[i]! * -0.1 + tail.z[i]! * (pushes ? 0 : -1.5 * hand)) as unknown as V3
  const n = 11
  for (let i = 0; i < n; i++) {
    const v = i / n, w = Math.sin(v * Math.PI)
    const p: V3 = [mix(wallAt[0], to[0] - 5, v), mix(9, to[1] + 3.2, v) + w * (pushes ? -2 : 3) + Math.sin(tick * 0.12 + i) * 0.5, mix(wallAt[2], to[2], v) + Math.sin(tick * 0.08 + i * 0.9) * w * 2]
    const q = mix(8, 3.7, v) * (1 + 0.08 * Math.sin(tick * 0.2 + i * 2))
    puff(s, turned(p, i), [q, q * 0.92, q], i % 2 ? CLOUD.base : CLOUD.light, 11, 0, 6)
  }
  // It remembers the handbag, and the second time looks at it first.
  const wary = m === 'bites' && hits > 0 && t < 1
  const shut = m === 'hit' ? 1 : 0
  const k = 0.115, f = turned(to, Math.atan2(-tail.x[2], tail.x[0]) + aside, 0, m === 'hit' ? 0.4 * Math.sin(Math.min(1, t * 3) * Math.PI) : 0)
  // The back of its head.
  for (const [x, y, z, q] of [[-2.4, 3.4, 0, 3.7], [-1.3, 2.9, 2.9, 2.9], [-1.3, 2.9, -2.9, 2.9], [-1.3, 5, 0, 2.9], [-0.9, 5.4, 2, 1.9], [-0.9, 5.4, -2, 1.9]] as const)
    puff(s, turned([0, 1, 2].map((e) => f.o[e]! + f.x[e]! * x + f.y[e]! * y + f.z[e]! * z) as unknown as V3, x + z), [q, q * 0.94, q], CLOUD.base, 11, 0, 6)
  const start = s.n
  const { mouth } = stormWall(s, { ...f, o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, { shut, glare: wary ? -1 : 0, suck: m === 'pushes' ? 0.9 : 0, time: tick / 60 })
  // The whole wall, a ninth of its size, set down behind the car: only its middle is the head.
  const d = s.data
  let j = start
  for (let i = start; i < s.n; i += FLOATS * 3) {
    if ([0, 1, 2].some((c) => Math.abs(d[i + c * FLOATS + 2]!) > 43 || d[i + c * FLOATS + 1]! > 60 || d[i + c * FLOATS]! < -17)) continue
    for (let c = 0; c < 3; c++) {
      const a = i + c * FLOATS, b = j + c * FLOATS
      const [x, y, z, nx, ny, nz] = [d[a]! * k, d[a + 1]! * k, d[a + 2]! * k, d[a + 3]!, d[a + 4]!, d[a + 5]!]
      for (let e = 0; e < 3; e++) {
        d[b + e] = f.o[e]! + f.x[e]! * x + f.y[e]! * y + f.z[e]! * z
        d[b + 3 + e] = f.x[e]! * nx + f.y[e]! * ny + f.z[e]! * nz
      }
      for (let e = 6; e < FLOATS; e++) d[b + e] = d[a + e]!
    }
    j += FLOATS * 3
  }
  s.n = j
  asCloud(s, from)
  const [mx, my, mz] = [mouth.o[0] * k, mouth.o[1] * k, mouth.o[2] * k]
  return [0, 1, 2].map((e) => f.o[e]! + f.x[e]! * mx + f.y[e]! * my + f.z[e]! * mz) as unknown as V3
}
export const reaches = (r: Trip) => r.phase === 'drive' && r.storm.reach > 0.02
export { clamp }
