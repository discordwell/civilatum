// What makes a thing look back: eyes that find him first and a head that comes after them, lids, a breath, rubber that is still shaking. Only for the picture: nothing of it is
// in `State`, and whoever has not been drawn for a while simply begins anew.
import { clamp, dice, dot, sub, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import type { State } from '../../types'

/** What a figure has to know to be alive: seconds, which one of many he is, where he is whom he looks at, and something of his own that stays the same from picture to picture. */
export interface Live { now: number; seed: number; him: V3 | null; me: object }

/** Where his head is, about. */
export function headAt(s: State): V3 {
  const o = s.fall?.him.at ?? s.foot?.o ?? s.ride.at
  return [o[0], o[1] + (s.fall ? 0.6 : 2.6), o[2]]
}
/** For whoever draws an actor: `me` is what `Actor.draw` gets, or a part of it. */
export const lives = (s: State, me: object, seed = 0): Live => ({ now: s.tick / 60, seed, him: headAt(s), me })

/** Lids that never close by the clock: once in every three seconds or so, sometimes twice running. */
export function blink(now: number, seed = 0): number {
  const t = now / 3.1 + dice(seed + 3) * 9, slot = Math.floor(t), own = slot * 7 + seed * 31
  const one = (at: number): number => clamp(1.25 - Math.abs((t - slot - at) * 3.1) / 0.075)
  const at = 0.12 + 0.6 * dice(own)
  return Math.max(one(at), dice(own + 1) > 0.72 ? one(at + 0.085) : 0)
}
/** In and out, -1 to 1, a little longer out than in. */
export const breath = (now: number, seed = 0): number => {
  const a = now * 1.75 + seed * 2.1
  return Math.sin(a + 0.35 * Math.sin(a))
}

/** To his left and up, in radians, from a head to a point. */
export function bearing(head: Frame, p: V3): [left: number, up: number] {
  const d = sub(p, head.o), x = dot(d, head.x), z = dot(d, head.z)
  return [Math.atan2(-z, x), Math.atan2(dot(d, head.y), Math.hypot(x, z))]
}

interface Seen { now: number; since: number; sees: boolean; turn: number; nod: number; eyes: [number, number] }
const seen = new WeakMap<object, Map<number, Seen>>()
export interface Glance { /** For the head: to its left, and up, in radians. */ turn: number; nod: number; /** For the eyes, as `Mien.gaze` wants it. */ gaze: readonly [number, number] }
/** Metres within which he is worth a look. */
const NEAR = 34
/** Seconds the eyes are there before the head; and how long that takes. */
const LATE = 0.22, SLOW = 0.28

/** He looks at him: the eyes jump there, the head follows, and when he is gone the eyes wander. `most`: how far the head turns by itself. */
export function regard({ now, seed, him, me }: Live, head: Frame, most = 0.9, near = NEAR): Glance {
  let all = seen.get(me)
  if (!all) seen.set(me, (all = new Map()))
  const was = all.get(seed), size = Math.hypot(...head.x) || 1
  const [left, up] = him ? bearing(head, him) : [0, 0]
  const far = him ? Math.hypot(...sub(him, head.o)) : Infinity
  const sees = far < near * Math.max(1, size) && Math.abs(left) < 2
  const it = was && now >= was.now && now - was.now < 0.6 ? was : { now, since: now - 9, sees, turn: sees ? clamp(left, -most, most) : 0, nod: sees ? clamp(up, -0.4, 0.5) : 0, eyes: [0, 0] as [number, number] }
  if (sees !== it.sees) [it.sees, it.since] = [sees, now]
  const dt = now - it.now
  it.now = now
  const late = clamp((now - it.since - LATE - 0.12 * dice(seed)) / 0.15), k = 1 - Math.exp(-dt / SLOW * late), quick = 1 - Math.exp(-dt / 0.045)
  it.turn += ((sees ? clamp(left, -most, most) : 0) - it.turn) * k
  it.nod += ((sees ? clamp(up, -0.4, 0.5) : 0) - it.nod) * k
  // Nobody there: a look here, a look there.
  const slot = Math.floor(now / 1.7 + seed * 0.37), idle = [(dice(slot + seed * 13) - 0.5) * 1.1, (dice(slot + seed * 17 + 5) - 0.6) * 0.5]
  const to = sees ? [clamp((left - it.turn) / 0.55, -1, 1), clamp((up - it.nod) / 0.45, -1, 1)] : idle
  it.eyes = [it.eyes[0] + (to[0]! - it.eyes[0]) * quick, it.eyes[1] + (to[1]! - it.eyes[1]) * quick]
  all.set(seed, it)
  return { turn: it.turn, nod: it.nod, gaze: it.eyes }
}

/** Rubber that has been hit `t` seconds ago: how much shorter it is now, less than nothing: longer. It is in shape again after a second. */
export const wobble = (t: number, hard = 1): number => (t < 0 || t > 1.2 ? 0 : hard * 0.46 * Math.exp(-t * 3.6) * Math.cos(t * 19))
/** Squashed by so much, and as much wider: a frame whose axes are longer and shorter, nothing lost. */
export function squashed(f: Frame, by: number): Frame {
  const y = 1 - by, w = 1 / Math.sqrt(Math.max(0.2, y)), k = (v: V3, n: number): V3 => [v[0] * n, v[1] * n, v[2] * n]
  return { o: f.o, x: k(f.x, w), y: k(f.y, y), z: k(f.z, w) }
}
