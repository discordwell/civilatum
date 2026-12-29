import { add, hex, mul, stamp, sub, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { ease, mix } from '../../../roll/math'
import { again, sorry } from '../../../roll/glitches'
import { at, puff } from '../../../roll/props/kit'
import { cardCar, flamingo } from '../../cast'
import { himself } from '../../land/stage'
import { topOf } from '../../isle/tower'
import { STUFF, type Eye, type Look, type Shot, type State, type V3, type World } from '../../types'
import { comes, T, type Odd } from './odd'

// How the bugs look that are not on him: birds, a moon, an old game; and what they do to the eye.

export function draw(o: Odd, sink: Sink, s: State, shot: Shot): void {
  const him = s.fall?.him.at ?? s.ride.at
  for (const { at: p, seed, since } of o.birds) {
    const far = Math.hypot(p[0] - shot.at[0], p[2] - shot.at[2])
    if (far > 120) continue
    // All heads turn after him, at once.
    const to = Math.atan2(p[2] - him[2], him[0] - p[0])
    const own = (seed % 628) / 100
    const off = Math.atan2(Math.sin(to - own), Math.cos(to - own))
    // It comes up out of the ground, a little too far, and stands.
    const u = Math.min(1, (s.tick - since) / T.pops)
    const f = turned(p, own)
    const k = 0.05 + 0.95 * u + 0.35 * Math.sin(u * Math.PI)
    flamingo(sink, u < 1 ? { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) } : f, { turn: Math.max(-2.4, Math.min(2.4, off)), nod: 0.05 * Math.sin(s.tick * 0.05 + seed), far: Number(far > 30) })
  }
  if (o.moon) moon(sink, s, o)
  const held = Math.min(1, (s.tick - o.sign) / 8, (T.sign - s.tick + o.sign) / 8)
  if (held > 0 && s.bugs.includes('jumpGone')) {
    // There is no jump. He holds up a sign and looks at you.
    const up = topOf(s)
    const to = Math.atan2(shot.at[0] - up.o[0], shot.at[2] - up.o[2])
    stamp(sink, o.told > 1 ? again : sorry, turned(add(up.o, [Math.cos(to) * -0.9, -1.25, Math.sin(to) * 0.9]), to, 0, 0.05 * Math.sin(s.tick * 0.21)), held * 0.8)
  }
  if (s.tick - o.old < T.old) cardCar(sink, turned([s.ride.at[0], s.ride.at[1] + 0.5, s.ride.at[2]], s.ride.yaw), { far: 0 })
}

/** A cheese too, by the look of it: pale, round, with craters, and just big enough to sit on. */
function moon(s: Sink, st: State, o: Odd): void {
  const from = o.moon!.from
  const f = turned([from[0], from[1] + T.high - 5.05, from[2]], st.ride.yaw)
  puff(s, f, [5, 5, 5], hex(0xfff3c4), 22, STUFF.flat)
  for (const [a, b, r] of [[0.7, 0.9, 0.9], [2.1, 0.7, 0.6], [3.6, 1.1, 1.1], [5.1, 0.8, 0.7], [1.4, 1.6, 0.8], [4.4, 1.7, 0.9], [2.9, 1.9, 0.7]]) {
    const n: V3 = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]
    puff(s, at(f, [n[0] * 4.72, n[1] * 4.72, n[2] * 4.72]), [r * 0.62, r * 0.62, r * 0.62], hex(0xf0d88c), 10, STUFF.flat)
  }
}

/** He and his cheese, where a bug lays them on their side: asleep, and still under way. */
export function him(o: Odd, sink: Sink, s: State, w: World, shot: Shot): void {
  const r = s.ride
  if (!o.flat || r.kind !== 'wheel' || s.fall) return himself(sink, w, s, shot)
  const t = s.tick - o.flat
  const u = Math.min(1, t / 14, (T.flat - t) / 14)
  const lies = { ...s, ride: { ...r, lean: 1.32 * u, danger: 0, v: 0 }, act: u > 0.7 ? { kind: 'sit', tick: o.flat } : s.act }
  himself(sink, w, lies, shot)
}

/** What they do to the eye. */
export function eye(o: Odd, s: State, own: Eye): Eye | null {
  if (o.moon) {
    const a = s.ride.yaw
    const { at: p } = s.ride
    return { at: add(p, [-Math.cos(a) * 9 + Math.sin(a) * 4, 4.5, Math.sin(a) * 9 + Math.cos(a) * 4]), aim: add(p, [Math.cos(a) * 3, -1.5, -Math.sin(a) * 3]), up: [0, 1, 0], wide: 0.95 }
  }
  const [turns, inside] = [comes(s, 'controlsFlip'), comes(s, 'cameraInside')]
  if (s.fall || s.held) return turns ? flipped(own, turns) : null
  if (inside) {
    const r = s.ride
    const go: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)]
    const hub = add([r.at[0], r.at[1] + 1.1, r.at[2]], go, 1.25)
    // It slips into the cheese before one's eyes.
    const k = ease(inside), to = (a: V3, b: V3): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
    return { at: to(own.at, hub), aim: to(own.aim, add(hub, go, 10)), up: [0, 1, 0], wide: mix(own.wide, 1.05, k) }
  }
  return turns ? flipped(own, turns) : null
}
/** The whole picture turns over, `u` of the way. */
function flipped(e: Eye, u: number): Eye {
  const [x, y, z] = unit(sub(e.aim, e.at)), a = Math.PI * ease(u), [c, n] = [Math.cos(a), Math.sin(a)]
  const side: V3 = [y * e.up[2] - z * e.up[1], z * e.up[0] - x * e.up[2], x * e.up[1] - y * e.up[0]]
  return { ...e, up: [e.up[0] * c + side[0] * n, e.up[1] * c + side[1] * n, e.up[2] * c + side[2] * n] }
}

export const look = (o: Odd, s: State): Look | null => (s.tick - o.old < T.old ? { style: 'card' } : null)
