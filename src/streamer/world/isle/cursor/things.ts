import { add, dice, FLOATS, mul, Sink, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { oldCar, ox } from '../../cast'
import { throwOff } from '../../ride/fling'
import { say } from '../../ride/moments'
import { piano } from '../../things/attic'
import { caravan } from '../../things/neighbours'
import type { Body, Floor, State, World } from '../../types'
import { boxOf, drop, erase, mark, putBack } from './boxes'
import { flat, grounded, secs, type Cursor, type Dropped } from './state'

// What it takes and lets go of in his way: a tree from beside the road, which then is missing there; and what else is about, a piano, a car, a caravan, an ox who did not expect it.

interface Kind {
  id: string
  draw(s: Sink, f: Frame, t: number, d: Dropped): void
  /** Half its sides, and how it feels. */
  half: V3
  post?: boolean
  floor: Floor
  /** What one hears when it comes down, and how heavy that is. */
  noise: string
  size: number
}
const parts = new Map<string, Sink>()
const once = (id: string, draw: (s: Sink) => void): Sink => {
  let p = parts.get(id)
  if (!p) {
    parts.set(id, (p = new Sink()))
    draw(p)
    p.data = p.data.slice(0, p.n)
  }
  return p
}
const still = (id: string, prop: { draw(s: Sink): void }, half: V3, floor: Floor, noise: string, size = 1): Kind =>
  ({ id, half, floor, noise, size, draw: (s, f) => stamp(s, once(id, (p) => prop.draw(p)), f) })
export const KINDS: readonly Kind[] = [
  // The first is whatever stands there: `copy` says which.
  { id: 'tree', half: [0.55, 3.4, 0.55], post: true, floor: 'wood', noise: 'felled', size: 1, draw: () => {} },
  still('piano', piano, [0.66, 1.1, 1.92], 'wood', 'grand', 1.7),
  { id: 'car', half: [2.9, 1.35, 1.45], floor: 'metal', noise: 'wreck', size: 1, draw: (s, f, t) => oldCar(s, f, { honk: Math.max(0, Math.sin(t * 9)) }) },
  still('caravan', caravan, [2.5, 1.5, 1.2], 'metal', 'wreck', 1.35),
  { id: 'ox', half: [1.7, 1.5, 0.95], floor: 'cloth', noise: 'moo', size: 1.15, draw: (s, f, t, d) => ox(s, f, d.is === 'lies' ? { sit: 0, look: Math.sin(t) * 0.5, daisy: 0 } : { leap: 1, ears: 1, daisy: 0, run: 1, step: t * 2.4 }) },
]
export const TREE = 0, PIANO = 1, CAR = 2, CARAVAN = 3, OX = 4

/** What stands about that it can take hold of. */
const TAKES = new Set(['things.oakTree', 'things.fir', 'things.poplar', 'cactus-0'])
export interface Stands { copy: number; i: number; at: V3; yaw: number; size: number }
const about = new WeakMap<World, Stands[]>()
export function standing(w: World): Stands[] {
  let all = about.get(w)
  if (!all) {
    all = w.copies.flatMap(({ prop, at, n }, copy) => (TAKES.has(prop.id) ? Array.from({ length: n }, (_, i): Stands => {
      const k = i * 15, size = Math.hypot(at[k + 6]!, at[k + 7]!, at[k + 8]!)
      return { copy, i, at: [at[k]!, at[k + 1]!, at[k + 2]!], yaw: Math.atan2(-at[k + 5]!, at[k + 3]!), size }
    }) : []))
    about.set(w, all)
  }
  return all
}
/** The nearest to `p` that is not in his way already, and at least `least` from him. */
export function nearest(w: World, s: State, p: V3, most = 45, least = 9): Stands | null {
  let [best, far]: [Stands | null, number] = [null, most]
  for (const t of standing(w)) {
    const d = flat(t.at, p)
    if (d < far && flat(t.at, s.ride.at) > least && !s.cuts?.some((c) => flat(c.at, t.at) < 5)) [best, far] = [t, d]
  }
  return best
}

/** It takes it by the middle, as one takes hold of a picture. */
export const gripOf = (d: Dropped): number => KINDS[d.kind]!.half[1] * (d.kind === TREE ? 1.3 : 1) * d.size
/** So far before it, for whoever looks, is its point. */
export const beforeIt = (d: Dropped): number => (d.kind === TREE ? 2.9 : Math.max(KINDS[d.kind]!.half[0], KINDS[d.kind]!.half[2]) + 0.3) * d.size
/** Its foot hangs so high: low enough to be in the picture with him. */
export const HANGS = 4
/** In its hand from here on. A tree is gone from where it stood; `id` is the box round that. */
export function take(me: Cursor, s: State, w: World, kind: number, from: Stands | null): Dropped | null {
  const box = `t${me.n++}`
  if (from && !mark(me, s, w, box, { at: from.at, yaw: from.yaw, half: [3.4 * from.size, 3.4 * from.size], high: 11 * from.size, thing: true })) return null
  if (from) erase(me, s, w, box, 40)
  const d: Dropped = { kind, copy: from?.copy ?? -1, at: from?.at ?? me.at, yaw: from?.yaw ?? 0, size: from?.size ?? KINDS[kind]!.size, tick: s.tick, is: 'held', v: 0, y: 0, box: from ? box : '' }
  me.things.push(d)
  return d
}
/** And lets go. */
export function letGo(s: State, w: World, d: Dropped): void {
  Object.assign(d, { is: 'falls', tick: s.tick, v: 0, y: grounded(w, d.at)[1] })
  say(s, 'letgo', 2, d.at)
}
const LIES = 11
export function stepThings(me: Cursor, s: State, w: World): void {
  for (const d of [...me.things]) {
    if (d.is === 'falls') {
      d.v += 34 / 60
      const y = d.at[1] - d.v / 60
      d.at = [d.at[0], Math.max(d.y, y), d.at[2]]
      if (y > d.y) continue
      Object.assign(d, { is: 'lies', tick: s.tick })
      say(s, KINDS[d.kind]!.noise, 4, d.at, 1)
      say(s, 'crump', 2, d.at, 1)
      under(s, w, d)
    } else if (d.is === 'lies' && secs(s, d.tick) > LIES && (flat(d.at, s.ride.at) > 9 || secs(s, d.tick) > LIES + 7)) {
      // It is where it was again.
      Object.assign(d, { is: 'home', tick: s.tick })
      if (d.box && boxOf(me, d.box)) putBack(me, s, d.box)
      say(s, 'plop', 1, d.at)
    } else if (d.is === 'home' && secs(s, d.tick) > 0.3) me.things = me.things.filter((x) => x !== d)
  }
}
/** Whoever stands right under it is thrown off; beside it he only starts. */
function under(s: State, w: World, d: Dropped): void {
  const far = flat(d.at, s.ride.at), r = s.ride
  const { half } = KINDS[d.kind]!
  if (r.kind !== 'wheel' || s.fall || s.held || Math.abs(r.at[1] - d.at[1]) > 5) return
  const [x, z] = [(r.at[0] - d.at[0]) / (far || 1), (r.at[2] - d.at[2]) / (far || 1)]
  if (far < Math.max(half[0], half[2]) * d.size + 0.7) throwOff(w, s, [x * 6, 7, z * 6])
  else if (far < 7) r.leanV += (x * Math.sin(r.yaw) + z * Math.cos(r.yaw)) * 1.5 * (1 - far / 7)
}
export function forget(me: Cursor, s: State, d: Dropped): void {
  me.things = me.things.filter((x) => x !== d)
  if (d.box) drop(me, s, d.box)
}

/** How it is squashed: when it lands, and when it goes. */
function shape(s: State, d: Dropped): V3 {
  const t = secs(s, d.tick)
  if (d.is === 'home') return [1 - t / 0.3, 1 - t / 0.3, 1 - t / 0.3]
  if (d.is !== 'lies') return [1, 1, 1]
  const k = Math.exp(-t * 7) * Math.cos(t * 22) * 0.4
  return [1 + k * 0.5, 1 - k, 1 + k * 0.5]
}
export const frameOf = (d: Dropped, t = 0): Frame => {
  // In its hand it swings a little, and lands crooked.
  const held = d.is === 'held' ? 1 : 0
  const roll = d.is === 'lies' || d.is === 'home' ? (dice(d.tick) - 0.5) * 0.14 : Math.sin(t * 3.1) * 0.13 * held
  return turned(d.at, d.yaw, Math.sin(t * 2.3) * 0.09 * held, roll)
}
export function drawThing(sink: Sink, s: State, w: World, d: Dropped): void {
  const f = frameOf(d, s.tick / 60), [a, b, c] = shape(s, d)
  const g: Frame = { o: f.o, x: mul(f.x, d.size * a), y: mul(f.y, d.size * b), z: mul(f.z, d.size * c) }
  const from = sink.n
  if (d.copy >= 0) stamp(sink, once(`copy ${d.copy}`, (p) => w.copies[d.copy]!.prop.draw(p)), g)
  else KINDS[d.kind]!.draw(sink, g, s.tick / 60, d)
  for (let i = from; i < sink.n; i += FLOATS) {
    const l = Math.hypot(sink.data[i + 3]!, sink.data[i + 4]!, sink.data[i + 5]!) || 1
    for (let k = 3; k < 6; k++) sink.data[i + k]! /= l
  }
}
export function thingBody(d: Dropped): Body | null {
  if (d.is !== 'lies' && !(d.is === 'falls' && d.at[1] - d.y < 3)) return null
  const { half, post, floor } = KINDS[d.kind]!, f = frameOf(d), k = d.size
  return { shape: post ? 'post' : 'box', f: { ...f, o: add(f.o, f.y, half[1] * k) }, half: mul(half, k), floor, bounce: 0.1 }
}
