import { add, atIn, clamp, turned } from '../../deadwatch/ending/mesh'
import type { Actor, Body, Car, CarModel, Contact, Ground, State, V3, Wheel, World } from '../types'
import { bodyNow } from '../solid/cuts'
import { CARS, frameOf, speedOf } from './cars'
import { oxShoves } from './ox'

// The bodies of everybody who has a will of his own: ducks in cars, oxen, trampolines, planks that move. `groundAt`,
// `touching` and `crossing` of ground.ts put these and the still world together, so that wheel, car and loose things ask in one place.

/** One body of somebody who is awake, as it is this tick. */
export interface Near { actor: Actor; i: number; body: Body }

/** The most of it from its middle. */
const far = ({ shape, half: [x, y, z] }: Body) => (shape === 'ball' ? x : shape === 'post' ? Math.hypot(x, y) : Math.hypot(x, y, z))

/** Everybody awake, once a tick, for all who ask. */
export function bodiesNear(w: World, s: State): readonly Near[] {
  const out: Near[] = []
  const [x, , z] = s.ride.at
  for (const actor of w.actors) {
    const me = s.cast[actor.id]
    if (me === undefined || !actor.body || Math.hypot(actor.at[0] - x, actor.at[2] - z) > (actor.wakes ?? 120)) continue
    const stands = actor.traffic && (s.halt ?? 0) > s.tick
    actor.body(me).forEach((b, i) => {
      const body = s.cuts ? bodyNow(s.cuts, b) : b
      if (body) out.push({ actor, i, body: stands ? { ...body, v: undefined, turn: undefined } : body })
    })
  }
  return out
}

/** The highest top of a body at (x, z) that is not above `from`. */
export function bodyUnder(near: readonly Near[], x: number, from: number, z: number): (Ground & { who: Near }) | null {
  let best: (Ground & { who: Near }) | null = null
  for (const who of near) {
    const { f, half, shape, floor } = who.body
    const dx = x - f.o[0], dz = z - f.o[2], r = far(who.body)
    if (dx * dx + dz * dz > r * r) continue
    let y: number, n: V3
    if (shape === 'ball') {
      const up = Math.sqrt(Math.max(0, r * r - dx * dx - dz * dz))
      y = f.o[1] + up
      n = [dx / r, up / r, dz / r]
    } else {
      // An upright line through (x, z), cut by the three pairs of sides.
      let low = -Infinity, high = Infinity
      n = [0, 1, 0]
      const axes = [f.x, f.y, f.z]
      for (let k = 0; k < 3; k++) {
        const a = axes[k], h = shape === 'post' && k !== 1 ? half[0] : half[k]
        const p = dx * a[0] + dz * a[2]
        if (Math.abs(a[1]) < 1e-6) {
          if (Math.abs(p) > h) high = -Infinity
          continue
        }
        const [u, v] = [(-h - p) / a[1], (h - p) / a[1]]
        low = Math.max(low, Math.min(u, v))
        const top = Math.max(u, v)
        if (top < high) {
          high = top
          const way = a[1] < 0 ? -1 : 1
          n = [a[0] * way, a[1] * way, a[2] * way]
        }
      }
      if (high < low) continue
      if (shape === 'post' && Math.abs(f.y[1]) > 0.7 && dx * dx + dz * dz > half[0] ** 2) continue
      y = f.o[1] + high
    }
    if (y <= from && (!best || y > best.y)) best = { y, n, floor, who }
  }
  return best
}

/** Where a ball sinks into a body, the deepest first. */
export function bodyTouch(near: readonly Near[], at: V3, r: number): (Contact & { who: Near })[] {
  const out: (Contact & { who: Near })[] = []
  for (const who of near) {
    const { f, half, floor, shape } = who.body
    const d: V3 = [at[0] - f.o[0], at[1] - f.o[1], at[2] - f.o[2]]
    const all = far(who.body) + r
    if (d[0] * d[0] + d[1] * d[1] + d[2] * d[2] > all * all) continue
    const hit = shape === 'ball' ? onBall(d, half[0]) : shape === 'post' ? onPost(who.body, d) : onBox(who.body, d)
    // `off`: from its skin to the ball's middle, below 0 inside.
    if (hit.off >= r) continue
    const n = hit.n
    out.push({ at: [at[0] - n[0] * hit.off, at[1] - n[1] * hit.off, at[2] - n[2] * hit.off], n, deep: r - hit.off, floor, who })
  }
  return out.sort((a, b) => b.deep - a.deep)
}

