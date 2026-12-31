import { finaleOf } from '../../isle/finale/state'
import { add, cross, FLOATS, lerp as mix, mix3, mul, type Sink } from '../../../deadwatch/ending/mesh'
import { lineOf, onLine, type Line } from '../../ride/rails'
import { say } from '../../ride'
import type { Actor, Body, Eye, Lens, Rail, Site, State, V3, Wheel } from '../../types'
import { gateOf, TOP } from './gate'
import { banked, HALF, paper, sheet, thick, till, words } from './receipt'
import { bear, bearing } from './shape'

// The way down. Off the edge of the button he falls onto the rim of the basket, rolls round it like a coin, and is thrown off on
// the wrong side like everything else, onto a till roll. It goes over the edge, and he rides on the paper that it lays.

const deg = Math.PI / 180
const DT = 1 / 60, G = 14.5

const RIM = { r: 22.1, y: 46.42, from: 262, to: 710 }
/** Where the paper lies: over the terrace's edge, between the trestles, through the folder's eye, over the ring road, and onto the
 * plate. The last height is the land's (build). */
export const WAY: readonly V3[] = [[0.6, 40.06, 24], [4.6, 40.06, 25.7], [9, 40.06, 27.5], [14.2, 39.95, 29.7], [19, 38.5, 32], [25.5, 33.8, 40.5], [26.5, 28, 51.5],
  [21, 23.6, 63], [12, 20.8, 72.4], [8.1, 19.9, 79.5], [7.2, 18.8, 88], [10, 17.8, 99], [15.2, 17.4, 110], [18, 15.8, 121], [17.6, 15.9, 132], [19.4, 14.3, 145],
  [24, 14, 157], [27.6, 11.6, 170], [27.6, 8.1, 187], [26, 4, 204]]

/** Up the mountain, on the terrace behind the ramp to the view, and up to the till roll from behind. */
const TOUR: readonly V3[] = [[-4, 7, 111], [7, 7, 97], [21, 8, 85], [34, 10.5, 76], [47, 13, 65], [56, 15, 52], [61, 17, 39], [64.5, 19, 25], [65, 21, 12], [62.5, 23, 0], [58, 25, -12], [52, 26.5, -22],
  [45, 28, -30], [36, 29.5, -36], [28, 31, -40], [19, 32, -42.5], [10, 33, -43], [2, 34.5, -42], [-6, 36, -40], [-13, 37, -36], [-18.5, 38.2, -30], [-21.5, 40, -23], [-24, 40, -13], [-25.2, 40, -3],
  [-24.6, 40, 6], [-21, 40, 15], [-16, 40, 22], [-12, 40, 29], [-7, 40, 28.5], [-1.5, 40, 24.6], [3, 40, 25]]

export type Phase = 'rests' | 'fall' | 'rim' | 'hop' | 'paper' | 'laid'
export interface Down {
  phase: Phase
  tick: number
  /** In the air: from where, how fast, and for how many seconds. */
  from: V3
  v: V3
  long: number
  /** The roll: how far along its paper it is, how fast, and how far it has turned. */
  along: number
  speed: number
  turn: number
  /** The first tick at which nothing goes on any more. */
  done: number
  /** The tick at which he is at the wall of forty, for whoever wants to look back. */
  home: number
  /** Up from the paper: how high, and how fast. */
  hop: [y: number, vy: number]
  now: number
  text: readonly string[]
}
export const DOWN = 'heap.down'
export const downOf = (s: State): Down | undefined => s.cast[DOWN] as Down | undefined

const rimAt = (b: number): V3 => {
  // Over the planks of the ramp, which lie across it.
  const a = ((b % 360) + 360) % 360
  const up = Math.max(0, Math.min(1, (a - 308) / 6, (338 - a) / 6))
  return bear(b, RIM.r, RIM.y + 0.95 * up * up * (3 - 2 * up))
}

