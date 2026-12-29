import { add, atIn, cross, dot, mul, turned, unit } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { cannon } from '../../places/flips/cannon'
import { inCanvas, TOP } from '../../places/flips/canvas'
import { edge } from '../../places/flips/plan'
import { CARS, frameOf, speedOf } from '../../ride/cars'
import { LATER } from '../../ride/fall'
import { quatOf } from '../../ride/loose'
import { say } from '../../ride/moments'
import { throwOut } from '../../ride/thrown'
import { normal, toFrame, toQuat } from '../../ride/turns'
import type { Car, Fall, Input, Quat, State, V3, World } from '../../types'

// Out of the car. He climbs out at the top because he thinks he can fly, or the car stops and he does not. The engine lets
// him fall, roll and lie there, and sends the car for him (ride/thrown.ts); what he does with his arms is here.

const DT = 1 / 60
export const OUT = {
  /** Up out of his seat, m/s, and what the car gets for it. */
  up: 7, kick: 2,
  /** Arms wide he falls at most so fast, and goes so much faster along. */
  sail: 6.5, glide: 3,
  /** A dive: m/s², and how fast it gets at most: faster than this one does not see it any more. */
  dive: 26, dives: 44,
  /** The most he goes to the side, m/s, and how soon. */
  side: 8, soon: 10,
  /** He sits there so long, in ticks, until the car comes by itself; a new key brings it at once, W held a little later. The first time it comes so long after the third has shown what he wants. */
  sits: 100, soonest: 20, held: 48, first: 74,
}

export const flying = (s: State): Fall | null => (s.fall && s.tick < s.fall.still ? s.fall : null)

/** Space, anew, in the air. */
export function getOut(s: State, c: Car): void {
  const v = speedOf(c), up = frameOf(c).y
  throwOut(s, c, v, { at: c.at, n: [0, 1, 0], hard: 0, floor: c.floor })
  s.moments.pop()
  const { him } = s.fall!
  him.v = [v[0] + up[0] * 1.5, v[1] + OUT.up, v[2] + up[2] * 1.5]
  him.w = [0, 0, 0]
  c.vy -= OUT.kick
  say(s, 'gotOut', 3, him.at)
}

/** Which way he flies, flat; hanging in the air, the way he looked when he left. */
export function heading(f: Fall): V3 {
  const { v } = f.him
  const fast = Math.hypot(v[0], v[2])
  if (fast > 2.5) return [v[0] / fast, 0, v[2] / fast]
  return [Math.cos(f.from.yaw), 0, -Math.sin(f.from.yaw)]
}

/** After the engine's tick, while he flies: his arms, and how he lies in the air. */
export function arms(w: World, s: State, f: Fall, key: Input): void {
  const { him } = f
  const low = w.solid.under(him.at[0], him.at[1], him.at[2])
  const high = him.at[1] - (low?.y ?? 0)
  if (high < 1.2 && him.v[1] < 2) return belly(s, f)
  const drive = key.drive ?? 0, lean = key.lean ?? 0
  const way = heading(f), right: V3 = [-way[2], 0, way[0]]
  // The engine steers a fast one. Whoever hangs in the air can go where he likes as well.
  const aside = dot(him.v, right)
  const fast = Math.hypot(him.v[0], him.v[2])
  if (lean && Math.abs(aside + lean) < OUT.side) him.v = add(him.v, right, lean * OUT.soon * DT * (1 - clamp(fast / 6)))
  if (drive < 0 && him.v[1] < -OUT.sail) him.v = add([him.v[0], him.v[1] + (-OUT.sail - him.v[1]) * 0.16, him.v[2]], way, fast < 15 ? OUT.glide * DT : 0)
  if (drive > 0 && him.v[1] > -OUT.dives) him.v = add(him.v, [0, -OUT.dive * DT, 0])
  const act = drive < 0 ? 'sail' : drive > 0 ? 'dive' : 'fly'
  if (s.act?.kind !== act) s.act = { kind: act, tick: s.tick }
  // On his belly, his nose where he flies: arms wide he lies flat, in a dive he points down.
  const tilt = act === 'sail' ? 0.12 : clamp(Math.atan2(him.v[1], Math.max(5, fast)), -1.35, 0.9)
  const nose = unit(add(mul(way, Math.cos(tilt)), [0, 1, 0], Math.sin(tilt)))
  const bank = dot(him.v, right) * 0.03 + lean * 0.35
  const over = unit(add(add([0, 1, 0], nose, -nose[1]), right, bank))
  // His feet are behind him, his head in front.
  const want = { x: mul(over, -1), y: nose, z: cross(mul(over, -1), nose) }
  const now = toFrame(him.q, him.at)
  const k = s.tick - f.tick < 40 ? 0.08 : 0.2
  const y = unit(add(now.y, add(want.y, now.y, -1), k)), x0 = add(now.x, add(want.x, now.x, -1), k)
  const x = unit(add(x0, y, -dot(x0, y)))
  him.q = quatOf({ o: him.at, x, y, z: cross(x, y) })
  him.w = [0, 0, 0]
}

