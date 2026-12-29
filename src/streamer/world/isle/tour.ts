import { roll } from '../ride'
import { wrap } from '../ride/tuning'
import { DEEP, HOLE } from '../places/under/plan'
import { along, LONG, whereOn } from '../places/ring/road'
import type { Input, State, V3, World } from '../types'
import { play, playful, type Play } from './antics'
import { fallIn } from './sky'
import { steer } from './steer'

// The autopilot's round of the island: what the stream shows for hours while its owner codes. Every place by its best way, and
// between them the ring with its toys; every second round the other way about. He nearly falls every forty seconds and falls
// where it is funny. He takes no hats: he looks at them, jumps too short, and looks back.

export interface Tour {
  /** Which round, which leg of it, which point of that; and the tick he got to that point. */
  round: number
  leg: number
  k: number
  since: number
  /** The tick at which this leg began. */
  began: number
  /** The cue he is at, by its number, and since when; the last one done on this leg. */
  cue: { i: number; tick: number } | null
  done: number[]
  /** Until when he plays that he nearly falls, to which side; and when he last nearly fell and really did. */
  lean: { side: 1 | -1; tick: number; over: boolean } | null
  saved: number
  fell: number
  /** What he does of his own accord between two places. */
  play: Play
}
export const setOut = (round = 0): Tour => ({ round, leg: -1, k: 0, since: 0, began: 0, cue: null, done: [], lean: null, saved: 0, fell: 0, play: playful() })

type Do = 'hop' | 'jump' | 'squeak' | 'view' | 'tumble'
interface Cue { k: number; do: Do }
/** `long`: how many seconds it takes when all goes well. */
interface Leg { id: string; points: readonly V3[]; speed: number; cues: readonly Cue[]; long: number }
const timed = (l: Omit<Leg, 'long'>): Leg => ({ ...l, long: l.points.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - l.points[i - 1][0], p[2] - l.points[i - 1][2]) : 0), 0) / l.speed })

const PLACES = [['plate', 0], ['trail', 190], ['exit', 383], ['coast', 540], ['flips', 696], ['rally', 891]] as const
/** Where on the ring he keeps to which side of its middle, seen clockwise; and how fast. */
const LANES: readonly (readonly [from: number, to: number, side: number, speed: number])[] = [
  [236, 256, -2.9, 6], [790, 850, -4.2, 13], [905, 935, 3.4, 6.5], [990, 1024, 3.6, 8],
]
const lane = (s: number): { side: number; speed: number } => {
  for (const [a, b, side, speed] of LANES) if (s >= a - 14 && s <= b + 8) return { side: side * Math.min(1, (s - a + 14) / 14, (b + 8 - s) / 8), speed }
  return { side: 0, speed: 8 }
}
/** What he does on the ring, and where. */
const TOYS: readonly (readonly [s: number, what: Do])[] = [[30, 'squeak'], [448, 'squeak'], [600, 'view'], [836, 'squeak'], [1001, 'jump']]

function ringLeg(from: number, to: number): Leg {
  const way = to > from ? 1 : -1
  const points: V3[] = []
  const at: number[] = []
  for (let s = from + way * 6; (to - s) * way > 0; s += way * 5) {
    const p = along(s, lane(((s % LONG) + LONG) % LONG).side)
    points.push([p.x, 0, p.z])
    at.push(s)
  }
  const cues = TOYS.flatMap(([s, what]): Cue[] => {
    const k = at.findIndex((v) => (v - s) * way >= 0)
    // The board with the bell is jumped for from this side only.
    return k > 0 && (way > 0 || what !== 'jump') && (at[0] - s) * way < 0 ? [{ k, do: what }] : []
  })
  return timed({ id: `ring ${from}`, points, speed: 8, cues })
}

/** Over the FLOOR once, and once more; then along the street down there and off the edge of the yard. */
const DOWN: readonly V3[] = [[34, 0, 172], [38, 0, 178], [HOLE.x, 0, HOLE.z], [38, 0, 194], [33, 0, 199], [30, 0, 190], [33, 0, 179], [38, 0, 178], [HOLE.x, 0, HOLE.z]]
const BELOW: readonly V3[] = [[38, DEEP, 194], [38.8, DEEP, 202], [37, DEEP, 208], [38.8, DEEP, 214], [36, DEEP, 222], [31, DEEP, 231], [22, DEEP, 232], [10, DEEP, 231], [2, DEEP, 231]]

