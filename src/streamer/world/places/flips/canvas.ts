import { add, mul, rod, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { model, put } from '../../../roll/heap/fit'
import { clamp, mix } from '../../../roll/math'
import { block, Distant, puff } from '../../../roll/props/kit'
import { CARS, frameOf, heart } from '../../ride/cars'
import { beginFall } from '../../ride/fall'
import { mouths } from '../../isle/mouth'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Body, type Site, type State } from '../../types'
import { CANVAS, F } from './plan'
import { C, slab, stops, way } from './shapes'

// The canvas. What comes down on it hard sinks in, hangs there for a quarter of a second, and is thrown up again higher than
// it fell: nobody has touched the number since. For so long it holds him itself (State.held).

export const TOP = F + CANVAS.high
const { x: X, z: Z, half: [HX, HZ] } = CANVAS

export const THROWS = {
  /** Slower than this it is just a floor, m/s; and nobody goes up faster than that. */
  from: 6, most: 38,
  /** The deepest it sags, in metres, and how long it holds one, in ticks. */
  deep: 1.8, holds: 15,
  /** Space let go so many ticks round the touch gives this much more. */
  late: 9, more: 1.2,
  /** He alone gets this much of it, out of the car and off the cheese: he comes to rest in the end, and off the cheese soon. */
  light: 0.82, soon: 0.5,
  /** So much more it leans after each touch, on the cheese. */
  tips: 1.4,
  /** What it leaves him of his speed along with W held. With no key it draws him to its middle, at most so fast. */
  sends: 0.46, draws: 7,
  /** With W held as another throws him up, he takes along so much of that. */
  run: 0.098,
  /** As hard as that it takes whoever only rolls onto it. */
  first: 9,
}
/** How much of a fall comes back at a number on the BOUNCE box, 12 to 30: from the canvas, and from the floor. */
export const givesAt = (dial: number): { canvas: number; floor: number } =>
  ({ canvas: 1.1 + ((dial - 12) / 18) * 0.31, floor: 0.45 + ((dial - 12) / 18) * 0.23 })

export interface CanvasState {
  /** Where and when it was hit last, and how deep it goes. */
  x: number
  z: number
  since: number
  deep: number
  /** What it has in it: how hard it came, its speed along, and how high its middle was. */
  load: { tick: number; hard: number; vx: number; vz: number; high: number; let: number; up?: number; to?: number; lies?: number } | null
  /** How fast he came down a tick ago, m/s: when it hears of it, his springs have taken some of it. */
  falls: number
  /** The cheese is up in the air over it: as long as that lasts he keeps his feet. */
  flies: boolean
  /** The tick at which it has thrown him last. */
  threw?: number
  /** How much of a fall it gives back. A game or the BOUNCE box writes it. */
  gives: number
}

/** The half that the car which never came down leaves free. */
export const WEST = X - 6
export const inCanvas = (x: number, z: number, more = 0): boolean => Math.abs(x - X) < HX + more && Math.abs(z - Z) < HZ + more
/** How far it is down where it was hit, `t` ticks after. Thrown off, it swings on for a while. */
const sag = (me: CanvasState, t: number): number => (t < THROWS.holds ? me.deep * Math.sin((Math.PI * t) / THROWS.holds)
  : -me.deep * 0.5 * Math.exp(-(t - THROWS.holds) / 16) * Math.sin((t - THROWS.holds) * 0.42))

/** Somebody heavy has come down on it at (x, z): whoever stands on it is thrown up at `up` m/s, over x = `to`,
 * after he has lain there for `lies` ticks more. */
export function jolt(s: State, x: number, z: number, hard: number, up: number, to: number, lies = 0): boolean {
  const me = s.cast[canvas.id] as CanvasState | undefined
  if (!me) return false
  dent(me, x, z, hard, s.tick)
  const r = s.ride
  if (s.held || s.fall || s.rail || me.load || r.air > 3 || Math.abs(r.at[1] - TOP) > 0.8 || !inCanvas(r.at[0], r.at[2])) return false
  me.load = { tick: s.tick, hard, vx: 0, vz: 0, high: r.kind === 'car' ? heart(r)[1] - TOP : 0, let: -99, up, to, lies }
  s.held = canvas.id
  return true
}

