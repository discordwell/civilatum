import { dice, type Frame } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import type { Loose, LooseKind, Quat, State, V3, World } from '../types'
import { shovers, type Near, type Shover } from './bodies'
import { DT } from './carbody'
import { G } from './cars'
import { groundAt, touching } from './ground'
import { say } from './moments'
import * as pile from './pile'

// Cones, pins, boxes, barrels, balls. What still stands where it stood is not looked at until something comes near it,
// and what has come to rest sleeps: so a wall of forty boxes stands for ever and costs nothing.

/** Ticks of lying still after which it sleeps. */
const SLEEPS = 16
/** While so many move, whoever is touched does not wake. */
const AWAKE = 140
/** Metres more than two of them reach: whoever stands on top of the one that is hit is looked at too. */
const BESIDE = 2
/** Whoever is pointed and has his foot up as high as that goes over, so much faster with every tick. */
const TIPS = -0.35, TIPPED = 0.5
/** Nobody sees it put itself back from so far away, in metres. */
const UNSEEN = 55

const shapes = { ball: pile.BALL, box: pile.BOX, post: pile.POST }
const farOf = (k: LooseKind) => (k.shape === 'ball' ? k.half[0] : k.shape === 'post' ? Math.hypot(k.half[0], k.half[1]) : Math.hypot(...k.half))

export const quatOf = (f: Frame): Quat => {
  const { x, y, z } = f
  const t = x[0] + y[1] + z[2]
  if (t > 0) {
    const s = 0.5 / Math.sqrt(t + 1)
    return [(y[2] - z[1]) * s, (z[0] - x[2]) * s, (x[1] - y[0]) * s, 0.25 / s]
  }
  if (x[0] > y[1] && x[0] > z[2]) {
    const s = 2 * Math.sqrt(Math.max(1e-9, 1 + x[0] - y[1] - z[2]))
    return [0.25 * s, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]
  }
  if (y[1] > z[2]) {
    const s = 2 * Math.sqrt(Math.max(1e-9, 1 + y[1] - x[0] - z[2]))
    return [(y[0] + x[1]) / s, 0.25 * s, (z[1] + y[2]) / s, (z[0] - x[2]) / s]
  }
  const s = 2 * Math.sqrt(Math.max(1e-9, 1 + z[2] - x[0] - y[1]))
  return [(z[0] + x[2]) / s, (z[1] + y[2]) / s, 0.25 * s, (x[1] - y[0]) / s]
}
export function frameAt(o: V3, [x, y, z, w]: Quat): Frame {
  return {
    o,
    x: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
    y: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
    z: [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)],
  }
}
/** Turned on by `w` for `dt` seconds. */
export function spun([x, y, z, w]: Quat, v: V3, dt: number): Quat {
  const [a, b, c] = [v[0] * dt / 2, v[1] * dt / 2, v[2] * dt / 2]
  const q = [x + a * w + b * z - c * y, y + b * w + c * x - a * z, z + c * w + a * y - b * x, w - a * x - b * y - c * z]
  const l = 1 / Math.hypot(q[0], q[1], q[2], q[3])
  return [q[0] * l, q[1] * l, q[2] * l, q[3] * l]
}

/** Every thing there is in the map as it stands now, moved or not. */
export function eachLoose(w: World, s: State, see: (kind: LooseKind, f: Frame, i: number) => void) {
  const moved = new Map(s.loose.map((l) => [l.i, l]))
  w.loose.forEach(({ kind, at, q }, i) => {
    const l = moved.get(i)
    see(kind, frameAt(l?.at ?? at, l?.q ?? q), i)
  })
}

/**
 * What is run into at speed does not topple, it bursts: whoever stands near the hit is thrown up and away from it, each his
 * own way. Nature would push them along in a heap.
 */
const BURST = { from: 6, wide: 6, on: 0.46, away: 0.34, up: 0.3, spin: 11, over: 0.55 }