const rounds = new WeakMap<World, Map<number, readonly Leg[]>>()
function legsOf(w: World, round: number): readonly Leg[] {
  let all = rounds.get(w)
  if (!all) rounds.set(w, (all = new Map()))
  const which = round % 2
  const old = all.get(which)
  if (old) return old
  const place = (id: string): Leg[] => {
    const way = w.ways[`${id}.tour`]
    if (!way || way.points.length < 3) return []
    const view = w.spots[`${id}.view`]?.at
    let [k, far] = [-1, 9]
    if (view) way.points.forEach((p, i) => {
      const d = Math.hypot(p[0] - view[0], p[2] - view[2])
      if (d < far) [k, far] = [i, d]
    })
    return [timed({ id: `${id}.tour`, points: way.points, speed: way.speed ?? 7, cues: k > 0 ? [{ k, do: 'view' }] : [] })]
  }
  const out: Leg[] = []
  const n = PLACES.length
  const hole = timed({ id: 'hole', points: DOWN, speed: 6, cues: [] })
  if (which === 0) for (let i = 0; i < n; i++) {
    const [id, s] = PLACES[i]
    out.push(...place(id), ringLeg(s, i + 1 < n ? PLACES[i + 1][1] : 1036))
  } else for (let i = n; i > 0; i--) {
    const [id] = PLACES[i % n]
    out.push(...place(id), ringLeg(i === n ? LONG : PLACES[i][1], PLACES[i - 1][1]))
  }
  if (which === 0) out.push(hole)
  out.push(...place('heap'))
  all.set(which, out)
  return out
}

/** The leg that begins nearest to where he is, so that he can be put down anywhere. */
function nearestLeg(legs: readonly Leg[], at: V3): { leg: number; k: number } {
  let best = { leg: 0, k: 0, d: Infinity }
  legs.forEach(({ points }, leg) => points.forEach((p, k) => {
    const d = Math.hypot(p[0] - at[0], p[2] - at[2]) + (k > points.length * 0.7 ? 25 : 0)
    if (d < best.d) best = { leg, k, d }
  }))
  return best
}

export function tour(t: Tour, s: State, w: World): Input {
  s.auto = true
  const r = s.ride
  const legs = legsOf(w, t.round)
  if (t.leg < 0 || t.leg >= legs.length) {
    if (t.leg >= legs.length) t.round++
    const at = nearestLeg(legsOf(w, t.round), r.at)
    Object.assign(t, { leg: t.leg < 0 ? at.leg : 0, k: t.leg < 0 ? at.k : 0, since: s.tick, began: s.tick, cue: null, done: [], play: { ...t.play, shown: [] } })
  }
  // Whoever has him in his hands does not need his; but out of the sky he steers for where he is going.
  if (s.held) {
    t.since = s.tick
    const to = legsOf(w, t.round)[t.leg].points[t.k] ?? [0, 0, 205]
    return s.held === 'sky' && s.fall ? glide(s, to) : {}
  }
  if (s.fall) {
    t.lean = null
    t.since = s.tick
    if (s.fall.tick === s.tick) t.fell = s.tick
    return {}
  }
  const leg = legsOf(w, t.round)[t.leg]
  const under = r.at[1] > 1200
  const points = under ? BELOW : leg.points
  if (under && t.k >= BELOW.length) t.k = 0
  const v = Math.abs(r.v)
  // The next point before him; and the next leg after the last one.
  while (t.k < points.length && Math.hypot(points[t.k][0] - r.at[0], points[t.k][2] - r.at[2]) < 3.2 + v * 0.22) {
    t.k++
    t.since = s.tick
  }
  if (t.k >= points.length) {
    if (under) return { drive: 1 }
    Object.assign(t, { leg: t.leg + 1, k: 0, since: s.tick, began: s.tick, cue: null, done: [] })
    return { drive: 0.5 }
  }
  // Three seconds for one point are too long: something is in the way. Back a little; and if that does not help, or the whole
  // leg takes for ever, he comes down out of the sky where the next one begins. Nobody minds.
  const waits = s.tick - t.since
  if (!under && (waits > 560 || s.tick - t.began > leg.long * 105 + 1500)) {
    const next = legsOf(w, t.round)[t.leg + 1]?.points[1]
    Object.assign(t, { leg: t.leg + 1, k: 0, since: s.tick, began: s.tick, cue: null, done: [] })
    if (next) fallIn(s, next[0], next[2])
    return {}
  }
  // He has fallen off something high: on with the nearest of those to come that lies as high as he does.
  if (!under && waits > 100 && points[t.k][1] && points[t.k][1] - r.at[1] > 1.4) {
    let [best, near] = [-1, 40]
    for (let k = t.k + 1; k < points.length; k++) {
      const far = Math.hypot(points[k][0] - r.at[0], points[k][2] - r.at[2])
      if (Math.abs(points[k][1] - r.at[1]) < 1.2 && far < near) [best, near] = [k, far]
    }
    if (best > 0) Object.assign(t, { k: best, since: s.tick })
  }
  if (waits > 200 && waits % 180 < 60) return { drive: -1, lean: waits % 360 < 180 ? 0.6 : -0.6 }

  const cue = act(t, leg, s, under)
  if (cue) return cue
  const go = steer(s, points[t.k], leg.id.startsWith('ring') ? lane(whereOn(r.at[0], r.at[2]).s).speed : under ? 5.5 : leg.speed)
  if (under) return go
  const near = trouble(t, s, w, go)
  if (near === go) {
    const antic = play(t.play, s, w, go, evenly(s, go) && !(leg.id.startsWith('ring') && lane(whereOn(r.at[0], r.at[2]).s).side))
    if (antic) {
      t.since = s.tick
      return antic
    }
  }
  return near
}
/** Nothing else is going on: he rolls upright on something level, and straight on. */
const evenly = (s: State, go: Input): boolean => {
  const r = s.ride
  return r.kind === 'wheel' && !r.air && !s.rail && !r.lip && r.up[1] > 0.965 && Math.abs(r.lean) < 0.35 && Math.abs(go.lean ?? 0) < 0.5
}