function dent(me: CanvasState, x: number, z: number, hard: number, tick: number): void {
  Object.assign(me, { x, z, since: tick, deep: clamp((hard * THROWS.holds) / (60 * Math.PI), 0.1, THROWS.deep) })
}

export const canvas: Actor<CanvasState> = {
  id: 'flips.canvas', at: [X, TOP, Z], wakes: 400,
  begin: () => ({ x: X, z: Z, since: -999, deep: 0, load: null, falls: 0, flies: false, gives: givesAt(12).canvas }),
  body: (): readonly Body[] => BODY,
  hit(me, _i, felt, s, w) {
    const r = s.ride
    const hard = Math.max(felt, me.falls)
    if (hard < 2 || s.held || me.load) return
    dent(me, r.at[0], r.at[2], hard, s.tick)
    if (hard < THROWS.from || r.at[1] < TOP - 0.9) return
    if (r.kind === 'wheel') {
      // Each touch makes it lean more. Who comes down with a key held goes over.
      r.lean *= THROWS.tips
      if (Math.abs(r.lean) > 0.5) return void beginFall(w, s, 'squash')
    }
    const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
    const middle = r.kind === 'car' ? heart(r)[1] : r.at[1]
    me.load = { tick: s.tick, hard, vx: r.v * c + r.side * n, vz: -r.v * n + r.side * c, high: Math.max(0, middle - TOP), let: s.input.jump ? -1 : -99 }
    s.held = canvas.id
    say(s, 'trampoline', hard > 14 ? 3 : 2, r.at, clamp(hard / 24), canvas.id)
  },
  step(me, s) {
    if (s.cast['flips.car']) firstHop(me, s)
    me.falls = s.ride.air > 6 && !s.held ? Math.max(0, -s.ride.vy) : 0
    if (me.load) hold(me, s)
    else if (me.flies) {
      const r = s.ride
      // Beside it he falls as deep as he has risen.
      if (r.air === 0 || s.fall || s.held || (r.vy < 0 && !inCanvas(r.at[0], r.at[2], 0.3))) {
        me.flies = false
        s.odd = { ...s.odd, sure: false }
      }
    }
    // He, or the cheese, without the other: they are light, and are thrown at once.
    if (s.fall && s.tick < s.fall.up) for (const [it, r] of [[s.fall.him, 0.6], [s.fall.thing, 1]] as const) {
      if (it === s.fall.thing && s.ride.kind === 'car') continue
      const { at: [x, y, z], v } = it
      if (v[1] > -2.5 || !inCanvas(x, z) || y - r + v[1] / 60 > TOP + 0.02 || y < TOP - 0.5) continue
      it.at = [x, TOP + r, z]
      it.v = [v[0] * 0.96, Math.min(THROWS.most, -v[1] * me.gives * (s.ride.kind === 'car' ? THROWS.light : THROWS.soon)), v[2] * 0.96]
      dent(me, x, z, -v[1] * 0.6, s.tick)
      say(s, 'trampoline', 2, it.at, clamp(-v[1] / 24), it === s.fall.him ? 'him' : 'cheese')
    }
  },
  draw(me, sink, s) { paint(sink, me, s) },
}
const BODY: readonly Body[] = [{ shape: 'box', f: turned([X, F + CANVAS.high / 2, Z], 0), half: [HX, CANVAS.high / 2, HZ], floor: 'rubber' }]

/** On the island whoever rolls onto it at a trot is in the air with that, a little at first; what he comes down with is more. Nobody had found out that it throws: rolling it was a floor. */
function firstHop(me: CanvasState, s: State): void {
  const r = s.ride
  if (r.kind !== 'wheel' || r.air || s.held || s.fall || me.load || Math.abs(r.v) < 2 || Math.abs(r.at[1] - TOP) > 0.3 || !inCanvas(r.at[0], r.at[2], -1.4)) return
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  dent(me, r.at[0], r.at[2], 9, s.tick)
  me.load = { tick: s.tick, hard: THROWS.first, vx: r.v * c, vz: -r.v * n, high: 0, let: -99 }
  s.held = canvas.id
  say(s, 'trampoline', 2, r.at, 0.4, canvas.id)
}