function burst(l: Loose, i: number, movers: readonly Shover[], tick: number) {
  // Whoever it feels most of all who move: not the fastest, who may be a duck at the other end of the map.
  let k = 0, blow = 0, far = 1, d = [0, 0, 0], goes: V3 = [0, 0, 0]
  for (const m of movers) {
    const fast = Math.hypot(...m.v)
    if (fast <= BURST.from) continue
    // The middle of the blow lies low, at its front.
    const off = [0, 1, 2].map((n) => l.at[n] - m.f.o[n] - (m.v[n] / fast) * m.half[0] * 0.6 + (n === 1 ? 0.6 : 0))
    const away = Math.hypot(off[0], off[1], off[2]) || 1, felt = clamp(1 - away / BURST.wide) ** 0.7 * fast
    // Out of the air it comes down on them, and they fly aside: pressed into the ground they would stay where they stand.
    if (felt > k) [k, blow, far, d, goes] = [felt, fast, away, off, [m.v[0], Math.max(0, m.v[1]), m.v[2]]]
  }
  if (!k) return
  const [a, b, c, e] = [1, 2, 3, 4].map((n) => dice(i * 7 + tick + n * 31) * 2 - 1)
  // Whoever is hit himself flies as fast as what hit him, and higher.
  const full = clamp(1.6 - far / 2)
  l.v = [0, 1, 2].map((n) => goes[n] * (BURST.on + 0.55 * full) * (0.8 + 0.4 * a) * (k / blow) + (d[n] / far) * k * BURST.away +
    (n === 1 ? k * (BURST.up + 0.16 * full) * (1.3 + b) : 0)) as unknown as V3
  // Head over heels, away from the hit.
  const over = BURST.over * k
  l.w = [(d[2] / far) * over + c * BURST.spin, e * BURST.spin * 0.6, (-d[0] / far) * over + b * BURST.spin]
}

/**
 * Sets thing `i` of the map anywhere, and it wakes: luggage that comes off a roof, a letter out of the sky. Until then it may
 * wait where nobody sees it. Called every tick it is carried; `home` puts it back exactly where the map has it.
 */
