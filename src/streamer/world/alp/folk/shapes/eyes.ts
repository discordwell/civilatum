import { add, cross, dirIn, dot, mul, sub, unit, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Skin, Stuff } from '../../../cast/craft/figure'

// An eye with real lids. A lid is a piece of a ball round it that turns about the line from one corner of the eye to the other, and has a wet edge; so an eye can be half shut, blink and sleep.

export interface Eye {
  at: V3
  r: number
  /** Which way it looks as it was made, and from its corner behind to the one before (roughly). */
  out: V3
  corner: V3
  /** So far above and below its middle the lids end as they were made, in radians. */
  high: number
  low: number
}
export interface Lids<B extends string, P extends string> {
  /** What the ball sits on, and the bones of its lids: only the upper one moves, or both. */
  head: B; lid: B; under?: B
  iris: P; white: P; skin: P; edge: P
  stuff: Stuff
  /** 0 a round pupil, 1 a level one, 2 an upright one. */
  pupil: 0 | 1 | 2
  /** How long its lashes are, in parts of its radius. */
  lashes?: number
  /** The same close coat as on its cheeks, right up to the wet rim. */
  nap?: Pick<Skin<B, P>, 'hair' | 'lies' | 'table' | 'worn'>
  /** The hair on its lids: which way it lies, how long, half as wide, and how many tufts to a lid. */
  hair?: { way(p: V3): V3; long: number; wide: number; many: number }
}
/** The line its lids turn about. */
export const hinge = ({ out, corner }: Eye): V3 => { const o = unit(out); return unit(add(corner, o, -dot(corner, o))) }
/** Which way round they go to open. */
export const opens = (e: Eye, up: V3): number => Math.sign(dot(cross(hinge(e), unit(e.out)), up)) || 1

