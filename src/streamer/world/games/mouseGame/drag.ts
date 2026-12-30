import { add, clamp, hex, mix3, mul, Sink, stamp, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { blue, gold, laid, red } from '../../places/plate/bricks'
import { slab, TOP } from '../../places/plate/ground'
import { say } from '../../ride/moments'
import { putBack } from '../../ride/safe'
import { wrap } from '../../ride/tuning'
import type { Eye, Look, State } from '../../types'
import { sendTo, tk } from './arrow'
import { MID } from './plan'
import type { Round } from './round'
import type { Rules } from './rules'
import { shy, stepShy } from './shy'

// Round four, Drag: there is no road at all. As he rolls the arrow sets down one piece after another before him, always just in time.
// It winds up round the middle of the plate. On the top is the green thing, and when he has it the arrow lets go of everything.

const R = 26, LONG = 212, HIGH = 14, PIECE = 8
const plate: RGB = hex(0xaebfd6)
/** What the road is made of; nobody sees it before the end. */
const paints: readonly RGB[] = [red, gold, blue, hex(0x1dc471)]
const N = Math.round(LONG / PIECE)
/** From here on it is only two metres wide. And twice it has none left: of these pieces the first half is missing. */
const NARROW = LONG * 0.66
const HALVES = [15, 22]
const HOLES = HALVES.map((i) => [i * PIECE, (i + 0.5) * PIECE] as const)
const inHole = (d: number): boolean => HOLES.some(([a, b]) => d > a && d < b)
const wideAt = (d: number): number => (d > NARROW && d < LONG - 6 ? 1.15 : 2.1)

/** The road: `d` metres from its beginning, `side` metres to the right of its middle. */
export function along(d: number, side = 0): V3 {
  const a = d / R
  const q = R + side
  return [Math.sin(a) * q, TOP + HIGH * clamp(d / LONG), MID + Math.cos(a) * q]
}
const yawAt = (d: number): number => wrap(d / R)
/** Where he is along it: near the last place, for it goes round more than once. */
function whereOn(at: V3, last: number): number {
  const a = Math.atan2(at[0], at[2] - MID) * R
  const round = 2 * Math.PI * R
  return clamp(a + Math.round((last - a) / round) * round, -8, LONG)
}

interface Dragging {
  /** How far he has come, and how many pieces lie; the tick at which each was let go. */
  d: number
  laid: number[]
  /** The tick at which everything was let go, and he came down. */
  drops: number
  down: number
  low: number
  tap: number
  /** How often he has gone down at each of the holes: the third time he is set down behind it. */
  missed?: number[]
}
const mine = (r: Rules): Dragging => r.more as Dragging

export const drag: Round = {
  news: 'drag',
  start: { at: [-28, TOP, MID + R], yaw: 0 },
  field: [along(LONG - 1)[0], along(LONG - 1)[2], 62],
  lay(site) {
    slab(site, { x0: -56, x1: 56, z0: MID - 44, z1: MID + 47 }, TOP - 0.02, plate)
    // One stands on it before one sees it.
    site.draw((s) => {
      for (let d = 0; d < LONG; d += 1) {
        if (inHole(d + 0.5)) continue
        const [w, v] = [wideAt(d), wideAt(d + 1)]
        const tail = d + 1 >= LONG ? 1 : 0
        s.quad(along(d, -w), along(d, w), along(d + 1 + tail * 5, v), along(d + 1 + tail * 5, -v), [0, 1, 0], plate, 0)
      }
    }, { solid: 'only', floor: 'plate' })
  },
  begin(r) {
    r.need = 1
    r.greens = [shy(add(along(LONG - 1), [0, 0.05, 0]), [])]
    r.more = { d: 0, laid: [], drops: 0, down: 0, low: 0, tap: 0 } satisfies Dragging
  },
  step(r, s, w) {
    const m = mine(r)
    const ride = s.ride
    if (m.drops) return falls(r, m, s)
    const on = Math.abs(Math.hypot(ride.at[0], ride.at[2] - MID) - R) < 3.2
    if (on && !s.fall && ride.at[0] > -2 || m.d > 2 && on && !s.fall) m.d = whereOn(ride.at, m.d)
    // Without a key to the side he goes where the road goes.
    const up = along(m.d)
    if (!s.fall && Math.abs(s.input.lean) < 0.1 && ride.v > 1 && m.d > 0 && Math.abs(ride.at[1] - up[1]) < 3) {
      const to = along(Math.min(LONG, m.d + 7))
      ride.yaw += clamp(wrap(Math.atan2(ride.at[2] - to[2], to[0] - ride.at[0]) - ride.yaw) * 0.12, -0.03, 0.03)
    }
    const here = back(m.d, m.missed)
    s.safe = { at: along(clamp(here, 0, LONG)), yaw: yawAt(here), sure: true }
    // Fallen off: down there is a floor, but no way up. Beside it at its very beginning he only has to turn round.
    if (m.d > 9 && !s.fall && !ride.air && ride.at[1] < up[1] - 0.5) {
      m.missed = HOLES.map((h, i) => (m.missed?.[i] ?? 0) + Number(near(h, m.d)))
      putBack(w, s)
    }
    lays(r, m, s)
    if (r.greens.some((g) => stepShy(g, s, 0)) && !r.won) {
      m.drops = s.tick + 55
      r.won = 0
    }
  },
  draw(r, sink, s) {
    const m = mine(r)
    if (!parts.length) for (const w of [2, 1]) for (const c of paints) {
      const one = new Sink()
      laid(one, [-PIECE / 2 + 0.05, -0.5, -w], [PIECE / 2 - 0.05, 0, w], c, 2)
      parts.push(one)
    }
    m.laid.forEach((tick, i) => {
      const t = (s.tick - tick) / 60
      const d = i * PIECE + PIECE / 2
      const f = pieceAt(d)
      const high = 7 * Math.max(0, 1 - t / 0.26) ** 1.6 + (t > 0.26 ? 0.22 * Math.exp(-(t - 0.26) * 9) * Math.abs(Math.sin((t - 0.26) * 20)) : 0)
      const g = m.drops && s.tick > m.drops ? fallen(m, s, i) : { ...f, o: add(f.o, [0, 1, 0], high) }
      stamp(sink, parts[(d > NARROW ? paints.length : 0) + (i % paints.length)], HALVES.includes(i) ? { ...g, x: mul(g.x, 0.5), o: add(g.o, g.x, 2) } : g)
    })
  },
  look(r, s): Look | null {
    const m = mine(r)
    if (!m.down) return null
    // From where he came down colour runs over the plate.
    const u = clamp((s.tick - m.down) / 200)
    return { style: 'trash', finish: { plate: u }, weather: { top: mix3(hex(0xe3e7ec), hex(0x3db0f2), u), low: mix3(hex(0xf3f5f7), hex(0xdcf1fb), u) } }
  },
  /** From the middle of it all one sees everything come down. */
  eye(r, s, own): Eye | null {
    const m = mine(r)
    if (!m.drops) return null
    const u = clamp((s.tick - m.drops + 55) / 45)
    const k = u * u * (3 - 2 * u)
    const { at } = s.ride
    const from: V3 = [at[0] * 0.42, TOP + 5.5 + (at[1] - TOP) * 0.55, MID + (at[2] - MID) * 0.42]
    const aim: V3 = [at[0] * 1.06, at[1] + 1.4, MID + (at[2] - MID) * 1.06]
    const mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
    return { at: mix(own.at, from), aim: mix(own.aim, aim), up: [0, 1, 0], wide: 0.9 }
  },
  bot(r, s) {
    const m = mine(r)
    const next = HOLES.find(([a]) => m.d > a - 5 && m.d < a)
    return { to: along(Math.min(LONG, m.d + 7)), jump: !!next && m.d < next[0] - 0.6 }
  },
}
const parts: Sink[] = []
/** Never set down in a hole, nor right before one. */
const near = ([a, b]: readonly [number, number], d: number): boolean => d > a - 9 && d < b + 1
const back = (d: number, missed: readonly number[] = []): number => {
  const i = HOLES.findIndex((h) => near(h, d))
  return i < 0 ? d : (missed[i] ?? 0) < 2 ? HOLES[i]![0] - 9 : HOLES[i]![1] + 2
}
function pieceAt(d: number): Frame {
  const [a, b] = [along(d - PIECE / 2), along(d + PIECE / 2)]
  const o: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]
  // The middle of a bend lies further out than the line between its ends.
  const mid = along(d)
  return turned([mid[0] * 0.7 + o[0] * 0.3, mid[1] + 0.01, mid[2] * 0.7 + o[2] * 0.3], yawAt(d), 0, Math.atan2(b[1] - a[1], PIECE))
}