/** It sinks in with it, and lets go of it on the way up. */
function hold(me: CanvasState, s: State): void {
  const load = me.load!
  const r = s.ride
  const t = s.tick - load.tick
  if (s.fall || s.held !== canvas.id) {
    me.load = null
    if (s.held === canvas.id) s.held = null
    return
  }
  // Space: let go just before it touched, or while it is down there.
  if (s.input.jump) load.let = -1
  else if (load.let === -1) load.let = t
  const goes = Math.abs(s.input.drive) > 0.1
  if (load.lies && t < load.lies) (load.vx = 0), (load.vz = 0)
  else if (goes && load.up) {
    // Thrown up by the weight of another he takes a run along with him: far enough to be over that other one at the top.
    load.vx += (Math.cos(r.yaw) * Math.sign(s.input.drive) * load.up * THROWS.run - load.vx) * 0.2
    load.vz += (-Math.sin(r.yaw) * Math.sign(s.input.drive) * load.up * THROWS.run - load.vz) * 0.2
  } else if (goes) (load.vx *= THROWS.sends ** (1 / THROWS.holds)), (load.vz *= THROWS.sends ** (1 / THROWS.holds))
  else {
    // So that he comes down in its middle again.
    const flies = (2 * (load.up ?? Math.min(THROWS.most, load.hard * me.gives))) / (r.kind === 'car' ? 16 : 14.5)
    const draw = (v: number, off: number) => v + (clamp(off / flies, -THROWS.draws, THROWS.draws) - v) * 0.16
    load.vx = draw(load.vx, (load.to ?? (r.kind === 'wheel' && s.cast['flips.car'] ? WEST : X)) - r.at[0])
    load.vz = draw(load.vz, Z - r.at[2])
  }
  const [x, z] = [clamp(r.at[0] + load.vx / 60, X - HX, X + HX), clamp(r.at[2] + load.vz / 60, Z - HZ, Z + HZ)]
  Object.assign(me, { x, z })
  const y = TOP - sag(me, t)
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  if (r.kind === 'car') {
    // On its wheels it comes level. On its nose it stays on its nose.
    const plain = Math.abs(r.pitch) < 0.9 && Math.abs(r.roll) < 0.9
    if (plain) Object.assign(r, { pitch: r.pitch * 0.82, roll: r.roll * 0.82 })
    const deep = CARS[r.model].heavy
    r.at = add([x, y + mix(load.high, plain ? deep : load.high, clamp(t / 8)), z], frameOf(r).y, -deep)
    r.wheels.forEach((w) => { w.press = clamp(0.4 + 0.6 * Math.sin((Math.PI * t) / THROWS.holds)) })
  } else {
    r.at = [x, y, z]
    r.leanV = 0
    r.turn += (load.vx * c - load.vz * n) / 60
  }
  if (t < THROWS.holds + (load.lies ?? 0)) return
  if (load.lies) dent(me, x, z, 9, s.tick)
  const pushed = load.let >= -1 && load.let <= THROWS.late ? THROWS.more : 1
  const heavy = s.hats.includes('anvil') ? 0.67 : 1
  const up = load.up ?? Math.min(THROWS.most, load.hard * me.gives * pushed * heavy)
  Object.assign(r, { v: load.vx * c - load.vz * n, side: load.vx * n + load.vz * c, vy: up, air: 14, crouch: 0 })
  if (r.kind === 'car') Object.assign(r, { spin: [0, 0, 0], kept: [Math.sign(s.input.drive), Math.sign(s.input.lean)], trick: [0, 0] })
  else {
    Object.assign(r, { wait: null, help: 20 })
    me.flies = true
    s.odd = { ...s.odd, sure: true }
  }
  me.load = null
  me.threw = s.tick
  s.held = null
  say(s, 'boing', up > 18 ? 4 : 2, r.at, clamp(up / THROWS.most), canvas.id)
}