/** A little more upright, as he sits. */
export function sitsUp(f: Fall, yaw: number): void {
  const up = upright(f, yaw)
  f.him.q = normal(f.him.q.map((v, i) => v + (up[i]! - v) * 0.22) as unknown as Quat)
}
/** Sitting, and which of the two ways to say it is nearer to how he lies. */
function upright(f: Fall, yaw: number): Quat {
  const q = toQuat(turned([0, 0, 0], yaw)), sum = q.reduce((n, v, i) => n + v * f.him.q[i]!, 0)
  return sum < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q
}
export const pushes = (key: Input): boolean => !!(key.drive || key.lean || key.jump)
/** On the floor he goes on, on his stomach, as long as it goes fast enough. */
function belly(s: State, f: Fall): void {
  const { him } = f, slides = Math.hypot(him.v[0], him.v[2]) > 2.6 && Math.abs(him.v[1]) < 3
  if (!slides) return void (s.act = null)
  if (s.act?.kind !== 'belly') s.act = { kind: 'belly', tick: s.tick }
  const to = upright(f, Math.atan2(-him.v[2], him.v[0]))
  him.q = normal(him.q.map((v, i) => v + (to[i]! - v) * 0.3) as unknown as Quat)
  him.w = [0, 0, 0]
}

/** Where he comes down if he goes on like this, and how soon in seconds. */
export function lands(w: World, f: Fall, key: Input): { at: V3; in: number } | null {
  let [x, y, z] = f.him.at, [vx, vy, vz] = f.him.v
  const step = 1 / 20, sails = (key.drive ?? 0) < 0, dives = (key.drive ?? 0) > 0
  for (let t = 0; t < 5; t += step) {
    vy -= (17 + (dives && vy > -OUT.dives ? OUT.dive : 0)) * step
    if (sails && vy < -OUT.sail) vy = -OUT.sail
    const next: V3 = [x + vx * step, y + vy * step, z + vz * step]
    if (vy < 0) {
      const g = w.solid.under(next[0], y, next[2])
      const floor = inCanvas(next[0], next[2]) && y > TOP ? TOP : g?.y ?? -99
      if (next[1] < floor + 0.5) return floor < -50 ? null : { at: [next[0], floor, next[2]], in: t }
    }
    ;[x, y, z] = next
  }
  return null
}

/** He lies still: until the car comes, he sits there. Whoever wants to go on presses something; W held on for a while will do. But no key brings the car before the
 * tick `soonest`: they are telling him what they want. */
export function waits(w: World, s: State, f: Fall, key: Input, before: boolean, soonest: number): void {
  const t = s.tick - f.still
  // He ends up on his behind, however he came.
  if (t < 24) sitsUp(f, s.ride.yaw)
  // Up on the rim he slides back down, sitting, as far as nothing stands there.
  const [x, y, z] = f.him.at, e = edge(x, z)
  if (e > -2.5 && t < 80 && f.on === LATER) {
    const [ox, oz] = outward(x, z), k = 0.11 * Math.min(1, t / 14, (e + 2.6) * 0.8)
    const g = w.solid.under(x - ox * k, y + 0.6, z - oz * k)
    if (g && Math.abs(g.y + 0.6 - y) < 0.7 && !w.solid.ray([x, y + 0.2, z], [x - ox * 0.8, y + 0.2, z - oz * 0.8])) f.him.at = [x - ox * k, g.y + 0.6, z - oz * k]
  }
  if (t === 0) f.up = s.tick + OUT.sits
  else if (soonest > s.tick) f.up = f.on === LATER ? Math.max(f.up, soonest) : f.up
  else if (f.on === LATER && s.tick < f.up && ((t > OUT.soonest && pushes(key) && !before) || (t > OUT.held && (key.drive ?? 0) > 0))) f.up = s.tick
}

/** The way out of the lot from a point. */
export function outward(x: number, z: number): readonly [number, number] {
  const e = 0.5, [a, b] = [edge(x + e, z) - edge(x - e, z), edge(x, z + e) - edge(x, z - e)], l = Math.hypot(a, b) || 1
  return [a / l, b / l]
}

/** Back into his own car, while it is still going: true when he sits in it. */
export function backIn(s: State, f: Fall, c: Car): boolean {
  if (s.tick - f.tick < 45 || s.held === cannon.id) return false
  const seat = atIn(frameOf(c), CARS.stunt.seat)
  const d = add(seat, f.him.at, -1)
  // From above, as one gets into a car.
  if (Math.hypot(...d) > 2.3 || d[1] > 0.2 || f.him.v[1] > c.vy - 1.5 || (c.at[1] < TOP + 2 && Math.hypot(c.v, c.side) < 6)) return false
  s.fall = null
  s.act = null
  say(s, 'backIn', 5, seat)
  return true
}