/** One piece after another, a second ahead of him; and when he dawdles the arrow taps on the last one. */
function lays(r: Rules, m: Dragging, s: State): void {
  const a = r.arrow
  if (!r.began || s.ride.at[0] < -12 && !m.laid.length) return
  if (!a.shown) {
    a.tip = [18, TOP + 22, MID - 8]
    sendTo(a, s, 0.4)
  }
  const reach = m.d + 9 + Math.max(0, s.ride.v) * 1.25
  const next = m.laid.length
  if (next < N && reach > next * PIECE && s.tick - (m.laid[next - 1] ?? -99) > 9) {
    m.laid.push(s.tick)
    a.tk = s.tick
    say(s, 'knock', 2, along(next * PIECE + 4), 0.8, 'brick')
  }
  const last = Math.max(0, m.laid.length - 1)
  const t = (s.tick - (m.laid[last] ?? 0)) / 60
  const at = along(last * PIECE + 4)
  const high = t < 0.26 ? 7 * (1 - t / 0.26) + 0.9 : 0.9
  const slow = t > 1.3 && m.laid.length < N
  const beat = slow ? Math.abs(Math.sin(t * 5.2)) * 1.1 : 0
  if (slow && s.tick - m.tap > 36) {
    m.tap = s.tick
    a.tk = s.tick
    say(s, 'tk', 1, at, 0.6, 'come')
  }
  const to: V3 = [at[0], at[1] + high + beat, at[2]]
  a.tip = [a.tip[0] + (to[0] - a.tip[0]) * 0.4, a.tip[1] + (to[1] - a.tip[1]) * 0.4, a.tip[2] + (to[2] - a.tip[2]) * 0.4]
}