export function loosen(w: World, s: State, i: number, to: { at: V3; q?: Quat; v?: V3; w?: V3 }): void {
  let l = s.loose.find((o) => o.i === i)
  if (!l) s.loose.push(l = { i, at: to.at, q: w.loose[i].q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
  Object.assign(l, { at: to.at, q: to.q ?? l.q, v: to.v ?? [0, 0, 0], w: to.w ?? [0, 0, 0], quiet: 0 })
}
export function home(s: State, i: number): void {
  s.loose = s.loose.filter((l) => l.i !== i)
}

/** Reads one into the pile. */
function put(slot: number, kind: LooseKind, at: V3, q: Quat, v: V3, w: V3, still = false) {
  const { P, R, V, W, H } = pile
  const f = frameAt(at, q)
  for (let k = 0; k < 3; k++) {
    P[slot * 3 + k] = at[k]
    V[slot * 3 + k] = still ? 0 : v[k]
    W[slot * 3 + k] = still ? 0 : w[k]
    H[slot * 3 + k] = kind.half[k]
    R[slot * 9 + k] = f.x[k]
    R[slot * 9 + 3 + k] = f.y[k]
    R[slot * 9 + 6 + k] = f.z[k]
  }
  const [a, b, c] = kind.half
  const lazy = kind.shape === 'ball' ? 0.4 * a * a : kind.shape === 'post' ? (a * a + b * b) / 3.4 : (a * a + b * b + c * c) / 4.5
  pile.light[slot] = still ? 0 : 1 / kind.mass
  pile.spins[slot] = still ? 0 : 1 / (kind.mass * lazy)
  pile.shape[slot] = shapes[kind.shape]
  pile.gives[slot] = kind.bounce
  pile.reach[slot] = farOf(kind)
  pile.knock[slot] = 0
  pile.drives[slot] = 0
}

function putShover(slot: number, m: Shover) {
  const { P, R, V, W, H } = pile
  for (let k = 0; k < 3; k++) {
    P[slot * 3 + k] = m.f.o[k]
    V[slot * 3 + k] = m.v[k]
    W[slot * 3 + k] = k === 1 ? m.turn : 0
    H[slot * 3 + k] = m.half[k]
    R[slot * 9 + k] = m.f.x[k]
    R[slot * 9 + 3 + k] = m.f.y[k]
    R[slot * 9 + 6 + k] = m.f.z[k]
  }
  pile.light[slot] = m.mass ? 1 / m.mass : 0
  pile.spins[slot] = 0
  pile.shape[slot] = shapes[m.shape]
  pile.gives[slot] = 0.1
  pile.reach[slot] = m.shape === 'ball' ? m.half[0] : Math.hypot(...m.half)
  pile.knock[slot] = 0
  pile.drives[slot] = 1
}

const sizes = new WeakMap<World, Float64Array>()
function radii(w: World): Float64Array {
  let all = sizes.get(w)
  if (!all) sizes.set(w, all = Float64Array.from(w.loose, (l) => farOf(l.kind)))
  return all
}

/** After the ride has moved: what it runs into flies, and pushes back a little. */
export function stepLoose(w: World, s: State, near: readonly Near[]): void {
  const n = w.loose.length
  if (!n) return
  const far = radii(w)
  const moved = new Map<number, Loose>()
  const awake: Loose[] = []
  for (const l of s.loose) {
    moved.set(l.i, l)
    if (l.quiet < SLEEPS && !l.held) awake.push(l)
  }
  const movers = shovers(s, near)
  const stands = near.filter(({ body }) => !body.v)

  // Who is near enough to be looked at: everything in the box round all that moves.
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], rounds: number[] = []
  const round = (at: V3, r: number) => {
    rounds.push(at[0], at[1], at[2], r + BESIDE)
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], at[k] - r)
      high[k] = Math.max(high[k], at[k] + r)
    }
  }
  for (const m of movers) round(m.f.o, 1 + Math.hypot(...m.half))
  for (const l of awake) round(l.at, 1 + far[l.i])
  let rest: number[] = []
  for (let i = 0; i < n; i++) {
    const l = moved.get(i)
    if (l && (l.held || l.quiet < SLEEPS)) continue
    const at = l?.at ?? w.loose[i].at, r = far[i]
    if (at[0] + r > low[0] && at[0] - r < high[0] && at[2] + r > low[2] && at[2] - r < high[2] && at[1] + r > low[1] && at[1] - r < high[1]) rest.push(i)
  }
  // That box is as large as the island as soon as a duck drives at its other end. Of more than a pile has room for the last ones had never been hit by anybody (2026-12-30): then only
  // those count that lie beside somebody who moves.
  if (rest.length > pile.MOST - movers.length - awake.length) rest = rest.filter((i) => {
    const at = moved.get(i)?.at ?? w.loose[i].at
    for (let k = 0; k < rounds.length; k += 4) {
      const x = at[0] - rounds[k]!, y = at[1] - rounds[k + 1]!, z = at[2] - rounds[k + 2]!, all = far[i] + rounds[k + 3]!
      if (x * x + y * y + z * z < all * all) return true
    }
    return false
  })
  // Somebody may have sent off more of them than one pile has room for: then they make several, and those of one do not feel those of another.
  const room = pile.MOST - movers.length
  for (let from = 0; from < awake.length || (!from && rest.length); from += room) heap(w, s, movers, stands, awake.slice(from, from + room), rest, moved, awake.length)
  tidy(w, s)
}