/** Sets it all down, and gives back the line of the paper. */
export function down(site: Site): Rail {
  const bs = Array.from({ length: Math.ceil((RIM.to - RIM.from) / 6) + 1 }, (_, i) => Math.min(RIM.to, RIM.from + i * 6))
  const rim: Rail = { id: 'heap.rim', kind: 'slide', floor: 'metal', reach: 0, push: 17, keen: 0.35, points: bs.map(rimAt),
    ups: bs.map((b) => [-Math.sin(b * deg) * 0.42, 0.9, -Math.cos(b * deg) * 0.42]) }
  const points = WAY.map((p, i): V3 => (i === WAY.length - 1 ? [p[0], site.land(p[0], p[2]) + 0.06, p[2]] : p))
  const receipt: Rail = { id: 'heap.receipt', kind: 'slide', floor: 'paper', reach: 0, points, ups: banked(points), wide: 2.2 }
  site.rail(rim)
  site.rail(receipt)
  site.actor(actor(lineOf(rim), lineOf(receipt)))
  const line = lineOf(receipt)
  for (const l of lenses(line)) site.lens(l)
  // The autopilot's way: up the wide way, once round to the view, and home on the paper.
  const paper_ = Array.from({ length: Math.floor((line.long - RESTS) / 9) }, (_, i) => onLine(line, RESTS + i * 9).at)
  site.way({ id: 'tour', speed: 8, points: [[0, 6, 118], ...TOUR, ...paper_, onLine(line, line.long).at] })
  return receipt
}

/** From one place to another through the air, in so many seconds. */
const throws = (from: V3, to: V3, long: number): V3 => [(to[0] - from[0]) / long, (to[1] - from[1]) / long + (G * long) / 2, (to[2] - from[2]) / long]
const flying = (me: Down, t: number): V3 => [me.from[0] + me.v[0] * t, me.from[1] + me.v[1] * t - (G * t * t) / 2, me.from[2] + me.v[2] * t]

/** The roll stands so far along its paper at rest; and his wheel touches it from so far behind. */
const RESTS = 9.4, BACK = 3.7

/** Where the paper goes through the folder, in metres along it. */
function folderAt(receipt: Line): number {
  let d = 0
  while (d < receipt.long && onLine(receipt, d).at[2] < 79) d++
  return d
}

