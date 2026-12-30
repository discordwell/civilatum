import { clamp, dice, hex, mix3, mul, rod, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { FLOORS, heightAt } from '../../solid'
import { holds } from '../../solid/cuts'
import { STUFF, type Cut, type World } from '../../types'

// What one sees where a box has been cut out of the world: clean sides, and in them what the ground is made of. Grass, brown earth, under it the grey plan it was once drawn on,
// and under that nothing: the checks. A piece that is carried has the same sides, seen from outside.

/** Metres under the ground at which each ends; the checks go on as far down as anybody can fall. */
const SOD = 0.34, EARTH = 1.75, PLAN = 3.3
export const DEEP = 60
/** From one point of a side to the next. */
const STEP = 0.8

const earth: RGB = hex(0x8a5a3a), dark: RGB = hex(0x6d4430), stone: RGB = hex(0xcbb9a4), plan: RGB = hex(0xd3d8e0), lines: RGB = hex(0x8f9bb5), under: RGB = hex(0xb9c1cf)

interface Point { x: number; z: number; y: number; road: boolean; tint: RGB }
interface Rim { sides: { out: V3; points: Point[] }[] }
const known = new WeakMap<World, Map<string, Rim>>()

/** The four sides of a box, and the ground along them. Worked out once for each box. */
function rimOf(w: World, c: Cut): Rim {
  const mine = known.get(w) ?? new Map<string, Rim>()
  known.set(w, mine)
  const name = [...c.at, ...c.half, c.yaw].map((v) => v.toFixed(2)).join()
  const old = mine.get(name)
  if (old) return old
  const [cs, sn] = [Math.cos(c.yaw), Math.sin(c.yaw)]
  const [a, , b] = c.half
  const place = (u: number, v: number): [number, number] => [c.at[0] + u * cs + v * sn, c.at[2] - u * sn + v * cs]
  const corners: [number, number][] = [[-a, -b], [a, -b], [a, b], [-a, b]]
  const outs: V3[] = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]]
  const { land } = w
  const sides = corners.map(([u0, v0], i) => {
    const [u1, v1] = corners[(i + 1) % 4]!, n = Math.max(2, Math.ceil(Math.hypot(u1 - u0, v1 - v0) / STEP))
    const [ox, , oz] = outs[i]!
    const points = Array.from({ length: n + 1 }, (_, k): Point => {
      const [x, z] = place(u0 + ((u1 - u0) * k) / n, v0 + ((v1 - v0) * k) / n)
      const g = Math.min(land.side - 1, Math.max(0, Math.round((z + land.half) / land.cell))) * land.side + Math.min(land.side - 1, Math.max(0, Math.round((x + land.half) / land.cell)))
      const floor = FLOORS[land.floor[g]!] ?? 'grass'
      const road = floor === 'road' || (land.road ? land.road[g]! < -0.6 : false)
      const y = heightAt(land, x, z)
      return { x, z, y: y === y ? y : c.at[1] - c.half[1] + DEEP, road, tint: road ? hex(0x4a4c62) : ([land.tint[g * 3]!, land.tint[g * 3 + 1]!, land.tint[g * 3 + 2]!] as const) }
    })
    return { out: [ox * cs + oz * sn, 0, -ox * sn + oz * cs] as V3, points }
  })
  const made = { sides }
  if (mine.size > 40) mine.clear()
  mine.set(name, made)
  return made
}

type Place = (x: number, y: number, z: number) => V3

