import { add, dot } from '../../deadwatch/ending/mesh'
import { heightAt } from '../solid'
import type { Frame, State, V3, World } from '../types'
import { bodiesNear } from './bodies'
import { throughSofts } from './softs'
import { toFrame } from './turns'

// What the eye cannot look through: the still world, and whatever stands about and is as big as he is: a letter of a title, an ox,
// a house of cardboard. Not what is airy (Still): the painter makes that thin before him. What flies or drives past does not count: it is gone again before the eye could make room for it. But where
// somebody drives who is as large as a house and says so (Actor.hides), it makes way before he is there.

interface Box { f: Frame; half: V3 }
/** Smaller than this, half of its second longest side, nothing hides him. */
const BIG = 1
/** Farther from him than this it cannot be in between. */
const NEAR = 26
/** Metres a second: whoever is faster is gone again. */
const WALKS = 3.5
/** Ticks for which a loose thing has lain still. */
const RESTS = 12
/** Where something large will be in so many seconds the eye does not stay. */
const COMES = 1

/** From one point to another: how much of the way is free, 0 to 1. */
export type Sight = (a: V3, b: V3) => number

const big = ([a, b, c]: V3): boolean => a + b + c - Math.max(a, b, c) - Math.min(a, b, c) >= BIG
const bigLoose = new WeakMap<World, readonly number[]>()

/** A look asks for that five times over (his own lens, whoever lends one, what is shown): on the alp it is found once for each tick in which he is where he is. */
const found = new WeakMap<State, { tick: number; at: V3; fall: State['fall']; lists: Map<number, Box[]> }>()
function standing(w: World, s: State, loose: boolean, firm = false): Box[] {
  if (!w.map.level) return stands(w, s, loose, firm)
  let all = found.get(s)
  if (!all || all.tick !== s.tick || all.at !== s.ride.at || all.fall !== s.fall) found.set(s, (all = { tick: s.tick, at: s.ride.at, fall: s.fall, lists: new Map() }))
  const key = +loose * 2 + +firm, had = all.lists.get(key)
  if (had) return had
  const list = stands(w, s, loose, firm)
  all.lists.set(key, list)
  return list
}
function stands(w: World, s: State, loose: boolean, firm: boolean): Box[] {
  const [x, , z] = s.ride.at
  const near = (o: V3): boolean => Math.hypot(o[0] - x, o[2] - z) < NEAR
  const out: Box[] = []
  for (const { actor, body: { f, half, shape, v } } of bodiesNear(w, s)) {
    if (firm && actor.roams) continue
    const h: V3 = shape === 'box' ? half : shape === 'post' ? [half[0], half[1], half[0]] : [half[0] * 0.8, half[0] * 0.8, half[0] * 0.8]
    // (Where nothing makes way for him a hen that walks is between them as well.)
    if (big(h) && near(f.o) && !(v && Math.hypot(...v) > (w.map.level ? WALKS : 0.5))) out.push({ f, half: h })
  }
  const him = s.fall ? s.fall.him.at : add(s.ride.at, [0, 1.9, 0])
  for (const a of w.actors) {
    const me = s.cast[a.id]
    if (me === undefined || !a.hides || (firm && a.roams)) continue
    for (const { f, half, v } of a.hides(me)) {
      if (!near(f.o)) continue
      out.push({ f, half })
      // And all it will drive through, but not when he himself is right before it: from inside one sees out.
      const goes: Box | null = v && Math.hypot(...v) > (w.map.level ? WALKS : 0.5) ? { f: { ...f, o: add(f.o, v, COMES / 2) }, half: half.map((h, k) => h + Math.abs(dot(v, [f.x, f.y, f.z][k]!)) * COMES / 2) as unknown as V3 } : null
      if (goes && !within(goes, him)) out.push(goes)
    }
  }
  if (!loose) return out
  let list = bigLoose.get(w)
  if (!list) bigLoose.set(w, (list = w.loose.flatMap(({ kind }, i) => (big(kind.half) ? [i] : []))))
  for (const i of list) {
    const l = s.loose.find((k) => k.i === i)
    if (l && l.quiet < RESTS) continue
    const { kind, at, q } = w.loose[i]!
    const o = l?.at ?? at
    if (near(o)) out.push({ f: toFrame(l?.q ?? q, o), half: kind.half })
  }
  return out
}

const within = ({ f, half }: Box, p: V3): boolean => {
  const d: V3 = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  return Math.abs(dot(d, f.x)) < half[0] && Math.abs(dot(d, f.y)) < half[1] && Math.abs(dot(d, f.z)) < half[2]
}

/** For one tick: whether a point is in something large that stands or lies about, or so near it. For whoever looks for a way (isle/around.ts). */
export function filled(w: World, s: State): (p: V3, by: number) => boolean {
  const boxes = standing(w, s, true)
  return (p, by) => boxes.some(({ f, half }) => within({ f, half: [half[0] + by, half[1] + by, half[2] + by] }, p))
}