function actor(rim: Line, receipt: Line): Actor<Down> {
  let drawn: { text: string; made: ReturnType<typeof paper> } | null = null
  const begin = (): Down => ({ phase: 'rests', tick: 0, from: [0, 0, 0], v: [0, 0, 0], long: 1, along: RESTS, speed: 0, turn: 0, done: 0, home: 0, hop: [0, 0], now: 0, text: [] })
  const go = (me: Down, s: State, phase: Phase): void => void Object.assign(me, { phase, tick: s.tick })

  /** He leaves the one line and flies to the next. */
  function leap(me: Down, s: State, phase: Phase, to: V3, long: number): void {
    s.fall = s.rail = null
    s.held = DOWN
    Object.assign(me, { from: s.ride.at, v: throws(s.ride.at, to, long), long })
    go(me, s, phase)
  }
  function fly(me: Down, s: State): boolean {
    const r = s.ride as Wheel
    const t = (s.tick - me.tick) * DT
    r.at = flying(me, Math.min(t, me.long))
    r.yaw = Math.atan2(-me.v[2], me.v[0])
    r.vy = me.v[1] - G * t
    r.air++
    r.lean *= 0.94
    r.leanV = 0
    r.up = [0, 1, 0]
    r.turn += 6 * DT
    return t >= me.long
  }
  function mounts(s: State, rail: string, along: number, v: number): void {
    const r = s.ride as Wheel
    s.held = null
    s.rail = { id: rail, along, v, back: false, since: s.tick, off: [0, 0, 0], aside: 0 }
    Object.assign(r, { air: 0, vy: 0, crouch: 0 })
  }
  /** The roll gets a push, and goes. */
  function kick(me: Down, s: State, hard: number): void {
    me.text = words(s)
    me.speed = Math.max(3, hard * 0.8)
    go(me, s, 'paper')
    say(s, 'boomp', 4, s.ride.at, Math.min(1, hard / 12))
  }

  function step(me: Down, s: State): void {
    me.now = s.tick
    if (s.ride.kind !== 'wheel') return
    const r = s.ride
    const [x, y, z] = r.at
    if (me.phase === 'rests' || me.phase === 'laid') {
      // Off the edge of the button.
      // (Up here, that is: at the stunt park one is thrown as high as this too.)
      const off = Math.hypot(x - TOP[0], z - TOP[2])
      if (!s.held && !finaleOf(s)?.phase && y > 60 && y < TOP[1] - 0.25 && off > 1.6 && off < 40) {
        if (me.phase === 'laid') Object.assign(me, begin())
        const b = Math.max(RIM.from, bearing(x, z) + (bearing(x, z) < 170 ? 360 : 0))
        leap(me, s, 'fall', rimAt(b), 1.9)
        me.along = RESTS
        r.air = 1
        return say(s, 'over', 4, r.at)
      }
    }
    if (me.phase === 'fall' && fly(me, s)) {
      const b = bearing(r.at[0], r.at[2])
      mounts(s, 'heap.rim', ((b - RIM.from + 360) % 360) / (RIM.to - RIM.from) * rim.long, 17)
      go(me, s, 'rim')
      say(s, 'tonk', 5, r.at)
    } else if (me.phase === 'rim') {
      if (s.fall) go(me, s, 'rests')
      else if (!s.rail) {
        leap(me, s, 'hop', onLine(receipt, 3.2).at, 1.15)
        r.air = 1
      } else wires(s, r)
    } else if (me.phase === 'hop' && fly(me, s)) {
      mounts(s, 'heap.receipt', 3.2, 9)
      say(s, 'land', 2, r.at, 0.8)
      go(me, s, 'rests')
      me.along = RESTS
    } else if (me.phase === 'rests') {
      if (s.rail?.id === 'heap.receipt' && s.rail.along > RESTS - BACK) kick(me, s, s.rail.v)
      else if (me.along !== RESTS) me.along = RESTS
    } else if (me.phase === 'paper') lays(me, s)
    else if (me.phase === 'laid') {
      // Where the paper lies already it is a slide like any other.
      const start = onLine(receipt, 6)
      const v = Math.cos(r.yaw) * start.go[0] - Math.sin(r.yaw) * start.go[2]
      if (!s.rail && !s.fall && !s.held && !r.air && r.v * v > 1 && Math.hypot(x - start.at[0], z - start.at[2]) < 2.6 && Math.abs(y - start.at[1]) < 1.2) {
        mounts(s, 'heap.receipt', 6, r.v)
      }
      const far = Math.hypot(x, z) > 300 || !!gateOf(s)?.climb
      if (!far) me.done = s.tick
      else if (s.tick - me.done > (gateOf(s)?.climb ? 60 : 3600)) Object.assign(me, begin())
    }
    if (s.rail?.id === 'heap.receipt') rides(me, s, r)
  }

  /** On the rim: inwards the wires throw him back. Outwards he goes over. */
  function wires(s: State, r: Wheel): void {
    // He goes round to the left: inwards is left.
    if (r.lean > -0.62 || r.leanV > 0) return
    r.lean = -0.6
    r.leanV = 1.25
    say(s, 'bump', 2, r.at, 0.7, 'wire')
  }

  /** The roll runs on, and lays its paper. */
  function lays(me: Down, s: State): void {
    const on = s.rail?.id === 'heap.receipt' ? s.rail : null
    const age = (s.tick - me.tick) * DT
    const slope = onLine(receipt, Math.min(me.along, receipt.long)).go[1]
    if (me.along < receipt.long) me.speed += ((age < 0.5 ? 6 : 19 - slope * 4) - me.speed) * Math.min(1, age * 1.4) * 1.7 * DT
    else me.speed = Math.max(0, me.speed - 9 * DT)
    // It is never out of his sight: if he brakes it goes on, but he cannot run into it.
    me.along += me.speed * DT
    me.turn += (me.speed / thick(receipt, me.along)) * DT
    if (on && on.along > me.along - 7.4) on.v = Math.min(on.v, me.speed)
    if (me.along >= receipt.long && !me.speed) {
      me.phase = 'laid'
      me.done = s.tick
    }
  }

  const eye = folderAt(receipt)

  /** On the paper: he keeps up with the roll, and jumps. */
  function rides(me: Down, s: State, r: Wheel): void {
    const on = s.rail!
    const gap = me.along - on.along
    const want = s.input.drive < 0 ? 3.5 : me.phase === 'paper' ? Math.max(3, me.speed + (gap - 9) * 0.9) : 18
    on.v += (Math.min(19.5, want) - on.v) * 3.2 * DT
    // Space, here too. The paper falls away under him, and so he flies far.
    let [h, vy] = me.hop
    const { go } = onLine(receipt, on.along)
    if (h <= 0 && r.crouch > 0 && !s.input.jump) {
      vy = 5.2 + 3.6 * r.crouch + Math.max(0, go[1] * on.v)
      h = 0.01
      r.crouch = 0
      say(s, 'jump', 1, r.at, 1)
    } else if (s.input.jump && h <= 0) r.crouch = Math.min(1, r.crouch + DT / 0.5)
    if (h > 0) {
      vy -= G * DT
      h += (vy - go[1] * on.v) * DT
      // Before the folder he keeps his head down, and flies through its eye and not through the card over it.
      const lid = 3 + Math.max(0, Math.abs(on.along - eye) - 2) * 0.4
      if (h > lid) [h, vy] = [lid, Math.min(vy, go[1] * on.v)]
      r.air++
      if (h <= 0) {
        say(s, 'land', 2, r.at, 0.6)
        ;[h, vy] = [0, 0]
        r.air = 0
      }
      r.at = [r.at[0], r.at[1] + h, r.at[2]]
    }
    me.hop = [h, vy]
    if (on.along > receipt.long - 1 && s.tick - me.home > 60) {
      me.home = s.tick
      me.hop = [0, 0]
      say(s, 'beep', 5, r.at)
    }
  }

  const rollAt = (me: Down): { o: V3; r: number } => {
    const r = thick(receipt, me.along)
    const f = sheet(receipt, Math.min(me.along, receipt.long))
    const past = Math.max(0, me.along - receipt.long)
    return { o: add(add(f.o, f.y, r), f.z, -past), r }
  }

  return {
    id: DOWN, at: [0, 40, 0], wakes: 1e9, seen: 1e9, begin, step,
    body(me): Body[] {
      const { o, r } = rollAt(me)
      const f = sheet(receipt, Math.min(me.along, receipt.long))
      // A post lying on its side: its axis is the paper's x.
      return [{ shape: 'post', f: { o, x: f.y, y: f.x, z: mul(f.z, -1) }, half: [r, HALF, r], floor: 'paper', v: mul(f.z, -me.speed) }]
    },
    hit(me, _i, hard, s) {
      // Whoever comes on foot and bumps it from behind.
      const back = sheet(receipt, RESTS)
      const [x, , z] = s.ride.at
      if (me.phase !== 'rests' || s.rail || hard < 1 || (x - back.o[0]) * back.z[0] + (z - back.o[2]) * back.z[2] < 0.5) return
      s.fall = null
      const along = Math.max(1, RESTS - BACK - 0.3)
      mounts(s, 'heap.receipt', along, Math.max(3, hard))
      const { at } = onLine(receipt, along)
      s.rail!.off = [x - at[0], s.ride.at[1] - at[1], z - at[2]]
      kick(me, s, hard)
    },
    draw(me, sink: Sink) {
      const { o, r } = rollAt(me)
      const f = sheet(receipt, Math.min(me.along, receipt.long))
      till(sink, { ...f, o }, r, me.turn)
      if (me.phase !== 'paper' && me.phase !== 'laid') return
      const text = me.text.join('|')
      if (drawn?.text !== text) drawn = { text, made: paper(receipt, me.text) }
      const n = drawn.made.upTo(Math.min(me.along - 0.3, receipt.long))
      sink.room(n / FLOATS)
      sink.data.set(drawn.made.mesh.data.subarray(0, n), sink.n)
      sink.n += n
    },
  }
}

