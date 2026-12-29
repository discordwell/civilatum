import { roll } from '../ride'
import { heightAt } from '../solid'
import { wrap } from '../ride/tuning'
import { DEEP, HOLE } from '../places/under/plan'
import { GATES } from '../places/ring/gates'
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
  /** And under the map, on the way out of there. */
  deep: number
  /** The tick at which this leg began. */
  began: number
  /** The cue he is at, by its number, and since when; the last one done on this leg. */
  cue: { i: number; tick: number } | null
  done: number[]
  /** Until when he plays that he nearly falls, to which side; and when he last nearly fell and really did. */
  lean: { side: 1 | -1; tick: number; over: boolean } | null
  saved: number
  fell: number
  /** He was wedged and backs away, since when; how often before that point, and which it was. */
  back: { tick: number; nth: number; k: number } | null
  /** What he does of his own accord between two places. */
  play: Play
}
export const setOut = (round = 0): Tour => ({ round, leg: -1, k: 0, since: 0, deep: 0, began: 0, cue: null, done: [], lean: null, saved: 0, fell: 0, back: null, play: playful() })

type Do = 'hop' | 'jump' | 'squeak' | 'view' | 'tumble'
interface Cue { k: number; do: Do }
/** `long`: how many seconds it takes when all goes well. `in` and `out`: with so many points it goes through a folder, at its beginning and its end. */
interface Leg { id: string; points: readonly V3[]; speed: number; cues: readonly Cue[]; long: number; in: number; out: number }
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
  for (let s = from; (to - s) * way > 0; s += way * 5) {
    const p = along(s, lane(((s % LONG) + LONG) % LONG).side)
    points.push([p.x, 0, p.z])
    at.push(s)
  }
  const cues = TOYS.flatMap(([s, what]): Cue[] => {
    const k = at.findIndex((v) => (v - s) * way >= 0)
    // The board with the bell is jumped for from this side only.
    return k > 0 && (way > 0 || what !== 'jump') && (at[0] - s) * way < 0 ? [{ k, do: what }] : []
  })
  return timed({ id: `ring ${from}`, points, speed: 8, cues, in: 1, out: 0 })
}

/** Over the FLOOR once, and once more; then along the street down there and off the edge of the yard. */
const DOWN: readonly V3[] = [[34, 0, 172], [38, 0, 178], [HOLE.x, 0, HOLE.z], [38, 0, 194], [33, 0, 199], [30, 0, 190], [33, 0, 179], [38, 0, 178], [HOLE.x, 0, HOLE.z]]
const BELOW: readonly V3[] = [[38, DEEP, 194], [38.8, DEEP, 202], [37, DEEP, 208], [38.8, DEEP, 214], [36, DEEP, 222], [31, DEEP, 231], [22, DEEP, 232], [10, DEEP, 231], [2, DEEP, 231]]

/** In front of a place's folder, on the side of the ring road. */
function before(w: World, id: string): V3 | null {
  const gate = GATES.find((g) => g[0] === id)
  if (!gate) return null
  const [, , x, z] = gate
  const k = 1 - 6 / Math.hypot(x, z)
  return [x * k, heightAt(w.land, x * k, z * k), z * k]
}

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
    // Straight in through its folder and straight out, unless the way itself goes round it: whoever cuts that corner is caught in what
    // stands beside it.
    const door = before(w, id)
    const inside = (p: V3): boolean => !!door && Math.hypot(p[0], p[2]) > Math.hypot(door[0], door[2]) + 5
    const [first, last] = [way.points[0], way.points[way.points.length - 1]].map(inside)
    if (k > 0 && first) k++
    return [timed({ id: `${id}.tour`, points: [...(first ? [door!] : []), ...way.points, ...(last ? [door!] : [])], in: door ? 3 : 0, out: last ? 2 : 0, speed: way.speed ?? 7, cues: k > 0 ? [{ k, do: 'view' }] : [] })]
  }
  const out: Leg[] = []
  const n = PLACES.length
  const hole = timed({ id: 'hole', points: DOWN, speed: 6, cues: [], in: 0, out: 0 })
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

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
/** Ticks he pushes before he sees that he is wedged; and so long he backs away. */
const WEDGED = 100, BACKS = 55
/** The leg that begins nearest to where he is, so that he can be put down anywhere. */
function nearestLeg(legs: readonly Leg[], at: V3): { leg: number; k: number } {
  let best = { leg: 0, k: 0, d: Infinity }
  legs.forEach(({ points }, leg) => points.forEach((p, k) => {
    const d = Math.hypot(p[0] - at[0], p[2] - at[2]) + (k > points.length * 0.7 ? 25 : 0)
    if (d < best.d) best = { leg, k, d }
  }))
  return best
}

const begins = (t: Tour, s: State, leg: number, k = 0): void => void Object.assign(t, { leg, k, since: s.tick, began: s.tick, cue: null, done: [], back: null } satisfies Partial<Tour>)