// Reuse the stitched surface. Each grid point knows which triangle corners it pulls down on impact.
const edge = CANVAS.edge * 0.75
const ix = HX - edge, iz = HZ - edge
// Put the cross into the same grid so it bends with the vinyl even at full stretch.
function divisions(half: number, count: number) {
  const v = [0, 0.42, 1.38, 2.22, 3]
  for (let i = 1; i <= count; i++) v.push(3 + (half - 3) * i / count)
  return [...v.slice(1).reverse().map(x => -x), ...v]
}
const xs = divisions(ix, 8), zs = divisions(iz, 2)
const nx = xs.length - 1, nz = zs.length - 1
const grid = xs.map(x => zs.map(z => {
  const u = x / ix, v = z / iz
  const e = Math.max(0, (1 - u * u) * (1 - v * v)) ** 0.6
  // The cover pulls in a little between ties.
  const pull = e * Math.max(0, Math.abs(v) - 0.35) * Math.sin(x * 0.65 + v * 0.4) ** 2
  const rest = TOP - 0.02 - 0.48 * pull
  const tint = mul(C.orange, 1 - 0.36 * pull)
  return { x: X + x, z: Z + z, e, rest, y: rest, tint, corners: [] as number[] }
}))
const points = grid.flat()
const cover = model(s => {
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = Math.abs(xs[i] + xs[i + 1]) / 2, b = Math.abs(zs[j] + zs[j + 1]) / 2
    const white = Math.min(a, b) < 0.42 && Math.max(a, b) < 3
    const quad = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]]
    s.room(6)
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const { x, rest, z, tint, corners } = quad[k]
      corners.push(s.n)
      s.corner(x, rest, z, 0, 1, 0, white ? C.white : tint, STUFF.cloth)
    }
  }
  normals(s.data, 0)
})

function normals(data: Float32Array, start: number) {
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const a = grid[Math.max(0, i - 1)][j], b = grid[Math.min(nx, i + 1)][j]
    const c = grid[i][Math.max(0, j - 1)], d = grid[i][Math.min(nz, j + 1)]
    const mx = (a.y - b.y) / (b.x - a.x), mz = (c.y - d.y) / (d.z - c.z)
    const l = Math.hypot(mx, 1, mz)
    for (const k of grid[i][j].corners) {
      data[start + k + 3] = mx / l
      data[start + k + 4] = 1 / l
      data[start + k + 5] = mz / l
    }
  }
}

function paint(s: Sink, me: CanvasState, state: State): void {
  const start = s.n
  put(s, cover)
  const t = state.tick - me.since
  const deep = t < 150 ? sag(me, t) : 0
  const r = state.ride
  const stands = !state.held && !state.fall && r.air === 0
    && Math.abs(r.at[1] - TOP) < 0.3 && inCanvas(r.at[0], r.at[2])
  if (!deep && !stands) return
  const u = clamp(me.x - X, 1 - ix, ix - 1) / ix, v = clamp(me.z - Z, 1 - iz, iz - 1) / iz
  const top = Math.max(0.05, (1 - u * u) * (1 - v * v)) ** 0.6
  for (const p of points) {
    const { x, z, e } = p
    const d2 = (x - me.x) ** 2 + (z - me.z) ** 2
    const sat = stands ? 0.14 * e * Math.exp(-(((x - r.at[0]) / 3) ** 2 + ((z - r.at[2]) / 3) ** 2)) : 0
    p.y = p.rest - deep * Math.min(1, (e / top) * (0.35 + 0.65 * Math.exp(-d2 / (4.6 ** 2)))) - sat
    for (const k of p.corners) s.data[start + k + 1] = p.y
  }
  normals(s.data, start)
}

