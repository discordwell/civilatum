import { atIn, clamp, dirIn, FLOATS, turned, Sink, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { wrap } from '../../../roll/math'
import { say } from '../../ride/moments'
import { shark, waves } from '../../things/card'
import { STUFF, type Actor, type Site, type State } from '../../types'
import { LANE, LANES, PLATE } from './lanes'
import { board, down, PAPER, pen, SEA, stroke } from './paper'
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
  /** 0 only its fin shows, 1 all of it, -1 nothing. */
  up: number
  /** Its bite: seconds since its mouth opened, 0 for shut. */
  bite: number
  /** Seconds until it is hungry again. */
  full: number
  /** It has begun to come for him. */
  near: boolean
  /** Which way it goes when nobody is there. */
  way: 1 | -1
}

/** How high the cloth is at a point, over the plate, `t` seconds on. `car` lies in it and pushes it up all round. */
export function wave(u: number, w: number, t: number, p: Pool, car: readonly [u: number, w: number] | null): number {
  // It is held down at its hem.
  const hem = clamp(Math.min(u - p.from, p.to - u) / 4) * clamp((LANE.half - Math.abs(w)) / 1.2 + 0.2)
  const y = 0.34 + 0.17 * Math.sin(u * 0.42 - t * 2.3 + Math.sin(w * 0.23) * 1.4) + 0.12 * Math.sin(w * 0.51 + u * 0.19 + t * 1.7) + 0.05 * Math.sin(u * 1.3 + t * 3.1)
  let [here, up] = [1, 0]
  if (car) {
    // Under it the cloth lies flat, or it would sink in it up to its lights; round it there is a low wall.
    const d = Math.hypot((u - car[0]) / 1.3, w - car[1])
    here = 1 - Math.exp(-((d / 3.3) ** 4))
    up = 0.36 * Math.exp(-((d - 4.1) ** 2) / 1.3)
  }
  return Math.max(0.05, (y * here + up) * hem)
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
  // Where one drives in, to be read from the wheel; and once more for whoever is half way.
  for (const [u, w] of [[p.from + 7, 6.2], [p.from + 41, -5.4]] as const)
    pen(s, down({ ...flat, o: [u, 0.06, w] }), 'WATER', { high: 2.7, colour: PAPER, fat: 0.6, seed: 4, long: 1.9 })
  // Little waves with a white pen.
  const f = down({ ...flat, o: [0, 0.03, 0] })
  for (let k = 0; k < 26; k++) {
    const [a, b] = [Math.sin(k * 12.9) * 43758.5, Math.sin(k * 78.2) * 12345.6]
    const [u, w] = [p.from + 4 + (a - Math.floor(a)) * (p.to - p.from - 8), ((b - Math.floor(b)) - 0.5) * 2 * (LANE.half - 2)]
    if (Math.abs(u - p.from - 7) < 5 || Math.abs(u - p.from - 41) < 5) continue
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

// ---- waves of cardboard along both sides, pushed to and fro by nobody

const crests = new Sink()
function drawWaves(sink: Sink, p: Pool, s: State): void {
  if (!crests.n) waves.draw(crests)
  const l = LANES[p.lane]!, t = s.tick * DT
  for (const side of [-1, 1]) for (let row = 0; row < 2; row++) for (let u = p.from + 5; u < p.to - 3; u += 8.2) {
    const slip = Math.sin(t * 1.5 + row * Math.PI + side) * 0.9, y = -0.75 - row * 0.1 + Math.sin(t * 1.5 + row * Math.PI + side + 1.3) * 0.2
    const at = l.at(u + slip + row * 3, side * (LANE.half - 0.7 - row * 0.75), y)
    stampAbove(sink, crests, turned(at, l.yaw + side * (Math.PI / 2), Math.sin(t * 1.1 + u) * 0.03))
  }
}

/** Set down in a frame, of painted paper; what would be under the plate is not there. */
export function stampAbove(sink: Sink, part: Sink, f: Frame): void {
  sink.room(part.n / FLOATS)
  const d = part.data
  for (let i = 0; i < part.n; i += FLOATS) {
    const p = atIn(f, [d[i]!, d[i + 1]!, d[i + 2]!])
    const n = dirIn(f, [d[i + 3]!, d[i + 4]!, d[i + 5]!])
    sink.corner(p[0], Math.max(PLATE.top + 0.02, p[1]), p[2], n[0], n[1], n[2], [d[i + 6]!, d[i + 7]!, d[i + 8]!], d[i + 9] === STUFF.flat ? STUFF.flat : STUFF.paper)
  }
}

// ---- the shark

const fish = new Sink()
/** The shark with its name on both sides, standing on its stick. */
export function fishOf(): Sink {
  if (!fish.n) {
    shark.draw(fish)
    for (const side of [1, -1]) pen(fish, turned([-0.42, 1.36, side * 0.11], side > 0 ? 0 : Math.PI), 'SHARK', { high: 0.42, wide: 1.5, seed: side + 5, fat: 0.62 })
  }
  return fish
}
function drawShark(sink: Sink, me: Shark, p: Pool, s: State): void {
  const l = LANES[p.lane]!, t = s.tick * DT
  // Only its fin is out of the water, until it comes.
  const y = -1.7 + (me.up > 0 ? 1.75 : 1.6) * me.up + Math.sin(t * 3.4) * 0.06
  const bite = me.bite ? Math.sin(clamp(me.bite / 0.36) * Math.PI) : 0
  stampAbove(sink, fishOf(), turned(l.at(me.u, me.w, y + bite * 0.5), l.yaw + me.yaw, Math.sin(t * 5) * 0.08, 0.1 * Math.sin(t * 2.7) - bite * 0.55 + Math.max(0, me.up) * 0.1))
}

export const sharkId = (lane: number): string => `shark.${lane}`

/** The cloth and who lives in it. `prey`: how long he has been in the water, or null. */
export const poolActor = (p: Pool, prey: (s: State) => number, bitten: (s: State) => void): Actor<Shark> => ({
  id: sharkId(p.lane), at: LANES[p.lane]!.at((p.from + p.to) / 2, 0), wakes: 400, seen: 400,
  begin: () => ({ u: p.from + 14, w: 9, yaw: 0, v: 3, up: 0, bite: 0, full: 0, near: false, way: 1 }),
  step(me, s) {
    const l = LANES[p.lane]!
    const wet = prey(s)
    const [hu, hw] = l.uw(s.ride.at)
    let [tu, tw, fast] = [0, 0, 3]
    if (me.bite) me.bite = me.bite + DT > 0.36 ? 0 : me.bite + DT
    me.full = Math.max(0, me.full - DT)
    const heading = wrap(s.ride.yaw - l.yaw)
    const [ca, sa] = [Math.cos(heading), Math.sin(heading)]
    const hunts = wet > 0.1 && me.full === 0
    if (hunts && !me.near) {
      // It comes from ahead, where he can see it. If it was anywhere else it dives and is there.
      const ahead = (me.u - hu) * ca - (me.w - hw) * sa
      me.near = true
      if (ahead < 14 || ahead > 34) {
        me.u = clamp(hu + ca * 27, p.from + 2, p.to - 2)
        me.w = clamp(hw - sa * 27 + (hw > 0 ? -6 : 6), -LANE.half + 2, LANE.half - 2)
        me.yaw = wrap(heading + Math.PI)
        me.up = -1
      }
    }
    if (!wet) me.near = false
    if (hunts) {
      // Along his right side, where the eye is.
      tu = hu - ca * 0.4 + sa * 3.1
      tw = hw + sa * 0.4 + ca * 3.1
      fast = 12
    } else {
      if (me.u > p.to - 7) me.way = -1
      if (me.u < p.from + 7) me.way = 1
      tu = me.u + me.way * 8
      tw = Math.sin(s.tick * DT * 0.5) * 9
    }
    const d = Math.hypot(tu - me.u, tw - me.w)
    const want = Math.atan2(-(tw - me.w), tu - me.u)
    me.yaw = wrap(me.yaw + clamp(wrap(want - me.yaw), -7 * DT, 7 * DT))
    me.v += (Math.min(fast, hunts ? d * 4 + 5 : fast) - me.v) * 0.14
    me.u = clamp(me.u + Math.cos(me.yaw) * me.v * DT, p.from + 1.5, p.to - 1.5)
    me.w = clamp(me.w - Math.sin(me.yaw) * me.v * DT, -LANE.half + 1.5, LANE.half - 1.5)
    const close = hunts && d < 8
    me.up += ((close || me.bite ? 1 : me.full > 1.4 ? -1 : 0) - me.up) * (close ? 0.12 : 0.07)
    if (hunts && wet > 1.1 && d < 2.6) {
      me.bite = DT
      me.up = 1
      me.full = 2.3
      me.near = false
      me.yaw = wrap(heading + Math.PI / 2 + 0.5)
      say(s, 'nom', 4, l.at(me.u, me.w, 1), 1)
      bitten(s)
    }
  },
  draw(me, sink, s) {
    drawCloth(sink, p, s)
    drawWaves(sink, p, s)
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
/** Where something that floats lies: on the cloth if there is one, or else on the plate. */
export function floats(pools: readonly Pool[], at: V3, tick: number): number {
  for (const p of pools) {
    const l = LANES[p.lane]!, [u, w] = l.uw(at)
    if (u > p.from && u < p.to && Math.abs(w) < LANE.half) return PLATE.top + wave(u, w, tick / 60, p, null)
  }
  return PLATE.top
}