/** The first body that the way from `a` to `b` goes into from outside, and how much of the way that is, 0 to 1. */
export function bodyRay(near: readonly Near[], a: V3, b: V3): (Contact & { who: Near; u: number }) | null {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const dd = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]
  let best: (Contact & { who: Near; u: number }) | null = null
  if (dd < 1e-12) return best
  for (const who of near) {
    const { f, half, floor, shape } = who.body
    const o: V3 = [a[0] - f.o[0], a[1] - f.o[1], a[2] - f.o[2]]
    // The nearest it comes to its middle.
    const k = clamp(-along(o, d) / dd), r = far(who.body)
    const m: V3 = [o[0] + d[0] * k, o[1] + d[1] * k, o[2] + d[2] * k]
    if (along(m, m) > r * r) continue
    const p: V3 = [along(f.x, o), along(f.y, o), along(f.z, o)], v: V3 = [along(f.x, d), along(f.y, d), along(f.z, d)]
    let [from, to]: [number, number] = [-Infinity, Infinity]
    let n: V3 = [0, 1, 0]
    const within = (u0: number, u1: number, way: (u: number) => V3): void => {
      if (u0 > from) (from = u0), (n = way(u0))
      to = Math.min(to, u1)
    }
    // Between two sides of it, or inside its round.
    const slab = (i: number, h: number): void => {
      if (Math.abs(v[i]) < 1e-9) return void (Math.abs(p[i]) > h && (to = -Infinity))
      const s = v[i] > 0 ? 1 : -1
      const w = [0, 0, 0]
      w[i] = -s
      within((-h * s - p[i]) / v[i], (h * s - p[i]) / v[i], () => out(f, w[0], w[1], w[2]))
    }
    const round = (h: number, y: 0 | 1): void => {
      const [qa, qb, qc] = [v[0] ** 2 + y * v[1] ** 2 + v[2] ** 2, p[0] * v[0] + y * p[1] * v[1] + p[2] * v[2], p[0] ** 2 + y * p[1] ** 2 + p[2] ** 2 - h * h]
      const under = qb * qb - qa * qc
      if (qa < 1e-9 ? qc > 0 : under < 0) return void (to = -Infinity)
      if (qa < 1e-9) return
      const s = Math.sqrt(under)
      within((-qb - s) / qa, (s - qb) / qa, (u) => out(f, (p[0] + v[0] * u) / h, (y * (p[1] + v[1] * u)) / h, (p[2] + v[2] * u) / h))
    }
    if (shape === 'box') for (let i = 0; i < 3; i++) slab(i, half[i])
    else round(half[0], shape === 'ball' ? 1 : 0)
    if (shape === 'post') slab(1, half[1])
    if (from < 0 || from > to || from > (best?.u ?? 1)) continue
    best = { at: [a[0] + d[0] * from, a[1] + d[1] * from, a[2] + d[2] * from], n, deep: 0, floor, who, u: from }
  }
  return best
}

function onBall(d: V3, r: number): { n: V3; off: number } {
  const l = Math.hypot(...d)
  return { n: l > 1e-6 ? [d[0] / l, d[1] / l, d[2] / l] : [0, 1, 0], off: l - r }
}
const along = (a: V3, d: V3) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]
const out = ({ x, y, z }: Body['f'], u: number, v: number, w: number): V3 =>
  [x[0] * u + y[0] * v + z[0] * w, x[1] * u + y[1] * v + z[1] * w, x[2] * u + y[2] * v + z[2] * w]

function onBox({ f, half }: Body, d: V3) {
  const p = [along(f.x, d), along(f.y, d), along(f.z, d)]
  const o = p.map((v, k) => v - Math.max(-half[k], Math.min(half[k], v)))
  const l = Math.hypot(...o)
  if (l > 1e-6) return { n: out(f, o[0] / l, o[1] / l, o[2] / l), off: l }
  const room = p.map((v, k) => half[k] - Math.abs(v))
  const k = room.indexOf(Math.min(...room))
  const way = [0, 0, 0]
  way[k] = p[k] < 0 ? -1 : 1
  return { n: out(f, way[0], way[1], way[2]), off: -room[k] }
}

function onPost({ f, half: [r, h] }: Body, d: V3) {
  const u = along(f.x, d), v = along(f.y, d), w = along(f.z, d)
  const l = Math.hypot(u, w) || 1e-6
  const side = l - r, cap = Math.abs(v) - h, up = v < 0 ? -1 : 1
  if (side > 0 && cap > 0) {
    const c = Math.hypot(side, cap)
    return { n: out(f, (u / l) * (side / c), (up * cap) / c, (w / l) * (side / c)), off: c }
  }
  return side > cap ? { n: out(f, u / l, 0, w / l), off: side } : { n: out(f, 0, up, 0), off: cap }
}

/** He, or what he rides, ran into it at `hard` metres a second: its actor hears of it. */
export function struck(w: World, s: State, { actor, i }: Near, hard: number): void {
  actor.hit?.(s.cast[actor.id], i, hard, s, w)
}

// ---- what shoves loose things about

/** His ride, he himself when he flies, and whoever drives past. `mass` 0: it does not give at all. */
export interface Shover { shape: 'ball' | 'box'; f: Body['f']; half: V3; v: V3; turn: number; mass: number; /** He himself, or his cheese. */ his?: boolean; pushed?(by: V3): void }