export function tour(t: Tour, s: State, w: World): Input {
  s.auto = true
  const r = s.ride
  const legs = legsOf(w, t.round)
  if (t.leg < 0 || t.leg >= legs.length) {
    if (t.leg >= legs.length) t.round++
    const at = nearestLeg(legsOf(w, t.round), r.at)
    begins(t, s, t.leg < 0 ? at.leg : 0, t.leg < 0 ? at.k : 0)
    t.play.shown = []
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
  if (r.at[1] > 1200) return below(t, s)
  t.deep = 0
  const { points } = leg
  const v = Math.abs(r.v)
  // The next point before him; and the next leg after the last one.
  // Through a folder, and where he was wedged, he goes right up to it: cutting that corner is what wedges him.
  if (t.back && t.k > t.back.k) t.back = null
  const close = (k: number): boolean => t.back !== null || k < leg.in || k >= points.length - leg.out
  // Whoever has missed it and is past it does not turn back for it.
  const past = (k: number): boolean => !t.back && !!points[k + 1] && flat(points[k + 1], r.at) < flat(points[k + 1], points[k]) * 0.85
  while (t.k < points.length && (flat(points[t.k], r.at) < (close(t.k) ? 2 : 3.2 + v * 0.22) || past(t.k))) {
    t.k++
    t.since = s.tick
  }
  if (t.k >= points.length) {
    // He may be past the first of the next ones already.
    const far = (legs[t.leg + 1]?.points ?? []).slice(0, 5).map((p) => flat(p, r.at))
    begins(t, s, t.leg + 1, Math.max(0, far.indexOf(Math.min(...far))))
    return { drive: 0.5 }
  }
  // He pushes and does not come away: back, to one side and then to the other, and on from the point before, or the one before that,
  // unless he has come down from there.
  if (r.kind === 'wheel' && r.stuck > WEDGED && s.tick - (t.back?.tick ?? 0) > BACKS + WEDGED) {
    const nth = (t.back?.nth ?? 0) + 1
    t.back = { tick: s.tick, nth, k: Math.max(t.k, t.back?.k ?? 0) }
    const from = points[t.k - 1 - ((nth - 1) % 2)]
    if (from && Math.abs(from[1] - r.at[1]) < 1.5 && Math.hypot(from[0] - r.at[0], from[2] - r.at[2]) < 16) t.k -= 1 + ((nth - 1) % 2)
    t.cue = null
  }
  if (t.back && s.tick - t.back.tick < BACKS) return { drive: -1, lean: t.back.nth % 2 ? 0.7 : -0.7, jump: t.back.nth > 1 && s.tick - t.back.tick < 26 }
  // The whole leg takes for ever, or one point of it: he comes down out of the sky where the next one begins. Nobody minds.
  const waits = s.tick - t.since
  if (waits > 560 || s.tick - t.began > leg.long * 105 + 1500) {
    const next = legsOf(w, t.round)[t.leg + 1]?.points[1]
    begins(t, s, t.leg + 1)
    if (next) fallIn(s, next[0], next[2])
    return {}
  }
  // He has fallen off something high: on with the nearest of those to come that lies as high as he does.
  if (!r.air && points[t.k][1] - r.at[1] > 1.4 && (waits > 100 || t.back)) {
    let [best, near] = [-1, 40]
    for (let k = t.k + 1; k < points.length; k++) {
      const far = flat(points[k], r.at)
      if (Math.abs(points[k][1] - r.at[1]) < 1.2 && far < near) [best, near] = [k, far]
    }
    if (best > 0) Object.assign(t, { k: best, since: s.tick })
  }

  const cue = act(t, leg, s)
  if (cue) return cue
  // On the ring he slows down in good time for the turn into the next folder.
  const speed = !leg.id.startsWith('ring') ? leg.speed : t.k > points.length - 3 ? 4.5 : lane(whereOn(r.at[0], r.at[2]).s).speed
  const go = steer(s, points[t.k], speed)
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
/** Under the map: along the street, and off the edge. Now and then he squeaks, and sees where he is. */
function below(t: Tour, s: State): Input {
  const waits = s.tick - t.since
  while (t.deep < BELOW.length && flat(BELOW[t.deep], s.ride.at) < 3.2 + Math.abs(s.ride.v) * 0.22) {
    t.deep++
    t.since = s.tick
  }
  if (t.deep >= BELOW.length) return { drive: 1 }
  if (waits > 200 && waits % 180 < 60) return { drive: -1, lean: waits % 360 < 180 ? 0.6 : -0.6 }
  return s.tick % 420 < 3 ? { drive: 1, squeak: true } : steer(s, BELOW[t.deep], 5.5)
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
function act(t: Tour, leg: Leg, s: State): Input | null {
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