/** Years later there is a board along both its long sides as well: from the gate, the loop and the cannon one had stood before a wall a metre high. */
export function setSkirt(site: Site): void {
  // Whoever has just been thrown goes on where he wants to: with W held he had reached its far edge, and was drawn back to its middle for ten seconds (a stranger, 2026-12-31).
  mouths(site, 'flips.canvas.mouths', [{ at: [X, F, Z], deep: 25 }], (s) => s.tick - ((s.cast[canvas.id] as CanvasState | undefined)?.threw ?? -1e6) > 420)
  const long = 3.4, half = HX - 1.2
  site.draw((s) => {
    for (const k of [-1, 1]) for (let i = 0; i < 6; i++) {
      const mid = X - half + ((i + 0.5) * half) / 3
      const points: V3[] = Array.from({ length: 7 }, (_, j) => {
        const u = j / 6
        return [mid, F + (CANVAS.high + 0.02) * (u + 0.2 * u * (1 - u) * (2 * u - 1)), Z + k * (HZ + long * (1 - u))]
      })
      const slope = CANVAS.high / long
      way(s, stops(points, points.map(() => [0, 1, slope * k])), { half: half / 6 - 0.03, down: F - 0.2 })
    }
  }, { solid: true, floor: 'wood' })
}

export function setCanvas(site: Site): void {
  site.actor(canvas)
  // A hand below it, for whoever is set down on it while it sleeps.
  site.draw((s) => slab(s, X - HX, X + HX, F, TOP - 0.03, Z - HZ, Z + HZ, C.ink), { solid: 'only', floor: 'rubber' })
  const { edge, high } = CANVAS
  for (const k of [-1, 1]) for (const q of [-1, 1]) {
    site.put({
      id: 'canvas-bumper', plain: 26,
      draw: s => puff(s, turned([0, 0, 0], 0), [0.5, 0.2, 0.5], C.white,
        s instanceof Distant ? 12 : 24, STUFF.gloss),
    }, X + k * (HX - 0.4), Z + q * (HZ - 0.4), { y: TOP + 0.02, abs: true })
  }
  // Its padded edge, on short legs, and two ways up onto it.
  site.draw((s) => {
    const pad = (x: number, z: number, a: number, b: number) =>
      block(s, turned([x, TOP - 0.16, z], 0), [a, 0.2, b], C.blue, 0.16, STUFF.gloss)
    for (const k of [-1, 1]) {
      const z = Z + k * (HZ - edge / 2)
      rod(s, [X - HX + 0.4, TOP + 0.041, z], [X + HX - 0.4, TOP + 0.041, z], 0.052, C.pale, STUFF.gloss)
      for (let i = -69; i < 70; i++) {
        const x = X + i * 0.18, v = z + k * 0.135, y = TOP + 0.05
        s.quad([x, y, v], [x + 0.105, y, v], [x + 0.105, y, v + 0.029], [x, y, v + 0.029],
          [0, 1, 0], C.white, STUFF.cloth)
      }
      pad(X, Z + k * (HZ - edge / 2), HX, edge / 2)
      pad(X + k * (HX - edge / 2), Z, edge / 2, HZ - edge)
    }
    for (let i = 0; i <= 6; i++) for (const k of [-1, 1]) slab(s, X - HX + 0.4 + i * 4.2 - 0.4, X - HX + 0.4 + i * 4.2, F - 0.1, TOP - 0.3, Z + k * (HZ - 0.5) - 0.15, Z + k * (HZ - 0.5) + 0.15, C.deep)
  })
  site.draw((s) => {
    for (const k of [-1, 1]) {
      const long = 3.8
      const points: V3[] = Array.from({ length: 7 }, (_, i) => {
        const u = i / 6
        return [X + k * (HX + long * (1 - u)), F + (high + 0.02) * u * u * (3 - 2 * u), Z]
      })
      const m = points.map((_, i) => 6 * (i / 6) * (1 - i / 6) * (high / long) * k)
      const st = stops(points, m.map((v) => [v, 1, 0]))
      way(s, st, { half: HZ - 0.6, down: F - 0.2 })
    }
  }, { solid: true, floor: 'wood' })
}