/** The keys that carry him out of the sky to a point. */
export function glide(s: State, to: V3): Input {
  const [dx, dz] = [(to[0] - s.ride.at[0]) / 5, (to[2] - s.ride.at[2]) / 5]
  const yaw = s.fall!.from.yaw
  const cut = (v: number): number => Math.max(-1, Math.min(1, v))
  return { drive: cut(dx * Math.cos(yaw) - dz * Math.sin(yaw)), lean: cut(dx * Math.sin(yaw) + dz * Math.cos(yaw)) }
}

/** A cue: a jump that lands on the board, a squeak, a view. */
function act(t: Tour, leg: Leg, s: State, under: boolean): Input | null {
  if (under) return s.tick % 420 < 3 ? { drive: 1, squeak: true } : null
  if (!t.cue) {
    const i = leg.cues.findIndex((c, n) => t.k >= c.k && t.k <= c.k + 3 && !t.done.includes(n))
    if (i < 0) return null
    t.cue = { i, tick: s.tick }
    t.done.push(i)
  }
  const age = s.tick - t.cue.tick
  const what = leg.cues[t.cue.i]?.do
  const over = (): null => {
    t.cue = null
    t.since = s.tick
    return null
  }
  const go = leg.points[Math.min(t.k, leg.points.length - 1)]
  switch (what) {
    case 'squeak':
      return age < 4 ? { ...steer(s, go, leg.speed), squeak: true } : over()
    case 'hop':
    case 'jump':
      return age < (what === 'jump' ? 34 : 8) ? { ...steer(s, go, leg.speed), jump: true } : over()
    case 'view': {
      // He stops, looks, yawns: a postcard.
      if (age < 70) return Math.abs(s.ride.v) > 0.6 ? { drive: -1 } : {}
      if (age === 70) s.act = { kind: 'yawn', tick: s.tick }
      if (age < 230) return {}
      s.act = null
      return over()
    }
    default:
      return over()
  }
}
/** How long he has stood before a view, for whoever holds the eye: 0 not at all, 1 for good. */
export function postcard(t: Tour | null, s: State, w: World): number {
  if (!t?.cue || legsOf(w, t.round)[t.leg]?.cues[t.cue.i]?.do !== 'view') return 0
  const age = s.tick - t.cue.tick
  const u = Math.max(0, Math.min(1, (age - 40) / 60, (236 - age) / 40))
  return u * u * (3 - 2 * u)
}

/** Seconds between two times he nearly falls, and between two falls. */
const SAVES = 36, FALLS = 85
/** He leans too far on purpose, looks at you, and catches himself; now and then he does not. */
function trouble(t: Tour, s: State, w: World, go: Input): Input {
  const r = s.ride
  if (r.kind !== 'wheel' || r.air) return go
  if (!t.lean) {
const calm = evenly(s, go) && Math.abs(r.v) > 4.5
    if (!calm || s.tick - t.saved < SAVES * 60 || s.tick - t.fell < 25 * 60 || w.solid.touch(r.at, 3.5).some((c) => c.n[1] < 0.5)) return go
    t.lean = { side: roll(s) < 0.5 ? -1 : 1, tick: s.tick, over: s.tick - t.fell > FALLS * 60 && roll(s) < 0.75 }
    t.saved = s.tick
  }
  const { side, tick, over } = t.lean
  const age = s.tick - tick
  // Past the edge the other key brings him back within a second; one who does not press it lies there.
  if (r.danger > (over ? 2 : 0.3) || age > 150) {
    if (Math.abs(r.lean) < 0.15 || age > 260) t.lean = null
    return { drive: 1, lean: -Math.sign(wrap(r.lean) || side) }
  }
  return { drive: 1, lean: side }
}
