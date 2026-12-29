import { atIn, clamp, FLOATS, turned, Sink, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { wrap } from '../../../roll/math'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { LANE, LANES, PLATE } from './lanes'
import { behind, board, down, front, KRAFT, PAPER, pen, SEA, sheet, stroke, tape, type Outline, type Point } from './paper'
import type { Pool } from './plan'

// WATER is a blue cloth that somebody shakes, and a bridge of cardboard over it. Whoever drives into it holds his breath.
// In it lives a shark: two sheets of cardboard on a stick. Its idea is that it is a shark.

export const BRIDGE = { wide: 5, high: 0.4 } as const
const DT = 1 / 60

export interface Shark {
  /** Where it is in its lane, which way it swims, how fast. */
  u: number
  w: number
  yaw: number
  v: number
  /** 0 only its fin shows, 1 all of it. */
  up: number
  /** Its bite: seconds since its mouth opened, 0 for shut. */
  bite: number
  /** Seconds until it is hungry again. */
  full: number
  /** Which way it goes when nobody is there. */
  way: 1 | -1
}

/** How high the cloth is at a point, over the plate, `t` seconds on. `car` lies in it and pushes it up all round. */
export function wave(u: number, w: number, t: number, p: Pool, car: readonly [u: number, w: number] | null): number {
  // It is held down at its hem.
  const hem = clamp(Math.min(u - p.from, p.to - u) / 4) * clamp((LANE.half - Math.abs(w)) / 1.2 + 0.2)
  const y = 0.34 + 0.17 * Math.sin(u * 0.42 - t * 2.3 + Math.sin(w * 0.23) * 1.4) + 0.12 * Math.sin(w * 0.51 + u * 0.19 + t * 1.7) + 0.05 * Math.sin(u * 1.3 + t * 3.1)
  let up = 0
  if (car) {
    const d = Math.hypot((u - car[0]) / 1.35, w - car[1])
    up = 0.62 * Math.exp(-((d - 3.1) ** 2) / 1.6) - 0.3 * Math.exp(-(d * d) / 3)
  }
  return Math.max(0.05, (y + up) * hem)
}

const cloths = new Map<string, Sink>()
/** The cloth lying flat, in the axes of its lane: u along x, w along z. Drawn once, and bent anew in every picture. */
function cloth(p: Pool): Sink {
  const name = `${p.from} ${p.to}`
  let s = cloths.get(name)
  if (s) return s
  cloths.set(name, (s = new Sink()))
  const STEP = 1.75
  const [m, n] = [Math.round((p.to - p.from) / STEP), Math.round((2 * LANE.half) / STEP)]
  const at = (i: number, j: number): V3 => [p.from + (i / m) * (p.to - p.from), 0, -LANE.half + (j / n) * 2 * LANE.half]
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const edge = i === 0 || i === m - 1
    s.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), [0, 1, 0], edge ? PAPER : SEA, STUFF.cloth)
  }
  const flat = turned([0, 0, 0], 0)
  pen(s, down({ ...flat, o: [(p.from + p.to) / 2 - 3, 0.05, 0] }), 'WATER', { high: 9, colour: PAPER, fat: 0.55, seed: 4 })
  // Little waves with a white pen.
  const f = down({ ...flat, o: [0, 0.03, 0] })
  for (let k = 0; k < 26; k++) {
    const [a, b] = [Math.sin(k * 12.9) * 43758.5, Math.sin(k * 78.2) * 12345.6]
    const [u, w] = [p.from + 4 + (a - Math.floor(a)) * (p.to - p.from - 8), ((b - Math.floor(b)) - 0.5) * 2 * (LANE.half - 2)]
    if (Math.abs(u - (p.from + p.to) / 2 + 3) < 6.5) continue
    stroke(s, f, [[w - 1.1, u], [w - 0.7, u + 0.35], [w - 0.2, u], [w + 0.3, u + 0.35], [w + 0.8, u], [w + 1.1, u + 0.25]], 0.08, PAPER)
  }
  return s
}

/** Its own axes: u along x, w along z, whatever way the lane goes. */
const inLane = (n: number): Frame => {
  const l = LANES[n]!
  const o = l.at(0, 0)
  return { ...turned(o, l.yaw), o }
}