/** Where one sees it from. */
function lenses(receipt: Line): Lens[] {
  const folder = folderAt(receipt)
  /** The paper there, and straight on beyond its ends. */
  const line = (d: number): ReturnType<typeof onLine> => {
    const e = onLine(receipt, d)
    const past = d < 0 ? d : Math.max(0, d - receipt.long)
    return past ? { ...e, at: add(e.at, e.go, past) } : e
  }
  const all = { at: [0, 0, 0], half: [1e4, 1e4, 1e4] } as const
  const his = (s: State): V3 => s.ride.at
  return [
    // From over the button, down past him, to the rim far below.
    { ...all, id: 'heap.fall', blend: 0.5, eye(s): Eye | null {
      const me = downOf(s)
      if (me?.phase !== 'fall') return null
      const p = his(s)
      const b = bearing(p[0], p[2])
      const high = p[1] + 6.5
      // Never nearer to the axis than the climb is wide at that height.
      const back = bear(b - 14, Math.max(Math.hypot(p[0], p[2]) - 7, 21.5 - (high - 48) * 0.52), high)
      return { at: back, aim: [p[0], p[1] + 0.8, p[2]], up: [0, 1, 0], wide: 1.05 }
    } },
    // Inside the rim, and round with him: behind him goes the island.
    { ...all, id: 'heap.rim', blend: 0.6, eye(s): Eye | null {
      if (downOf(s)?.phase !== 'rim' || s.fall) return null
      const p = his(s)
      const b = bearing(p[0], p[2])
      return { at: bear(b - 20, 19.3, 51.4), aim: bear(b + 8, 27, 47.4), up: [0, 1, 0], wide: 0.98 }
    } },
    // Behind him on the paper, always over it, and round every bend as it goes; the roll dances ahead.
    { ...all, id: 'heap.receipt', blend: 0.7, eye(s): Eye | null {
      const on = s.rail
      if (on?.id !== 'heap.receipt') return null
      const back = line(on.along - 11.5), him = line(on.along), far = line(on.along + 11)
      const [p, q] = [cross(back.go, back.up), cross(far.go, far.up)]
      const h = Math.max(0, downOf(s)?.hop[0] ?? 0)
      // Low enough behind him to look through the hole in the folder as well.
      const low = 1.5 * Math.max(0, 1 - Math.abs(on.along - folder - 5) / 16)
      return { at: add(add([back.at[0], mix(back.at[1], him.at[1] + 2, 0.35) + 3.9 + h * 0.5 - low, back.at[2]], back.up, 0.6), p, 1.6),
        aim: add(add(mix3(him.at, far.at, 0.62), [0, 1, 0], 2 + h * 0.6), q, 2.6), up: [0, 1, 0], wide: 1.0 }
    } },
    // Back home: he, and behind him a white strip that hangs from the top of the mountain.
    { ...all, id: 'heap.home', idle: 1.2, blend: 1.4, eye(s): Eye | null {
      const me = downOf(s)
      const p = his(s)
      if (!me?.home || s.tick - me.home > 1200 || s.fall || Math.hypot(p[0] - 26, p[2] - 204) > 90) return null
      const u = [-p[0], 0, -p[2]]
      const l = Math.hypot(u[0]!, u[2]!)
      const [ux, uz] = [u[0]! / l, u[2]! / l]
      return { at: [p[0] - ux * 12 - uz * 3.4, p[1] + 6.2, p[2] - uz * 12 + ux * 3.4], aim: [p[0] + ux * 40, p[1] + 7, p[2] + uz * 40], up: [0, 1, 0], wide: 0.86 }
    } },
  ]
}