/** All of it comes down, and he with it; and there is colour. */
function falls(r: Rules, m: Dragging, s: State): void {
  const ride = s.ride
  const t = (s.tick - m.drops) / 60
  if (t < 0) {
    s.held = 'mouseGame'
    ride.v = 0
    if (s.tick === m.drops - 20) {
      tk(r.arrow, s, 'all')
      s.act = { kind: 'look', tick: s.tick }
      m.low = ride.at[1]
    }
    return
  }
  if (m.down) return
  const y = m.low - 9 * t * t
  if (y > TOP) {
    ride.at = [ride.at[0], y, ride.at[2]]
    for (const g of r.greens) g.at = [g.at[0], Math.max(TOP, y), g.at[2]]
    return
  }
  ride.at = [ride.at[0], TOP, ride.at[2]]
  m.down = s.tick
  r.won = s.tick
  s.held = null
  s.act = null
  s.safe = { at: ride.at, yaw: ride.yaw }
  say(s, 'thunk', 5, ride.at, 1)
  if (ride.kind === 'wheel') ride.help = 90
}
/**
 * Where piece `i` is as it falls, the last ones first. The road comes apart in the air: the wide pieces of its first round slide outwards, the
 * narrow ones of its second inwards and across. So none ends up inside another, and he comes down between them on the bare plate.
 */
function fallen(m: Dragging, s: State, i: number): Frame {
  const d = i * PIECE + PIECE / 2
  const { o } = pieceAt(d)
  const narrow = d > NARROW
  const t = Math.max(0, (s.tick - m.drops) / 60 - (N - 1 - i) * 0.018)
  const lies = TOP + 0.5
  const hit = Math.sqrt(Math.max(0, o[1] - lies) / 9)
  const after = t - hit
  const u = clamp(t / (hit + 0.2))
  const k = u * u * (3 - 2 * u)
  const bounce = o[1] > TOP + 3 ? Math.max(0, 2.2 * after - 7 * after * after) : 0
  const y = after < 0 ? o[1] - 9 * t * t : Math.min(o[1], lies) + Math.max(0, lies - o[1]) * k + bounce
  const out = Math.hypot(o[0], o[2] - MID) + (narrow ? -6.5 : 4) * k + Math.sin(i * 7) * 0.4 * k
  const tumble = Math.min(t, hit) * Math.exp(-Math.max(0, after) * 14)
  return turned([Math.sin(d / R) * out, y, MID + Math.cos(d / R) * out], yawAt(d) + (narrow ? Math.PI / 2 + Math.sin(i * 5) * 0.22 : Math.sin(i * 5) * 0.06) * k,
    Math.sin(i * 3) * 0.5 * tumble, Math.cos(i * 5) * 0.4 * tumble)
}