function drawCloth(sink: Sink, p: Pool, s: State): void {
  const part = cloth(p)
  const f = inLane(p.lane)
  const t = s.tick * DT
  const [cu, cw] = LANES[p.lane]!.uw(s.ride.at)
  const inside = cu > p.from - 5 && cu < p.to + 5 && Math.abs(cw) < LANE.half + 4 && s.ride.at[1] < PLATE.top + 1.2
  const car: [number, number] | null = inside ? [cu, cw] : null
  sink.room(part.n / FLOATS)
  const [d, q] = [part.data, sink.data]
  let k = sink.n
  for (let i = 0; i < part.n; i += FLOATS) {
    const u = d[i]!, w = d[i + 2]!
    const y = wave(u, w, t, p, car)
    const nx = y - wave(u + 0.4, w, t, p, car), nz = y - wave(u, w + 0.4, t, p, car)
    const l = 1 / Math.hypot(nx, 0.4, nz)
    q[k++] = f.o[0] + f.x[0] * u + f.z[0] * w
    q[k++] = f.o[1] + y + d[i + 1]!
    q[k++] = f.o[2] + f.x[2] * u + f.z[2] * w
    q[k++] = (f.x[0] * nx + f.z[0] * nz) * l
    q[k++] = 0.4 * l
    q[k++] = (f.x[2] * nx + f.z[2] * nz) * l
    for (let c = 6; c < FLOATS; c++) q[k++] = d[i + c]!
  }
  sink.n = k
}

// ---- the shark

const BODY: Outline = [[-2.2, 0.55], [-2.7, -0.35], [-1.6, 0.1], [-0.4, -0.35], [0.7, -0.35], [1.3, -0.15], [1.05, 0.12], [2.3, 0.3], [2.1, 0.85], [1.2, 1.2], [0.5, 1.32], [0.1, 2.35], [-0.65, 1.22], [-1.5, 0.95], [-2.75, 1.9]]
const teeth: readonly Point[] = [[0.75, -0.02], [0.95, 0.3], [1.15, 0.05], [1.35, 0.36], [1.55, 0.12], [1.75, 0.4], [1.95, 0.2], [2.12, 0.42]]
const parts = new Map<string, Sink>()
/** One of its two sides, seen from its right (1) or its left (-1): it swims along x. */
function half(side: 1 | -1): Sink {
  const name = `${side}`
  let s = parts.get(name)
  if (s) return s
  parts.set(name, (s = new Sink()))
  // The front of a sheet that looks to its right has its nose on the right.
  const f: Frame = turned([0, 0, side * 0.12], -Math.PI / 2)
  sheet(s, f, BODY, 0.12, KRAFT, KRAFT)
  const g = side > 0 ? front(f, 0, 0, 0.12) : behind(f, 0, 0, 0.12)
  const x = side > 0 ? 1 : -1
  pen(s, { ...g, o: atIn(g, [x * -0.35, 0.55, 0]) }, 'SHARK', { high: 0.62, wide: 2.3, seed: side + 5, fat: 0.6 })
  stroke(s, g, teeth.map(([a, b]): Point => [x * a, b]), 0.045)
  stroke(s, g, [[x * 1.45, 0.78], [x * 1.6, 0.66], [x * 1.45, 0.62], [x * 1.42, 0.76]], 0.06)
  stroke(s, g, [[x * 1.2, 0.98], [x * 1.72, 0.84]], 0.05)
  tape(s, g, x * -1.7, 0.6, 0.9, 0.24, 0.5)
  return s
}

function drawShark(sink: Sink, me: Shark, p: Pool, s: State): void {
  const l = LANES[p.lane]!
  const t = s.tick * DT
  const y = -1.05 + me.up * 1.15 + Math.sin(t * 3.4) * 0.07
  const bite = me.bite ? Math.sin(clamp(me.bite / 0.36) * Math.PI) : 0
  const f = turned(l.at(me.u, me.w, y), l.yaw + me.yaw, Math.sin(t * 5) * 0.07, 0.12 * Math.sin(t * 2.7) + bite * 0.5 + me.up * 0.06)
  for (const side of [1, -1] as const) {
    const part = half(side)
    sink.room(part.n / FLOATS)
    for (let i = 0; i < part.n; i += FLOATS) {
      const d = part.data
      const p3 = atIn(f, [d[i]!, d[i + 1]!, d[i + 2]!])
      const n: V3 = [d[i + 3]!, d[i + 4]!, d[i + 5]!]
      const m = [0, 1, 2].map((k) => f.x[k]! * n[0] + f.y[k]! * n[1] + f.z[k]! * n[2])
      // What would be under the plate is not there.
      sink.corner(p3[0], Math.max(PLATE.top + 0.02, p3[1]), p3[2], m[0]!, m[1]!, m[2]!, [d[i + 6]!, d[i + 7]!, d[i + 8]!], d[i + 9]!)
    }
  }
}

export const sharkId = (lane: number): string => `shark.${lane}`