/** `outside`: the piece that was in it, with its sides to the world; else the hole. `beside`: the other holes there are; two that meet are one. */
export function drawRim(s: Sink, w: World, c: Cut, outside: boolean, beside: readonly Cut[] = []): void {
  const { sides } = rimOf(w, c)
  const { moved } = c
  const [k, n] = moved ? [Math.cos(moved.turn), Math.sin(moved.turn)] : [1, 0]
  const at: Place = (x, y, z) => {
    if (!moved || !outside) return [x, y, z]
    const [u, v] = [x - c.at[0], z - c.at[2]]
    return [c.at[0] + u * k + v * n + moved.by[0], y + moved.by[1], c.at[2] - u * n + v * k + moved.by[2]]
  }
  for (const { out, points } of sides) {
    const way: V3 = outside ? [out[0] * k + out[2] * n, 0, out[2] * k - out[0] * n] : mul(out, -1)
    // A hair beside the cut, so that the two never fight for one place.
    const off = outside ? -0.02 : 0.02
    // And a hair longer than the side, or one looks out between two of them.
    const long = (q: Point): number => (outside ? 0 : q === points[0] ? -0.03 : q === points.at(-1) ? 0.03 : 0)
    const p = (q: Point, down: number, by = off): V3 => at(q.x + out[0] * by - out[2] * long(q), q.y - down, q.z + out[2] * by + out[0] * long(q))
    const band = (a: Point, b: Point, u0: number, v0: number, u1: number, v1: number, tint: RGB, stuff: number = STUFF.cutting): void => s.quad(p(a, u0), p(b, v0), p(b, v1), p(a, u1), way, tint, stuff)
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i]!, points[i + 1]!]
      if (!outside && beside.some((k) => k !== c && holds(k, [(a.x + b.x) / 2 + out[0] * 0.2, k.at[1], (a.z + b.z) / 2 + out[2] * 0.2]))) continue
      const wavy = (q: Point, by: number): number => by + (dice(Math.round(q.x * 3) * 13 + Math.round(q.z * 3)) - 0.5) * 0.36
      const top = a.road && b.road
      const sod = top ? [0.42, 0.42] : [SOD + dice(i * 7 + a.x) * 0.16, SOD + dice(i * 7 + 7 + a.x) * 0.16]
      band(a, b, 0, 0, sod[0]!, sod[1]!, top ? a.tint : mul(a.tint, 0.86))
      const [e0, e1, m0, m1] = [wavy(a, EARTH), wavy(b, EARTH), wavy(b, 0.95), wavy(a, 0.95)]
      band(a, b, sod[0]!, sod[1]!, m1, m0, earth)
      band(a, b, m1, m0, e0, e1, dark)
      band(a, b, e0, e1, outside ? PLAN : PLAN + 1, outside ? PLAN : PLAN + 1, plan)
      // The lines of the plan, and here and there a stone.
      for (const y of [2.35, PLAN - 0.05]) s.quad(p(a, y, off / 2), p(b, y, off / 2), p(b, y + 0.05, off / 2), p(a, y + 0.05, off / 2), way, lines, STUFF.cutting)
      if (dice(i + a.z * 3.1) > 0.62) {
        const [d, r] = [0.7 + dice(i * 3 + a.x) * 0.75, 0.12 + dice(i * 5 + a.z) * 0.13], m = mix3([a.x, 0, a.z], [b.x, 0, b.z], 0.5)
        const o: Point = { ...a, x: m[0], z: m[2], y: (a.y + b.y) / 2 }
        const along: V3 = [b.x - a.x, 0, b.z - a.z], l = Math.hypot(along[0], along[2])
        const q = (u: number, v: number): V3 => at(o.x + (along[0] / l) * u + out[0] * off * (outside ? -2 : -2), o.y - d + v, o.z + (along[2] / l) * u + out[2] * off * -2)
        s.quad(q(-r, -r * 0.6), q(r * 0.8, -r * 0.7), q(r, r * 0.5), q(-r * 0.7, r * 0.7), way, stone, STUFF.cutting)
      }
      // The checks a hair before the cut: the sea ends right at it.
      if (outside) continue
      const near = (q: Point, down: number): V3 => [q.x - out[0] * 0.03, q.y - down, q.z - out[2] * 0.03]
      s.quad(near(a, PLAN), near(b, PLAN), near(b, DEEP), near(a, DEEP), way, plan, STUFF.nothing)
    }
  }
  // What it stands on.
  const [p0, p1, p2, p3] = sides.map(({ points: [q] }) => q!)
  const low = (q: Point, down: number, more = 0): V3 => at(q.x + (q.x - c.at[0]) * more, q.y - down, q.z + (q.z - c.at[2]) * more)
  if (outside) s.quad(low(p0!, PLAN, -0.02), low(p1!, PLAN, -0.02), low(p2!, PLAN, -0.02), low(p3!, PLAN, -0.02), [0, -1, 0], under, STUFF.cutting)
  else s.quad(low(p0!, DEEP - 1, 0.05), low(p1!, DEEP - 1, 0.05), low(p2!, DEEP - 1, 0.05), low(p3!, DEEP - 1, 0.05), [0, 1, 0], plan, STUFF.nothing)
}

const white: RGB = [1, 1, 1], blue: RGB = hex(0x1b5cff)
/** The dashed line round a box, over the ground: it runs, as it does on a desk. `within`: he is in it, and nothing of it stands before him. */
export function ants(s: Sink, w: World, c: Cut, t: number, eye: V3, fat = 0.075, within = false): void {
  const { sides } = rimOf(w, c)
  const top = c.at[1] + c.half[1]
  const edge = (a: V3, b: V3, from: number): void => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1
    // Not right before the eye.
    const u = clamp(((eye[0] - a[0]) * (b[0] - a[0]) + (eye[1] - a[1]) * (b[1] - a[1]) + (eye[2] - a[2]) * (b[2] - a[2])) / long ** 2), q = mix3(a, b, u)
    if (Math.hypot(q[0] - eye[0], q[1] - eye[1], q[2] - eye[2]) < 6) return
    const DASH = 1.5, run = (((t * 2.6 + from) % DASH) + DASH) % DASH
    rod(s, a, b, fat * 0.7, white, STUFF.arrow, 4)
    for (let d = run - DASH; d < long; d += DASH) {
      const [u, v] = [Math.max(0, d / long), Math.min(1, (d + DASH * 0.5) / long)]
      if (v > u) rod(s, mix3(a, b, u), mix3(a, b, v), fat, blue, STUFF.arrow, 4)
    }
  }
  const put = (p: V3): V3 => (c.moved ? there(c, p) : p)
  const far = (q: Point): number => {
    const [x, , z] = put([q.x, top, q.z])
    return Math.hypot(x - eye[0], z - eye[2])
  }
  const next = within ? Math.min(...sides.map(({ points: [q] }) => far(q!))) : -1
  for (const [i, { points }] of sides.entries()) {
    const [a, b] = [points[0]!, points.at(-1)!]
    edge(put([a.x, top, a.z]), put([b.x, top, b.z]), i * 0.4)
    if (far(a) > next) edge(put([a.x, a.y, a.z]), put([a.x, top, a.z]), i * 0.3)
  }
}
/** Where a point of the box is now. */
export function there(c: Cut, p: V3): V3 {
  if (!c.moved) return p
  const [k, n] = [Math.cos(c.moved.turn), Math.sin(c.moved.turn)], [u, v] = [p[0] - c.at[0], p[2] - c.at[2]]
  return [c.at[0] + u * k + v * n + c.moved.by[0], p[1] + c.moved.by[1], c.at[2] - u * n + v * k + c.moved.by[2]]
}