/** One pile of them for one tick. `rest`: who lies near by; whoever of them wakes is put into `s.loose`, and lies there no more. `all`: how many move in all piles. */
function heap(w: World, s: State, movers: readonly Shover[], stands: readonly Near[], mine: readonly Loose[], rest: number[], moved: Map<number, Loose>, all: number) {
  // Slots: first the movers, then what moves by itself, then what lies near by.
  pile.clear()
  const what: (Loose | null)[] = []
  let woken = 0
  const wake = (i: number): Loose => {
    let l = moved.get(i)
    if (!l) {
      const { at, q } = w.loose[i]
      l = { i, at, q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 }
      moved.set(i, l)
      s.loose.push(l)
    }
    l.quiet = 0
    woken++
    return l
  }
  let slots = 0
  movers.forEach((m) => {
    putShover(slots++, m)
    what.push(null)
  })
  const first = slots
  for (const l of mine) {
    put(slots++, w.loose[l.i].kind, l.at, l.q, l.v, l.w)
    what.push(l)
  }
  const still = slots
  const lying = rest.slice(0, Math.max(0, pile.MOST - slots))
  for (const i of lying) {
    const l = moved.get(i), { kind, at, q } = w.loose[i]
    put(slots++, kind, l?.at ?? at, l?.q ?? q, [0, 0, 0], [0, 0, 0], true)
    what.push(null)
  }
  const { P, V, W, reach, drives } = pile
  /** Quickly: may these two touch at all? */
  const apart = (a: number, b: number, skin: number) => {
    const all = reach[a] + reach[b] + skin
    return Math.abs(P[a * 3] - P[b * 3]) > all || Math.abs(P[a * 3 + 2] - P[b * 3 + 2]) > all || Math.abs(P[a * 3 + 1] - P[b * 3 + 1]) > all
  }
  // Whoever is hit wakes, and with him everybody who stands on him.
  const sleeps = new Uint8Array(slots).fill(1, still)
  const queue: number[] = []
  for (let k = 0; k < still; k++) queue.push(k)
  while (queue.length) {
    const a = queue.pop()!
    const fresh = a >= still
    // What stands in him or in his cheese has to get out, also while he stands: he had got up again right where a cone was.
    const moves = Math.hypot(V[a * 3], V[a * 3 + 1], V[a * 3 + 2]) >= 0.9 || movers[a]?.his
    if (!moves && !fresh) continue
    for (let b = still; b < slots; b++) {
      if (!sleeps[b] || apart(a, b, 0.05)) continue
      const over = fresh && P[b * 3 + 1] > P[a * 3 + 1] - 0.05
      if ((!over && !moves) || !pile.meet(a, b, true, over ? 0.05 : 0)) continue
      if (all + woken >= AWAKE) break
      const i = lying[b - still]
      rest.splice(rest.indexOf(i), 1)
      const l = wake(i)
      burst(l, i, movers, s.tick)
      put(b, w.loose[i].kind, l.at, l.q, l.v, l.w)
      what[b] = l
      sleeps[b] = 0
      queue.push(b)
    }
  }

  // What they weigh, and the air: cardboard is mostly air.
  for (let k = first; k < slots; k++) {
    if (!what[k]) continue
    const kind = w.loose[what[k]!.i].kind
    const [x, y, z] = kind.half
    const drag = Math.min(1.5, (0.035 * (x * y + y * z + x * z)) / kind.mass)
    const v = Math.hypot(V[k * 3], V[k * 3 + 1], V[k * 3 + 2])
    const less = 1 - clamp(drag * v * DT, 0, 0.5)
    for (let j = 0; j < 3; j++) V[k * 3 + j] *= less
    V[k * 3 + 1] -= G * DT
  }
  for (let a = first; a < slots; a++) {
    if (!what[a]) continue
    const l = what[a]!
    const g = groundAt(w, stands, l.at[0], l.at[1] + 0.3, l.at[2])
    if (g) pile.lands(a, g, l.at[0], l.at[2])
    const kind = w.loose[l.i].kind
    const r = Math.min(...kind.half)
    for (const t of touching(w, stands, l.at, r)) if (t.n[1] < 0.7) pile.touch(a, -1, t.at[0], t.at[1], t.at[2], t.n[0], t.n[1], t.n[2], t.deep, 0.4)
    for (let b = 0; b < slots; b++) {
      // Each pair once, the higher one first.
      if (b === a || apart(a, b, 0) || (b > a && what[b])) continue
      if (P[b * 3 + 1] > P[a * 3 + 1] && !drives[b]) pile.meet(b, a)
      else pile.meet(a, b)
    }
  }
  pile.settle(DT, () => {
    for (let k = first; k < slots; k++) {
      const l = what[k]
      if (!l) continue
      l.at = [l.at[0] + V[k * 3] * DT, l.at[1] + V[k * 3 + 1] * DT, l.at[2] + V[k * 3 + 2] * DT]
      l.q = spun(l.q, [W[k * 3], W[k * 3 + 1], W[k * 3 + 2]], DT)
    }
  })

  // Back out again, and who has come to rest.
  let loudest = 0, loud = -1
  for (let k = first; k < slots; k++) {
    const l = what[k]
    if (!l) continue
    const kind = w.loose[l.i].kind
    const size = Math.min(...kind.half)
    let v = Math.hypot(V[k * 3], V[k * 3 + 1], V[k * 3 + 2]), turn = Math.hypot(W[k * 3], W[k * 3 + 1], W[k * 3 + 2])
    const rolls = kind.shape === 'ball' ? 0.995 : 0.985
    // Nearly still, it is helped to be quite still.
    const calm = v < 0.6 && turn * size < 0.6 ? 0.78 : rolls
    for (let j = 0; j < 3; j++) {
      V[k * 3 + j] *= calm === rolls ? 1 : calm
      W[k * 3 + j] = clamp(W[k * 3 + j] * calm, -22, 22)
    }
    v *= calm
    turn *= calm
    // To the pile it is a post, with two ends as broad as each other; but nothing stands on its point.
    const up = kind.pointed ? frameAt(l.at, l.q).y : null, tips = !!up && up[1] < TIPS
    if (tips) {
      const aside = Math.hypot(up[0], up[2]), [x, z] = aside > 0.01 ? [up[0] / aside, up[2] / aside] : [1, 0]
      W[k * 3] -= z * TIPPED
      W[k * 3 + 2] += x * TIPPED
    }
    l.v = [V[k * 3], V[k * 3 + 1], V[k * 3 + 2]]
    l.w = [W[k * 3], W[k * 3 + 1], W[k * 3 + 2]]
    l.quiet = !tips && v < 0.25 && turn * size < 0.25 ? l.quiet + 1 : 0
    if (l.quiet >= SLEEPS) {
      l.v = [0, 0, 0]
      l.w = [0, 0, 0]
    }
    const hard = pile.knock[k]
    if (hard > 1.6 && hard * Math.sqrt(kind.mass) > loudest) {
      loudest = hard * Math.sqrt(kind.mass)
      loud = k
    }
  }
  movers.forEach((m, k) => m.pushed?.([V[k * 3] - m.v[0], V[k * 3 + 1] - m.v[1], V[k * 3 + 2] - m.v[2]]))
  // The loudest, and not one a tick while they clatter: who listens for something else would never hear it.
  if (loud >= 0) {
    const l = what[loud]!, power = Math.min(1, pile.knock[loud] / 18)
    const last = s.moments.filter((m) => m.kind === 'knock').at(-1)
    if (!last || s.tick - last.tick > 6 || power > last.power + 0.25) say(s, 'knock', 1, l.at, power, w.loose[l.i].kind.noise)
  }
}

/** Puts back what has lain about long enough where nobody looks, and what has fallen off the world. */
function tidy(w: World, s: State) {
  if (s.tick % 30 || !s.loose.length) return
  const me = s.fall?.him.at ?? s.ride.at
  const near = (at: V3) => Math.hypot(at[0] - me[0], at[2] - me[2]) < UNSEEN
  s.loose = s.loose.filter((l) => {
    const { kind, at } = w.loose[l.i]
    if (l.held) return true
    if (l.at[1] < -80) {
      if (kind.back) return false
      // One that nobody ever puts back stays gone.
      Object.assign(l, { at: [l.at[0], -79, l.at[2]], v: [0, 0, 0], w: [0, 0, 0], quiet: SLEEPS })
    }
    return !kind.back || l.quiet < SLEEPS || near(l.at) || near(at) || (l.quiet += 30) < kind.back * 60
  })
}