/** The cloth and who lives in it. `prey`: how long he has been in the water, or null. */
export const poolActor = (p: Pool, prey: (s: State) => number, bitten: (s: State) => void): Actor<Shark> => ({
  id: sharkId(p.lane), at: LANES[p.lane]!.at((p.from + p.to) / 2, 0), wakes: 400, seen: 400,
  begin: () => ({ u: p.from + 14, w: 9, yaw: 0, v: 3, up: 0, bite: 0, full: 0, way: 1 }),
  step(me, s) {
    const l = LANES[p.lane]!
    const wet = prey(s)
    const [hu, hw] = l.uw(s.ride.at)
    let [tu, tw, fast] = [0, 0, 3]
    if (me.bite) me.bite = me.bite + DT > 0.36 ? 0 : me.bite + DT
    me.full = Math.max(0, me.full - DT)
    const hunts = wet > 0.5 && me.full === 0
    if (hunts) {
      // From behind, as a shark does.
      const heading = wrap(s.ride.yaw - l.yaw)
      tu = hu - Math.cos(heading) * 4.2
      tw = hw + Math.sin(heading) * 4.2
      fast = Math.hypot(tu - me.u, tw - me.w) > 13 ? 26 : 8 + 8 * clamp(wet - 0.4)
    } else {
      if (me.u > p.to - 7) me.way = -1
      if (me.u < p.from + 7) me.way = 1
      tu = me.u + me.way * 8
      tw = Math.sin(s.tick * DT * 0.5) * 9
    }
    const d = Math.hypot(tu - me.u, tw - me.w)
    const want = Math.atan2(-(tw - me.w), tu - me.u)
    me.yaw = wrap(me.yaw + clamp(wrap(want - me.yaw), -5 * DT, 5 * DT))
    me.v += (Math.min(fast, hunts ? d * 4 + 3 : fast) - me.v) * 0.14
    me.u = clamp(me.u + Math.cos(me.yaw) * me.v * DT, p.from + 1.5, p.to - 1.5)
    me.w = clamp(me.w - Math.sin(me.yaw) * me.v * DT, -LANE.half + 1.5, LANE.half - 1.5)
    const near = hunts && d < 9
    me.up += ((near ? 1 : 0) - me.up) * (near ? 0.09 : 0.05)
    if (hunts && wet > 1.2 && d < 2.6) {
      me.bite = DT
      me.up = 1
      me.full = 2.1
      say(s, 'nom', 4, l.at(me.u, me.w, 1), 1)
      bitten(s)
    }
  },
  draw(me, sink, s) {
    drawCloth(sink, p, s)
    drawShark(sink, me, p, s)
  },
})

/** The bridge: four sheets in a zigzag, with a slope at each end. One stays dry on it. */
export function bridge(site: Site, p: Pool): void {
  const l = LANES[p.lane]!
  const h = BRIDGE.high, half_ = BRIDGE.wide / 2
  site.draw((s) => {
    const ps: [number, number][] = [[p.bridge[0]![0] - 2.6, p.bridge[0]![1]], ...p.bridge.map(([u, w]): [number, number] => [u, w]), [p.bridge.at(-1)![0] + 2.6, p.bridge.at(-1)![1]]]
    const high = (i: number) => (i === 0 || i === ps.length - 1 ? 0.02 : h)
    // Its edges are folded down, so that one gets on from the side as well.
    const fold = 1.1
    for (let i = 1; i < ps.length; i++) {
      const [[a, b], [c, d]] = [ps[i - 1]!, ps[i]!]
      const [y0, y1] = [high(i - 1), high(i)]
      const slope = (w: number, k: number) => [l.at(a, b + w, y0), l.at(c, d + w, y1), l.at(c, d + w + k * fold, 0.01), l.at(a, b + w + k * fold, 0.01)] as const
      // Cut square across the lane, so that one sheet meets the next.
      s.quad(l.at(a, b - half_, y0), l.at(a, b + half_, y0), l.at(c, d + half_, y1), l.at(c, d - half_, y1), [0, 1, 0], board(i), STUFF.card)
      for (const k of [-1, 1]) {
        const n = 1 / Math.hypot(h, fold)
        s.quad(...slope(k * half_, k), [0, fold * n, k * (l.n === 1 ? -1 : 1) * h * n], board(i + 3), STUFF.card)
      }
    }
  }, { solid: true, floor: 'card' })
  site.draw((s) => {
    const f = { ...turned(l.at(p.bridge[0]![0] + 5.2, p.bridge[0]![1] + 4.2, h + 0.01), l.yaw - 0.67) }
    pen(s, down(f), 'BRIDGE', { high: 1.6, seed: 6 })
  })
}

/** On the bridge, that is: not in the water. */
export function overBridge(p: Pool, u: number, w: number, less = 0): boolean {
  const ps = p.bridge
  for (let i = 1; i < ps.length; i++) {
    const [[a, b], [c, d]] = [ps[i - 1]!, ps[i]!]
    if (u < a || u > c) continue
    if (Math.abs(w - (b + ((d - b) * (u - a)) / (c - a))) < BRIDGE.wide / 2 + less) return true
  }
  return false
}