/** The box round a car's body: its middle, and half its sides. */
const boxes = new Map<CarModel, { mid: V3; half: V3 }>()
function boxOf(model: CarModel) {
  let box = boxes.get(model)
  if (!box) {
    const { hull } = CARS[model]
    const low = [0, 1, 2].map((k) => Math.min(...hull.map((b) => b[k] - b[3])))
    const high = [0, 1, 2].map((k) => Math.max(...hull.map((b) => b[k] + b[3])))
    boxes.set(model, box = { mid: low.map((v, k) => (v + high[k]) / 2) as unknown as V3, half: low.map((v, k) => (high[k] - v) / 2) as unknown as V3 })
  }
  return box
}

/** A car as something others bump into: for whoever drives one that is not his (rival.ts). */
export function carBody(c: Car, bounce = 0): Body {
  const f = frameOf(c), { mid, half } = boxOf(c.model)
  return { shape: 'box', f: { ...f, o: atIn(f, mid) }, half, floor: 'metal', v: speedOf(c), bounce }
}

function carShoves(c: Car): Shover[] {
  const f = frameOf(c), { mid, half } = boxOf(c.model)
  // It feels them in its springs more than in its speed.
  const pushed = ([x, , z]: V3) => {
    const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw)
    const along = x * cy - z * sy, aside = x * sy + z * cy
    c.v += along * 0.8
    c.side += aside * 0.4
    c.spin = [c.spin[0] - aside * 0.5, c.spin[1], c.spin[2] + along * 0.35]
  }
  return [{ shape: 'box', f: { ...f, o: atIn(f, mid) }, half, v: speedOf(c), turn: c.spin[1], mass: CARS[c.model].mass, pushed }, ...oxShoves(c, pushed)]
}

function wheelShoves(r: Wheel, through = false): Shover[] {
  const ahead: V3 = [Math.cos(r.yaw), 0, -Math.sin(r.yaw)], right: V3 = [-ahead[2], 0, ahead[0]]
  const v = add(add([0, r.vy, 0], ahead, r.v), right, r.side)
  const f = turned([0, 0, 0], r.yaw, r.lean)
  const mid = add(r.at, f.y, r.radius)
  return [
    { shape: 'box', f: { ...f, o: mid }, half: [r.radius * 0.95, r.radius * 0.95, 0.42], v, turn: 0, his: true, mass: through ? 9 : 1,
      pushed(by) {
        if (through) return
        r.v += (by[0] * ahead[0] + by[2] * ahead[2]) * 0.8
        r.leanV += (by[0] * right[0] + by[2] * right[2]) * 0.4
      } },
    { shape: 'ball', f: { ...f, o: add(mid, f.y, r.radius + 0.65) }, half: [0.6, 0.6, 0.6], v, turn: 0, mass: 0.5, his: true },
  ]
}

export function shovers(s: State, near: readonly Near[]): Shover[] {
  const out: Shover[] = []
  if (s.fall) {
    const { him, thing } = s.fall
    // In full flight he goes through them, and does not skip from one head to the next.
    const flies = Math.hypot(him.v[0], him.v[2]) > 7
    out.push({ shape: 'ball', f: turned(him.at, 0), half: [0.6, 0.6, 0.6], v: him.v, turn: 0, mass: 0.6,
      pushed: ([x, y, z]) => { him.v = add(him.v, [x, flies ? Math.min(y, 0) + Math.max(y, 0) * 0.15 : y, z]) } })
    if (s.ride.kind === 'car') out.push(...carShoves(s.ride))
    else out.push({ shape: 'ball', f: turned(thing.at, 0), half: [0.9, 0.9, 0.9], v: thing.v, turn: 0, mass: 0.8 })
  } else if (s.ride.kind === 'car') out.push(...carShoves(s.ride))
  else out.push(...wheelShoves(s.ride, s.carry?.through))
  // An ox who comes along goes through whatever he goes through (isle/pocket/flock.ts).
  for (const { at, yaw, v } of s.gifts?.herd?.all ?? []) if (v > 1) {
    const f = turned(add(at, [0, 1.3, 0]), yaw)
    out.push({ shape: 'box', f, half: [1.8, 1.2, 0.8], v: [f.x[0] * v, 0, f.x[2] * v], turn: 0, mass: 5 })
  }
  for (const { body } of near) {
    if (!body.v || Math.hypot(...body.v) < 0.3) continue
    const [x, y] = body.half
    const half: V3 = body.shape === 'box' ? body.half : body.shape === 'post' ? [x * 0.9, y, x * 0.9] : [x, x, x]
    out.push({ shape: body.shape === 'ball' ? 'ball' : 'box', f: body.f, half, v: body.v, turn: 0, mass: 0 })
  }
  return out
}
