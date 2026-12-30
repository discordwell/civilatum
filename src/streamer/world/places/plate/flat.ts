import { add, mul, type Sink, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import type { Actor, Body, State, World } from '../../types'
import { say } from '../../ride/moments'
import { flatPart, THICK } from './card'

// A flat: an upright sheet of cardboard, hinged at its foot. It falls over, "fwap", lies there, and can be put up again. A house, a
// wall, a sign, the front of TALL HOUSE. Nobody ever bumps his nose on one: from a certain speed on it goes over before he is there,
// and while it falls one goes through it.

export interface FlatDef {
  id: string
  /** The middle of its foot, and which way its front looks. */
  at: V3
  yaw: number
  wide: number
  high: number
  /** Its foot at the origin, its front to +x: drawn once. */
  draw(s: Sink): void
  /** 1 it only falls on its face, -1 only on its back; 0 (left out) away from whoever comes. */
  falls?: 1 | -1 | 0
  /** Nobody can knock it over: only fell() can. */
  firm?: boolean
  /** How far it goes, in radians (default flat on the ground), and how much slower than a sheet of its size (default 1). */
  stop?: number
  slow?: number
  /** Seconds after which it gets up again by itself. Left out it lies until raise(). */
  back?: number
  /** An opening at its foot: how wide, how high, and how far across its middle is. Whoever stands in it when it falls is in the clear. */
  door?: { wide: number; high: number; across?: number }
  /** The leaf of that door, its hinge at the origin and across from there: open while the house stands, and shut with a clap once it lies, so that one can ride over it. */
  leaf?(s: Sink): void
  /** Another one that it takes with it. */
  next?: { id: string; far: number }
  wakes?: number
  seen?: number
  noise?: string
}
export interface Flat {
  /** How far it leans over its front, and how fast. */
  a: number
  v: number
  /** 0 it stands, 1 it falls, 2 it lies, 3 it gets up. */
  is: 0 | 1 | 2 | 3
  /** The tick since which that is so. */
  since: number
  way: 1 | -1
  /** It has taken the next one with it. */
  on?: boolean
}

const DOWN = Math.PI / 2
/** How wide a door stands open, and for how many ticks it falls shut. */
const OPEN = 1.95, SHUTS = 16
const flats = new WeakMap<object, FlatDef>()
const find = (w: World, id: string): Actor | undefined => w.actors.find((a) => a.id === id)

/** Over it goes, to its front (1) or its back (-1). */
export function fell(w: World, s: State, id: string, way: 1 | -1, push = 0.25): void {
  const a = find(w, id)
  const me = s.cast[id] as Flat | undefined
  if (!a || !me || me.is === 1 || me.is === 2) return
  const def = flats.get(a)!
  Object.assign(me, { is: 1, way: def.falls || way, since: s.tick, v: (def.falls || way) * push, on: false })
  say(s, 'creak', 1, def.at, 0.5, def.noise ?? 'card')
}
/** And up again. */
export function raise(s: State, id: string): void {
  const me = s.cast[id] as Flat | undefined
  if (me?.is === 2) Object.assign(me, { is: 3, since: s.tick })
}

/** Where the front of what he rides is, and how fast it comes. */
export function nose(s: State): { at: V3; v: V3; reach: number } {
  const r = s.ride
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  const v: V3 = [c * r.v + n * r.side, r.vy, -n * r.v + c * r.side]
  const reach = r.kind === 'car' ? 3 : 1
  return { at: r.at, v, reach }
}

export const frameOf = (d: FlatDef, a: number): Frame => {
  // Leaning over its front: up goes towards +x of its own.
  const f = turned(d.at, d.yaw)
  const [c, n] = [Math.cos(a), Math.sin(a)]
  return { o: d.at, x: add(mul(f.x, c), f.y, -n), y: add(mul(f.y, c), f.x, n), z: f.z }
}

export function flat(d: FlatDef): Actor<Flat> {
  let part: Sink | null = null, leaf: Sink | null = null
  const stop = d.stop ?? DOWN
  const base = turned(d.at, d.yaw)
  const actor: Actor<Flat> = {
    id: d.id, at: d.at, wakes: d.wakes ?? 90, seen: d.seen ?? 260,
    begin: () => ({ a: 0, v: 0, is: 0, since: 0, way: 1 }),
    step(me, s, w) {
      const t = (s.tick - me.since) / 60
      if (me.is === 0 && !d.firm) {
        const { at, v, reach } = nose(s)
        const [dx, dz] = [at[0] - d.at[0], at[2] - d.at[2]]
        const far = dx * base.x[0] + dz * base.x[2]
        const aside = dx * base.z[0] + dz * base.z[2]
        const come = v[0] * base.x[0] + v[2] * base.x[2]
        if (far * come < 0 && Math.abs(come) > 2.2 && Math.abs(far) < reach + 0.7 + Math.abs(come) * 0.05 && Math.abs(aside) < d.wide / 2 + 0.4
          && at[1] < d.at[1] + d.high) fell(w, s, d.id, come > 0 ? 1 : -1, 0.3 + Math.min(1.2, Math.abs(come) * 0.12))
      } else if (me.is === 1) {
        me.v += (Math.sin(Math.max(0.03, Math.abs(me.a))) * me.way * (15 / d.high) - me.v * 0.35) / (60 * (d.slow ?? 1))
        me.a += me.v / 60
        if (d.next && !me.on && Math.sin(Math.abs(me.a)) * d.high > d.next.far) {
          me.on = true
          fell(w, s, d.next.id, me.way, Math.abs(me.v) * 0.5)
        }
        if (Math.abs(me.a) >= stop) {
          me.a = stop * me.way
          // Once more up a little, and down.
          if (Math.abs(me.v) > 0.5) {
            say(s, 'knock', Math.abs(me.v) > 1.2 ? 2 : 1, d.at, Math.min(1, Math.abs(me.v) / 1.6), d.noise ?? 'card')
            me.v *= -0.16
          } else Object.assign(me, { is: 2, v: 0, since: s.tick })
        }
      } else if (me.is === 2) {
        if (d.leaf && s.tick - me.since === SHUTS) say(s, 'knock', 1, d.at, 0.8, 'plank')
        // Not from under his feet.
        if (d.back && t > d.back && Math.hypot(s.ride.at[0] - d.at[0], s.ride.at[2] - d.at[2]) > d.high + 4) raise(s, d.id)
      }
      else if (me.is === 3) {
        // Somebody pushes it up from below: slowly, then too hard, and it stands there swaying.
        const u = Math.min(1, t / 0.9)
        me.a = stop * me.way * (1 - u * u * (3 - 2 * u)) - (u > 0.8 ? Math.sin((t - 0.72) * 14) * Math.exp(-(t - 0.72) * 5) * 0.07 * me.way : 0)
        if (t > 1.7) Object.assign(me, { is: 0, a: 0, v: 0, since: s.tick })
      }
    },
    draw(me, sink, s) {
      if (!part) part = flatPart(d.draw)
      const f = frameOf(d, me.a)
      stamp(sink, part, f)
      if (!d.leaf || !d.door) return
      if (!leaf) leaf = flatPart(d.leaf)
      const u = Math.min(1, (s.tick - me.since) / SHUTS)
      const o = OPEN * (me.is === 2 ? 1 - u * u : me.is === 3 ? u : 1)
      const hinge = add(f.o, f.z, d.door.wide / 2 - (d.door.across ?? 0))
      stamp(sink, leaf, { o: hinge, x: add(mul(f.x, Math.cos(o)), f.z, -Math.sin(o)), y: f.y, z: add(mul(f.z, Math.cos(o)), f.x, Math.sin(o)) })
    },
    body(me): readonly Body[] {
      if (me.is === 1 || me.is === 3) return []
      const f = frameOf(d, me.a)
      const piece = (across: number, wide: number, low: number, high: number): Body =>
        ({ shape: 'box', floor: 'card', f: { ...f, o: add(add(f.o, f.y, (low + high) / 2), f.z, -across) }, half: [THICK / 2, (high - low) / 2, wide / 2] })
      if (!d.door || (d.leaf && me.is === 2)) return [piece(0, d.wide, 0, d.high)]
      const { wide, high, across = 0 } = d.door
      const [l, r] = [-d.wide / 2, d.wide / 2]
      const [a, b] = [across - wide / 2, across + wide / 2]
      return [piece((l + a) / 2, a - l, 0, d.high), piece((b + r) / 2, r - b, 0, d.high), piece(across, wide, high, d.high)]
    },
  }
  flats.set(actor, d)
  return actor
}
