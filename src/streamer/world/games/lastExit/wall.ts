// The storm as one sees it: a wall of cloud from one edge of the map to the other, 90 m high, with a face in it; and the head it
// stretches out to the tail of the car. Both are the cast's; here they get what they do and what they look at.
import { atIn, FLOATS, mul, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../../roll/math'
import { stormWall, type Storm as Pose } from '../../cast'
<<<<<<< HEAD
import { CLOUD } from '../../cast/figures/storm'
=======
import { CLOUD, tuft } from '../../cast/figures'
>>>>>>> boat/beat-odd~1
import { hang, pole, wire } from '../../places/exit/wires'
import { clouded } from '../../draw/kept'
import { STUFF } from '../../types'
import { setDown } from './goods'
import { runt } from './home'
import type { Trip } from './state'
import { awayOf, spread } from './trip'
import { FROM } from './way'

/** Behind the front come so many metres of grey, then so many in which the squares fall, and then the wall: close by, and as it is on the road. */
export const depth = (deep: number) => ({ grey: mix(7, 45, deep), drops: mix(8, 20, deep), wall: mix(27, 79, deep) })
/** Beside what its face stands: it looks at them past the canopy, and else over their shoulders. */
export const faceAt = (r: Trip, me: V3, narrow = false): number => (r.phase === 'wait' ? me[2] + (narrow ? 9.5 : 19) * spread(r) : r.sneezed || r.jump ? me[2] : me[2] * 0.7)

/** Nothing of the storm is ever eaten by it, and nothing of it pales. */
function asCloud(s: Sink, from: number) {
  for (let i = from + 9; i < s.n; i += FLOATS) s.data[i] = clouded(s.data[i]!)
}

/** In the hairpins one sees it whole: it has the end of the telephone line between its lips and sucks it in as one does spaghetti. 0 to 1. */
const sucks = (r: Trip): number => (r.phase !== 'drive' || r.chase ? 0 : ease((r.way - FROM.climb - 66) / 18) * (1 - ease((r.way - FROM.nothing + 20) / 20)))
/** The poles hop towards it on their line, one after the other, each as high as its face, fall over and go in: pop. What comes back is the end that is in
 * its mouth already. */
function spaghetti(s: Sink, mouth: V3, u: number, t: number): V3 {
  const every = 1.25, apart = 18, tops: V3[] = []
  for (let i = 0; i < 6; i++) {
    // From the right of the picture, where the streamer's face leaves room above it.
    const go = i - ((t / every) % 1), far = Math.max(0, go * apart + 5), near = 1 - clamp((far - 5) / 15), hop = Math.abs(Math.sin((far / apart) * Math.PI * 2)) * 7 * (1 - near)
    // They hop along on the edge of the cliff: from the road one sees them down to their feet.
    const high = 25 * (1 - 0.74 * near) * u, foot: V3 = [mouth[0] + 5 + 17 * (1 - near) + far * 0.12, mix(8.5, mouth[1] - high * 0.2, near) + hop, mouth[2] - far]
    const f = turned(foot, 0.5, -(0.24 * Math.sin((far / apart) * Math.PI * 2) + 1.25 * near), 0), k = high / 9.5
    pole(s, { o: f.o, x: mul(f.x, k * 1.6), y: mul(f.y, k), z: mul(f.z, k * 1.6) }, 9.5)
    tops.push(atIn(f, [0, high * 0.98, 0]))
  }
  for (const [i, p] of tops.entries()) {
    const q = tops[i + 1]
    // It hangs through, and a wave runs along it to the mouth.
    if (q) wire(s, hang(p, q, 3.4, 14).map((v, j): V3 => [v[0], v[1] + Math.sin(j * 1.1 + t * 11) * 0.7 * Math.sin((j / 14) * Math.PI), v[2]]), 0.5 * u)
  }
  return tops[0]!
}

/** `x`: where the front of the wall stands. */
export function wall(s: Sink, r: Trip, x: number, me: V3, tick: number, ahead?: number, narrow = false) {
  // The bug stormAhead: it stands on the road before them and looks this way.
  if (ahead !== undefined) {
    const from = s.n
    stormWall(s, turned([ahead + 22, -2, me[2]], Math.PI), { target: [me[0], me[1] + 3, me[2]], chase: 0.5 + 0.5 * Math.sin(tick / 60), time: tick / 60 })
    return asCloud(s, from)
  }
  const from = s.n, z = faceAt(r, me, narrow) + awayOf(r, tick) * 74, t = tick / 60
  // It ducks to look under the canopy; at the canyon it stands up.
  const eats = sucks(r), chase = 0.5 + 0.5 * Math.sin(t * 0.9), lift = r.phase === 'wait' ? -7 * ease((tick - r.since) / 60 - 0.4) : r.jump ? 9 : eats * 10
  const line = eats > 0 ? spaghetti(s, [x - 6, 10.3 + chase * 2 + lift, z], eats, t) : undefined
  const pose: Pose = { ...mood(r, tick), time: t, chase, target: [me[0], me[1] + 5, me[2]], wire: line, suck: eats * (0.72 + 0.12 * Math.sin(t * 10)), flash: flash(tick) }
  stormWall(s, turned([x - 24, -2 + lift, z], 0), pose)
  // Beyond the last bank its two arms come round one.
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) {
    const w = Math.sin(t * 0.5 + i * 2 + k), a = i / 5
    const o: V3 = [x - 30 + a * a * 170, 24 - a * 6 + w * 2, z + k * (128 + a * 62)]
    tuft(s, turned(o, i), [30 - a * 6, 34 - a * 10, 27], i % 2 ? CLOUD.base : CLOUD.deep, i, 0.2)
    tuft(s, turned([o[0] - 14, 52 - a * 22, o[2] + k * 8], i), [27, 24, 25], CLOUD.deep, i + 6)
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
  const pushes = m === 'pushes', aside = -0.62 * hand
  // Its nose is at the bumper, and it heaves.
  const back = -7.4 - (1 - u) * 24 + (pushes ? 0.5 + 0.35 * Math.sin(tick * 0.16) : 0)
  const to: V3 = [0, 1, 2].map((i) => tail.o[i]! + tail.x[i]! * back + tail.y[i]! * -0.1 + tail.z[i]! * -1.5 * hand) as unknown as V3
  const n = 11
  for (let i = 0; i < n; i++) {
    const v = i / n, w = Math.sin(v * Math.PI)
    const p: V3 = [mix(wallAt[0], to[0] - 5, v), mix(9, to[1] + 3.2, v) + w * 3 + Math.sin(tick * 0.12 + i) * 0.5, mix(wallAt[2], to[2], v) + Math.sin(tick * 0.08 + i * 0.9) * w * 2]
    const q = mix(8, 3.7, v) * (1 + 0.08 * Math.sin(tick * 0.2 + i * 2))
    tuft(s, turned(p, i), [q, q * 0.92, q], i % 2 ? CLOUD.base : CLOUD.light, i, 0.3)
  }
  // It remembers the handbag, and the second time looks at it first.
  const wary = m === 'bites' && hits > 0 && t < 1
  const shut = m === 'hit' || (pushes && Math.sin(tick * 0.16) > 0.3) ? 1 : 0
  const f = turned(to, Math.atan2(-tail.x[2], tail.x[0]) + aside, 0, m === 'hit' ? 0.4 * Math.sin(Math.min(1, t * 3) * Math.PI) : 0)
  asCloud(s, from)
  return runt(s, f, 0.1, { shut, glare: wary ? -1 : 0, time: tick / 60 })
}
export const reaches = (r: Trip) => r.phase === 'drive' && r.storm.reach > 0.02
export { clamp }
