import { add, atIn, cross, dot, mul, unit } from '../../deadwatch/ending/mesh'
import type { Frame, Profile, V3 } from '../types'

// What is round and carries somebody: the shell of his helmet, the crown of a hat, the back of whoever sits up there already (isle/lift.ts, alp/folk). Where it is under somebody, and how he lies who bends round it.

/** Its middle, at the height of its brim, and how far it reaches from there ahead, up and to the side: as three vectors, in the frame of whoever asks. */
export interface Dome { o: V3; x: V3; y: V3; z: V3 }
/** Half as long, high and wide, in the measure of `lid` (draw/portrait.ts, `helmet`). */
const SHELL = { long: 0.74, high: 0.598, wide: 0.723 } as const
/** `lid`: his helmet where it is drawn, its middle at the brim (HeroFrames.lid). */
export const domeOf = ({ o, x, y, z }: Frame): Dome => ({ o, x: mul(x, SHELL.long), y: mul(y, SHELL.high), z: mul(z, SHELL.wide) })

/** The top of a hat for whoever sits on it: an egg, half as wide and half as high as that, whose highest point is so far under that of the hat. All in metres. */
export interface Round { wide: number; high: number; low: number }
/** Nobody can sit on what is narrower than that: on a point he sits with the point in his belly, so far at the most. */
const LEAST = 0.27, POINT = 0.11
const rounds = new WeakMap<Profile, Round>()
/** The egg that lies closest to a crown, as far down as somebody up there reaches. */
export function roundOf(crown: Profile): Round {
  let it = rounds.get(crown)
  if (!it) rounds.set(crown, (it = closest(crown)))
  return it
}
const REACH = 0.26
function closest(crown: Profile): Round {
  const wide = (d: number): number => { const i = crown.findIndex(([far]) => far >= d); if (i < 1) return crown[i < 0 ? crown.length - 1 : 0]![1]; const [[a, r], [b, q]] = [crown[i - 1]!, crown[i]!]; return r + ((q - r) * (d - a)) / (b - a || 1) }
  let best: Round = { wide: LEAST, high: LEAST, low: 0 }, least = Infinity
  for (let low = 0; low <= POINT; low += 0.01) for (let high = 0.1; high <= 0.5; high += 0.02) for (let across = LEAST; across <= 0.56; across += 0.01) {
    let off = 0
    for (let d = low; d <= low + REACH; d += 0.02) off += (across * Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - (d - low) / high) ** 2)) - wide(d)) ** 2
    // The less of a point is in his belly the better.
    off += low * 0.05
    if (off < least) [least, best] = [off, { wide: across, high, low }]
  }
  return best
}
/** Somebody's seat on a hat that stands in `f`, as large as it is drawn: `tall` metres over its foot is its top, and `ahead` is the way he looks who wears it. */
export function domeOn(f: Frame, tall: number, { wide, high, low }: Round, ahead: V3): Dome {
  const k = Math.hypot(...f.x), y = unit(f.y), x = unit(add(ahead, y, -dot(ahead, y)))
  return { o: add(f.o, f.y, tall - low - high), x: mul(x, wide * k), y: mul(f.y, high), z: mul(cross(x, y), wide * k) }
}
/** And on somebody, round as his back is: an egg round `at`, so long, high and broad, in the frame `f` in which he is drawn. */
export interface Back { at: V3; r: V3 }
export const backIn = (f: Frame, { at, r }: Back): Dome => ({ o: atIn(f, at), x: mul(f.x, r[0]), y: mul(f.y, r[1]), z: mul(f.z, r[2]) })

/** Where something flat lies on it whose way up is `n`. */
export function touches(d: Dome, n: V3): V3 {
  const a = [d.x, d.y, d.z], by = a.map((v) => dot(v, n)), k = Math.hypot(...by)
  return a.reduce<V3>((p, v, i) => add(p, v, by[i]! / k), d.o)
}

/** Where one comes out of it from `from`, going along `way`, and which way it looks there; null: that line goes past it. */
export function onDome(d: Dome, from: V3, way: V3): { at: V3; up: V3 } | null {
  const axes = [d.x, d.y, d.z], rel = add(from, d.o, -1), q = axes.map((a) => dot(rel, a) / dot(a, a)), w = axes.map((a) => dot(way, a) / dot(a, a))
  const a = w.reduce((n, v) => n + v * v, 0), b = w.reduce((n, v, i) => n + v * q[i]!, 0), c = q.reduce((n, v) => n + v * v, -1), root = b * b - a * c
  if (root < 0) return null
  const t = (Math.sqrt(root) - b) / a, up = axes.reduce<V3>((n, v, i) => add(n, v, (q[i]! + w[i]! * t) / dot(v, v)), [0, 0, 0])
  return { at: add(from, way, t), up: unit(up) }
}

/** So fine are the steps in which one goes along it, in metres of whoever asks. */
const STEP = 0.08
/** How somebody lies on it who is as long as from `back` to `front` along his own x, all of that in his own frame, his middle over the origin: along him from there, the frame of his sole. It follows the shell between `hind` and `fore`; what
 * is beyond goes straight on, and a little up. `deep`: so far he has sunk into what he lies on, for he is soft. */
export function lying(d: Dome, { hind, fore, lifts = 0.12, deep = 0 }: { hind: number; fore: number; lifts?: number; deep?: number }): ((along: number) => Frame) | null {
  const middle = onDome(d, [0, 0, 0], [0, 1, 0])
  if (!middle) return null
  return (along) => {
    const way = Math.sign(along) || 1, holds = way > 0 ? fore : -hind
    let { at, up } = middle, x = unit(add([1, 0, 0], up, -up[0])), gone = 0
    for (let left = Math.abs(along); left > 1e-6; ) {
      const by = Math.min(STEP, left)
      left -= by
      gone += by
      at = add(at, x, by * way)
      const on = gone <= holds ? onDome(d, add(at, up, -0.5), up) : null
      if (on) [at, up] = [on.at, on.up]
      // Free of it he goes straight on, each step a little more upwards.
      else up = unit(add(up, x, -way * lifts * by))
      x = unit(add(x, up, -dot(x, up)))
    }
    return { o: add(at, up, -deep), x, y: up, z: cross(x, up) }
  }
}

/** Somebody's foot there stands on it, or his paw hangs down before it, so far off: where that is, and which way it is up there. Below its brim it is where it was. `much`: how far it goes there, 1 all the way; out of the shell it comes
 * in any case. */
export function against(d: Dome, p: V3, off: number, much = 1): { at: V3; up: V3 } {
  const axes = [d.x, d.y, d.z], rel = add(p, d.o, -1), q = axes.map((a) => dot(rel, a) / dot(a, a)), r = Math.hypot(...q), to = 1 + off / Math.hypot(...d.y)
  if (q[1]! < -0.1 || r < 1e-3) return { at: p, up: [0, 1, 0] }
  return { at: add(d.o, rel, r < to ? to / r : 1 + (to / r - 1) * much), up: unit(axes.reduce<V3>((n, v, i) => add(n, v, q[i]! / dot(v, v)), [0, 0, 0])) }
}
/** A foot that stands there, and points that way as far as what is under it lets it. */
export function standsOn(d: Dome | undefined, p: V3, way: V3, off: number, much = 1): Frame | null {
  if (!d || much <= 0) return null
  const { at, up } = against(d, p, off, much), x = unit(add(way, up, -dot(way, up) * much)), z = unit(cross(x, up))
  return { o: at, x, y: cross(z, x), z }
}
