// One picture of the run: everything that moves, put into one list of triangles for the stage.
import { FLOATS, Sink, clamp, hex, stamp, turned } from '../deadwatch/ending/mesh'
import { drawBits, moveBits, newBits } from './bits'
import type { Bits } from './bits'
import { follow, newCam, sunOf } from './camera'
import type { Cam } from './camera'
import { cubePart, wheelPart } from './cheese'
import { CATCHES, CONES } from './course'
import { GOAL, RIVER, onWay } from './way'
import { alongArcs } from './fall'
import { PARKED, makeGround, parked } from './ground'
import { greenThing, makeHeap } from './heap'
import { drawMouse } from './mouse'
import { between, loose, nowOf, pose } from './pose'
import type { Loose, Now } from './pose'
import { coneAt, duck, flag, mattress, ox, wagon } from './shapes'
import type { Shot } from './stage'
import { has } from './state'
import { TICK } from './tuning'
import type { RollState } from './types'

export interface Scene {
  cam: Cam
  loose: Loose
  bits: Bits
  before: Now
  sink: Sink
  time: number
  /** Which of PROPS stand still in this picture. */
  idle: number[]
}

export const newScene = (s: RollState): Scene => ({ cam: newCam(s), loose: loose(), bits: newBits(), before: nowOf(s),
  sink: new Sink(), time: 0, idle: [] })

const conePart = (() => {
  let it: Sink | null = null
  return (): Sink => {
    if (!it) coneAt((it = new Sink()), turned([0, 0, 0], 0), 1.25)
    return it
  }
})()

const recent = (s: RollState, kind: string): number => {
  let t = Infinity
  for (const e of s.events) if (e.kind === kind) t = Math.min(t, (s.t - e.t) * TICK)
  return t
}
/** A thing that was hit springs back. */
const spring = (t: number): number => (t < 1.2 ? Math.exp(-t * 5) * Math.cos(t * 26) : 0)

/** Something that stands still until it is hit: how to draw it, squashed by so much, and how much that is now. */
interface Prop {
  draw(k: Sink, squash: number): void
  squash(s: RollState): number
}
const w = onWay((RIVER.from + 1.5 + RIVER.to - 0.4) / 2)
const PROPS: readonly Prop[] = [
  { draw: (k, q) => wagon(k, turned([w.x, w.y - 1.18, w.z], Math.atan2(w.tx, w.tz)), q),
    squash: (s) => 0.9 * spring(recent(s, 'boing')) },
  { draw: parked, squash: (s) => (Math.hypot(PARKED.x - s.x, PARKED.z - s.z) < 2 && s.y > PARKED.y + 1 &&
    s.mode === 'roll' ? 0.6 : 0) },
  // The silly things under the lanes.
  ...CATCHES.map((c, i): Prop => ({
    draw(k, q) {
      const f = turned([c.thing.x, c.thing.y - 0.25, c.thing.z], Math.atan2(c.thing.x, c.thing.z) +
        (i === 1 ? 0.9 : 0.2))
      if (i === 1) ox(k, f, q)
      else if (i === 2 || i === 4) duck(k, f, q)
      else mattress(k, f, q)
    },
    squash: (s) => (s.fall?.bouncer === i && (s.t - s.fall.t) * TICK > s.fall.mouse[1]!.t1 - 0.03 ? spring(Math.max(0,
      (s.t - s.fall.t) * TICK - s.fall.mouse[1]!.t1)) : 0),
  })),
]

/** Everything that never moves, and each prop as it stands. Building them takes a moment, so they are built once. */
let still: { always: Sink[]; props: Sink[] } | null = null
export const stillParts = (): { always: Sink[]; props: Sink[] } =>
  (still ??= { always: [...makeHeap(), makeGround()], props: PROPS.map((p) => {
    const k = new Sink()
    p.draw(k, 0)
    return k
  }) })

function things(q: Scene, s: RollState): void {
  const k = q.sink
  CONES.forEach((c, i) => {
    const it = s.cones[i]!
    if (Math.hypot(c.x - s.x, c.z - s.z) > 60) return
    if (!it.t) return stamp(k, conePart(), turned([c.x, c.y, c.z], i))
    // It flies, bounces once and lies there.
    const u = (s.t - it.t) * TICK
    const go = Math.min(u, 0.9) * 3.4
    const y = u < 0.55 ? 4.4 * u - 8 * u * u : u < 0.9 ? 1.4 * (u - 0.55) - 4 * (u - 0.55) ** 2 : 0
    const over = clamp(u * 4) * 1.55 + (u < 0.9 ? Math.sin(u * 16) * 0.5 : 0)
    stamp(k, conePart(), turned([c.x + Math.sin(it.yaw) * go, c.y + Math.max(0, y) + 0.16 * clamp(u * 4),
      c.z - Math.cos(it.yaw) * go],
      Math.atan2(Math.sin(it.yaw), -Math.cos(it.yaw)), over))
  })
  q.idle.length = 0
  PROPS.forEach((p, i) => {
    const squash = p.squash(s)
    if (squash === 0) q.idle.push(i)
    else p.draw(k, squash)
  })
  // The smaller green flag, and the big one.
  const g = onWay(GOAL + 2.6, -2.2)
  flag(k, turned([g.x, g.y, g.z], Math.atan2(-g.tz, g.tx) - 0.5), 4.2, 2.5, hex(0x1fbf4a), q.time)
  greenThing(k, q.time * 0.6)
}

/** `u` is how far between the last tick and the next. */
export function compose(q: Scene, s: RollState, u: number, dt: number, aspect: number): Shot {
  q.time += dt
  const now = between(q.before, nowOf(s), u)
  const d = pose(s, now, q.loose, dt)
  const k = q.sink
  k.clear()
  stamp(k, has(s, 'cube') ? cubePart() : wheelPart(), d.wheel)
  if (d.mouse) drawMouse(k, d.mouse)
  things(q, s)
  moveBits(q.bits, s, dt)
  drawBits(k, q.bits)
  follow(q.cam, s, d.heart, dt, aspect)
  const c = q.cam
  const f = s.fall
  const under = f ? alongArcs(f.mouse, (s.t - f.t) * TICK) : now
  const high = s.mode === 'air' || f ? 1 : 0
  return { eye: c.eye, at: c.at, roll: c.roll, fov: c.fov, time: q.time, sun: sunOf(c),
    focus: [c.x + Math.sin(c.yaw) * 7, c.y, c.z - Math.cos(c.yaw) * 7],
    spot: [under.x, under.y, under.z, 0.62 + 0.1 * high], dark: high ? 0.95 : 0.55 }
}
export const triangles = (q: Scene): number => q.sink.n / FLOATS / 3