export function eyeOf<B extends string, P extends string>(e: Eye, up: V3, l: Lids<B, P>): Skin<B, P>[] {
  const axis = hinge(e), out = unit(e.out), x = unit(cross(Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], axis)), z = cross(x, axis)
  const angle = (v: V3): number => Math.atan2(dot(v, z), dot(v, x)), ahead = angle(out), way = Math.sign(Math.sin(angle(add(out, up, 0.5)) - ahead)) || 1
  const ball = (r: number): readonly (readonly [number, number])[] => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [-Math.cos(a) * r, Math.sin(a) * r] as const })
  const arc = (from: number, to: number): readonly [number, number] => (way > 0 ? [ahead + from, ahead + to] : [ahead - to, ahead - from])
  const rim = (a: number, r: number) => (t: number): V3 => {
    const w = (0.05 + 0.9 * t) * Math.PI, s = Math.sin(w) * r, b = ahead + way * a
    return add(add(e.at, axis, -Math.cos(w) * r), add(mul(x, Math.cos(b)), z, Math.sin(b)), s)
  }
  const { r, high, low } = e, under = l.under ?? l.head
  const lashes = l.lashes ? [{
    stuff: 'coat' as const, paint: l.edge, bone: l.lid, near: 1 as const, worn: -4,
    leaves: Array.from({ length: 22 }, (_, i) => {
      const jitter = Math.sin(i * 6.9) * 0.009 + Math.sin(i * 1.87) * 0.006
      const t = 0.1 + 0.8 * (i / 21) + jitter, p = rim(high, r * 1.09)(t), n = unit(sub(p, e.at))
      const fan = (t - 0.5) * 0.91 + 0.11 * Math.sin(i * 4.2)
      const long = r * l.lashes! * (0.86 + 0.14 * Math.cos(i * 2.1)) * (0.52 + 0.48 * Math.sin(t * Math.PI))
      // Seen from the side, a curl straight up is hidden in the lid. Sweep the ends towards the ear too.
      const bend = 0.55 + 0.16 * Math.cos(i * 2.31)
      return {
        path: (u: number) => {
          const q = add(p, n, long * u * (1 - 0.37 * u))
          return add(add(q, up, long * u * (bend * u - 0.24)), axis, long * u * (fan - 0.24 * u))
        },
        out: up, wide: r * 0.027, leaf: [1, 0.86, 0.62, 0.34, 0], round: 0.48,
      }
    }),
  }] : []
  // Its lids are of the same hair as the rest of its face, or there are two smooth balls in it as soon as they are shut.
  const { hair } = l, tufts = (bone: B, from: number, to: number, out_: number, side: number): Skin<B, P>[] => (!hair ? [] : [{
    stuff: l.stuff, paint: l.skin, bone, near: 1 as const,
    leaves: Array.from({ length: hair.many }, (_, i) => {
      const u = (i * 0.618034) % 1, v = (i + 0.5) / hair.many, w = (0.1 + 0.8 * u) * Math.PI, b = ahead + way * side * (from + (to - from) * v), d = add(add([0, 0, 0], axis, -Math.cos(w)), add(mul(x, Math.cos(b)), z, Math.sin(b)), Math.sin(w)), lies = hair.way(add(e.at, d, r)), flat = unit(add(lies, d, -dot(lies, d)))
      return { path: (t: number) => add(e.at, unit(add(d, flat, (t * hair.long) / r)), r * (out_ + 0.02 + 0.07 * Math.sin(t * 2.2))), out: d, wide: hair.wide * (0.8 + 0.4 * u), leaf: [0.7, 1, 0.8, 0], round: 0.4, root: 0.9 }
    }),
  }])
  return [
    ...tufts(l.lid, high + 0.14, 1.9, 1.08, 1), ...tufts(under, low + 0.12, 1.5, 1.03, -1),
    { stuff: 'eyeball', paint: [l.iris, l.white], bone: l.head, worn: l.pupil, bead: { at: e.at, r, out } },
    {
      stuff: l.stuff, paint: l.skin, bone: l.lid, up: axis, lies: hair?.way, ...l.nap,
      lathe: { at: e.at, axis, rows: ball(r * 1.08), sides: 20, arc: arc(high, 2.9) },
    },
    {
      stuff: l.stuff, paint: l.skin, bone: under, up: axis, lies: hair?.way, ...l.nap,
      lathe: { at: e.at, axis, rows: ball(r * 1.03), sides: 16, arc: arc(-2.8, -low) },
    },
    { stuff: 'flesh', paint: l.edge, bone: l.lid, worn: 0.6, band: () => 7, line: { path: rim(high, r * 1.055), r: r * 0.036, steps: 24, sides: 6 } },
    { stuff: 'flesh', paint: l.edge, bone: under, worn: 1, band: () => 7, line: { path: rim(-low, r * 1.02), r: r * 0.034, steps: 24, sides: 6 } },
    ...lashes,
  ] as Skin<B, P>[]
}
/** A frame turned about an axis of its own. */
export function spun(f: Frame, axis: V3, a: number): Frame {
  const c = Math.cos(a), s = Math.sin(a), r = (v: V3): V3 => add(add(mul(v, c), cross(axis, v), s), axis, dot(axis, v) * (1 - c))
  return { o: f.o, x: dirIn(f, r([1, 0, 0])), y: dirIn(f, r([0, 1, 0])), z: dirIn(f, r([0, 0, 1])) }
}
/** A frame turned by the shortest way so that what looked along `was` looks along `now` (both in its own axes), and drawn out that way `long` times. */
export function aimed(f: Frame, was: V3, now: V3, long = 1): Frame {
  const a = unit(was), b = unit(now), n = cross(a, b), l = Math.hypot(...n), t = l < 1e-6 ? f : spun(f, mul(n, 1 / l), Math.atan2(l, dot(a, b))), w = dirIn(f, b)
  const out = (v: V3): V3 => add(v, w, (dot(v, w) / dot(w, w)) * (long - 1))
  return long === 1 ? t : { o: t.o, x: out(t.x), y: out(t.y), z: out(t.z) }
}