/** And how near it is to the nearest of them, in metres: nought inside of one, and never more than `most`. */
export function gapOf(w: World, s: State): (p: V3, most: number) => number {
  const boxes = standing(w, s, true)
  return (p, most) => {
    let least = most
    for (const { f, half } of boxes) {
      const d: V3 = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
      least = Math.min(least, Math.hypot(Math.max(0, Math.abs(dot(d, f.x)) - half[0]), Math.max(0, Math.abs(dot(d, f.y)) - half[1]), Math.max(0, Math.abs(dot(d, f.z)) - half[2])))
    }
    return least
  }
}

/** Where a line goes into a box, 0 to 1; 1 if it does not, or begins inside. */
function into({ f, half }: Box, a: V3, d: V3): number {
  let [from, to] = [0, 1]
  const o: V3 = [a[0] - f.o[0], a[1] - f.o[1], a[2] - f.o[2]]
  for (const [k, n] of [f.x, f.y, f.z].entries()) {
    const p = o[0] * n[0] + o[1] * n[1] + o[2] * n[2]
    const v = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
    const h = half[k]!
    if (Math.abs(v) < 1e-9) {
      if (Math.abs(p) > h) return 1
      continue
    }
    const [u0, u1] = [(-h - p) / v, (h - p) / v]
    from = Math.max(from, Math.min(u0, u1))
    to = Math.min(to, Math.max(u0, u1))
    if (from >= to) return 1
  }
  return from > 0 ? from : 1
}

/** For one picture: it looks once at what stands about, and answers as often as one asks. `loose`: things that lie about count as well. Through what is airy it looks, but not at somebody who has fallen: under the
 * planks of a footbridge he had been a ghost for as long as he had something to say. `firm`: only what stays where it is; whoever goes about, a bird, a hen, the painter leaves out by himself when he stands before him. */
export function sightOf(w: World, s: State, loose = true, firm = false): Sight {
  const boxes = standing(w, s, loose, firm)
  return (a, b) => {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const hit = w.solid.ray(a, b, false, !s.fall)
    let u = hit ? Math.hypot(hit.at[0] - a[0], hit.at[1] - a[1], hit.at[2] - a[2]) / (Math.hypot(d[0], d[1], d[2]) || 1) : 1
    for (const box of boxes) u = Math.min(u, into(box, a, d))
    // Where nothing makes way for him what one rolls through hides him too.
    return w.map.level && u > 0.1 ? Math.min(u, throughSofts(w, a, b)) : u
  }
}

/** Metres before the eye in which even something thin fills the picture. */
const CLOSE = 3

/** The same, but a post or a wire between him and the eye is no wall: one sees past it on both sides, if it is not right before the eye. */
export function past(see: Sight, a: V3, b: V3): number {
  const u = see(a, b)
  if (u >= 1) return 1
  if ((1 - u) * Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) < CLOSE) return u
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1
  const [x, z] = [((a[2] - b[2]) / l) * 1.2, ((b[0] - a[0]) / l) * 1.2]
  let hid = 0
  for (const [k, h] of [[-1, 0.9], [1, 0.9], [-1, -0.9], [1, -0.9]] as const) if (see(a, [b[0] + x * k, b[1] + h, b[2] + z * k]) < 1) hid++
  return hid < 2 ? 1 : u
}

/** Is something before him who lies there? Past a post one sees him; but a wall seen from its end is as thin, and hides all of him (2026-12-31). */
export function covered(see: Sight, him: V3, eye: V3): boolean {
  const l = Math.hypot(eye[0] - him[0], eye[2] - him[2]) || 1, [x, z] = [(him[2] - eye[2]) / l, (eye[0] - him[0]) / l]
  return past(see, him, eye) < 1 || [-0.6, 0, 0.6].every((k) => see([him[0] + x * k, him[1] + 0.3, him[2] + z * k], eye) < 1)
}

/** How far it is to what stands behind him there, and no ground or floor is that (level.ts, `lined`). `all`: what is airy too, for behind his head a brace is a brace. */
export const meetsFor = (w: World, s: State, all = false): ((a: V3, b: V3) => number) => (a, b) => {
  const hit = w.solid.ray(a, b, false, !all), far = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  return !hit || hit.at[1] < heightAt(w.land, hit.at[0], hit.at[2]) + 0.4 || (hit.n[1] > 0.6 && hit.at[1] < s.ride.at[1] + 0.5) ? far : Math.hypot(hit.at[0] - a[0], hit.at[1] - a[1], hit.at[2] - a[2])
}

/** It stands in the middle of something closed, a chimney, a beam: on the way from there to him one comes out of that and goes into nothing. Right beside him a wall counts as what stands beside him, and a lens in the stone behind it had taken that for a clear view (2027-01-02). Where one comes out; null: it stands in the open. */
export function leaves(w: World, s: State, p: V3): V3 | null {
  const him: V3 = [s.ride.at[0], s.ride.at[1] + 2.9, s.ride.at[2]], out = w.solid.ray(p, him, false, true), into = out && w.solid.ray(p, him, true, true), far = (q: V3): number => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])
  return out && (!into || far(into.at) > far(out.at) + 0.05) ? out.at : null
}
