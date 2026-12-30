import { roll } from '../ride'
import { heightAt } from '../solid'
import { wrap } from '../ride/tuning'
import { DEEP, HOLE } from '../places/under/plan'
import { GATES } from '../places/ring/gates'
import { along, LONG, whereOn } from '../places/ring/road'
import { BACK, LEAVES } from '../places/runner/ways'
import type { Input, State, V3, World } from '../types'
import { play, playful, type Play } from './antics'
import { around } from './around'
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
  /** The way through a folder, or round something that is in his way, a point every metre; since when he has known it, and how long it was then. */
  aside: { way: V3[]; tick: number; long: number } | null
  /** The point behind a folder he has last taken that way to. */
  door: number
  /** Where he last was a step away from where he is now, and when. */
  stood: { at: V3; tick: number }
  /** What he does of his own accord between two places. */
  play: Play
}
export const setOut = (round = 0): Tour => ({ round, leg: -1, k: 0, since: 0, deep: 0, began: 0, cue: null, done: [], lean: null, saved: 0, fell: 0, back: null, aside: null, door: -1, stood: { at: [0, 0, 0], tick: 0 }, play: playful() })

type Do = 'hop' | 'jump' | 'squeak' | 'view' | 'tumble'
interface Cue { k: number; do: Do }
/** `long`: how many seconds it takes when all goes well. `in` and `out`: the points right behind its folder, on the way in and on the way out; -1 for
 * none. `tight`: those whose corner he does not cut. */
interface Leg { id: string; points: readonly V3[]; speed: number; cues: readonly Cue[]; long: number; in: number; out: number; tight: readonly number[] }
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
  return timed({ id: `ring ${from}`, points, speed: 8, cues, in: -1, out: -1, tight: [] })
}

/** Over the FLOOR once, and once more; then along the street down there and off the edge of the yard. */
const DOWN: readonly V3[] = [[34, 0, 172], [38, 0, 178], [HOLE.x, 0, HOLE.z], [38, 0, 194], [33, 0, 199], [30, 0, 190], [33, 0, 179], [38, 0, 178], [HOLE.x, 0, HOLE.z]]
const BELOW: readonly V3[] = [[38, DEEP, 194], [38.8, DEEP, 202], [37, DEEP, 208], [38.8, DEEP, 214], [36, DEEP, 222], [31, DEEP, 231], [22, DEEP, 232], [10, DEEP, 231], [2, DEEP, 231]]

/** A place's folder, so far from the middle of the island: the middle of its door, and the point before it on the side of the ring road. */
function folder(w: World, id: string): { far: number; at: V3; before: V3 } | null {
  const gate = GATES.find((g) => g[0] === id)
  if (!gate) return null
  const [, , x, z] = gate
  const far = Math.hypot(x, z)
  const at = (k: number): V3 => [x * k, heightAt(w.land, x * k, z * k), z * k]
  return { far, at: at(1), before: at(1 - 7 / far) }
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
    // In through its folder and out again, unless the way itself goes round it.
    const door = folder(w, id)
    const from = (p: V3): number => Math.hypot(p[0], p[2])
    const [first, last] = [way.points[0], way.points[way.points.length - 1]].map((p) => !!door && from(p) > door.far - 1)
    const points = [...(first ? [door!.before, door!.at] : []), ...way.points, ...(last ? [door!.at, door!.before] : [])]
    if (k >= 0 && first) k += 2
    const beyond = points.map((p) => !!door && from(p) > door.far + 3)
    // Up on something narrow a cut corner is a fall; where the way turns back on itself he does not shoot past; and to a view he goes right up.
    const tight = points.flatMap((p, i) => {
      const [a, b] = [points[i - 1], points[i + 1]]
      const turn = a && b ? Math.abs(wrap(Math.atan2(p[2] - a[2], p[0] - a[0]) - Math.atan2(b[2] - p[2], b[0] - p[0]))) : 0
      return turn > 1.2 || (turn > 0.7 && p[1] > heightAt(w.land, p[0], p[2]) + 1.2) || i === k || i === k - 1 ? [i] : []
    })
    return [timed({ id: `${id}.tour`, points, in: beyond.indexOf(true), out: beyond.includes(true) ? beyond.lastIndexOf(true) + 1 : -1, tight, speed: way.speed ?? 7, cues: k > 0 ? [{ k, do: 'view' }] : [] })]
  }
  const out: Leg[] = []
  const n = PLACES.length
  const hole = timed({ id: 'hole', points: DOWN, speed: 6, cues: [], in: -1, out: -1, tight: [] })
  if (which === 0) for (let i = 0; i < n; i++) {
    const [id, s] = PLACES[i], to = i + 1 < n ? PLACES[i + 1][1] : 1036, by = i ? undefined : w.ways['runner.tour']
    // On his way to the west he takes the road that is only there to be ridden.
    if (by) out.push(...place(id), ringLeg(s, LEAVES), timed({ id: by.id, points: by.points, speed: by.speed ?? 14, cues: [], in: -1, out: -1, tight: [] }), ringLeg(BACK + 5, to))
    else out.push(...place(id), ringLeg(s, to))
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
/** From which point to which he does nothing for fun: up on the Heap, and at the title, whose letters come down on whoever dawdles. */
const SOBER: Readonly<Record<string, readonly [from: number, to: number]>> = { 'heap.tour': [0, 99], 'plate.tour': [5, 10], 'runner.tour': [0, 999] }
/** Ticks he pushes before he looks for a way round; before he sees that he is wedged; and so long he backs away. */
const PUSHES = 40, WEDGED = 80, BACKS = 50
/** So often he tries: behind the wall of the lot, over which he has flown, there is no way back. */
const TRIES = 3
/** The leg that begins nearest to where he is, so that he can be put down anywhere. */
function nearestLeg(legs: readonly Leg[], at: V3): { leg: number; k: number } {
  let best = { leg: 0, k: 0, d: Infinity }
  legs.forEach(({ points }, leg) => points.forEach((p, k) => {
    const d = Math.hypot(p[0] - at[0], p[2] - at[2]) + (k > points.length * 0.7 ? 25 : 0)
    if (d < best.d) best = { leg, k, d }
  }))
  return best
}

/** From which of its first points he follows a leg: he may be past some of them already. */
const joins = ({ points }: Leg, at: V3): number => {
  const far = points.slice(0, 5).map((p) => flat(p, at))
  return far.indexOf(Math.min(...far))
}
const begins = (t: Tour, s: State, leg: number, k = 0): void => void Object.assign(t, { leg, k, since: s.tick, began: s.tick, cue: null, done: [], back: null, aside: null, door: -1 } satisfies Partial<Tour>)

export function tour(t: Tour, s: State, w: World): Input {
  s.auto = true
  // A run that was saved before he knew all of this.
  if (!t.stood) Object.assign(t, { ...setOut(t.round), ...t })
  const r = s.ride
  const legs = legsOf(w, t.round)
  if (t.leg < 0 || t.leg >= legs.length) {
    if (t.leg < 0) {
      const { leg, k } = nearestLeg(legs, r.at)
      begins(t, s, leg, k)
    } else begins(t, s, 0, joins(legsOf(w, ++t.round)[0], r.at))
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
  if (t.back && t.k > t.back.k) t.back = null
  const near = (k: number): number => (leg.tight.includes(k) ? 2 : 3.2 + v * 0.22)
  // Whoever has missed it and is past it does not turn back for it.
  const past = (k: number): boolean => !!points[k + 1] && flat(points[k + 1], r.at) < flat(points[k + 1], points[k]) * 0.85
  while (t.k < points.length && (flat(points[t.k], r.at) < near(t.k) || past(t.k))) {
    t.k++
    t.since = s.tick
  }
  if (t.k >= points.length) {
    const next = legs[t.leg + 1]
    begins(t, s, t.leg + 1, next ? joins(next, r.at) : 0)
    return { drive: 0.5 }
  }
  // Through a folder he goes slowly and right along its middle: whoever cuts that corner is caught on its post, or goes past it and into the river.
  const enters = t.k < leg.in
  if ((enters || t.k === leg.out) && t.door !== t.k) {
    const to = enters ? leg.in : Math.min(points.length - 1, leg.out + 1)
    Object.assign(t, { k: to, door: to, since: s.tick, aside: goes(metres(points.slice(enters ? 0 : leg.out - 1, to + 1)), s) })
  }
  // He pushes and does not come away: back, to one side and then to the other, and round what is there; what he cannot get to he leaves.
  // Something has rolled over him and he lies there as flat as a sticker: that is not being stuck.
  if (flat(t.stood.at, r.at) > 1.2 || t.cue || t.play.gaze || s.act?.kind === 'sticker') t.stood = { at: r.at, tick: s.tick }
  if (r.kind === 'wheel' && (r.stuck > WEDGED || s.tick - t.stood.tick > WEDGED * 2) && s.tick - (t.back?.tick ?? 0) > BACKS + WEDGED) {
    const nth = (t.back?.nth ?? 0) + 1
    if (nth > 2 && t.k < points.length - 1) t.k++
    t.back = { tick: s.tick, nth, k: t.k }
    t.cue = t.aside = null
  }
  if (t.back) {
    const age = s.tick - t.back.tick
    if (age < BACKS) return { drive: -1, lean: t.back.nth % 2 ? 0.7 : -0.7, jump: t.back.nth > 1 && age < 26 }
    if (age === BACKS) t.aside = looks(w, s, points[t.k])
  }
  // The whole leg takes for ever, or one point of it: he comes down out of the sky where the next one begins. Nobody minds.
  const waits = s.tick - t.since
  if (waits > 560 + (t.aside?.long ?? 0) * 20 || (t.back?.nth ?? 0) > TRIES || s.tick - t.began > leg.long * 105 + 1500) {
    const [x, , z] = (legs[t.leg + 1] ?? legsOf(w, t.round + 1)[0]).points[1]
    begins(t, s, t.leg + 1)
    fallIn(s, x, z)
    return {}
  }
  // He has fallen off something high, or does not get up there: on from the nearest point one can stand on that lies as high as he does; if it
  // has to be, from one he has been to.
  const high = waits > 300 ? points[t.k][1] : Math.min(points[t.k][1], points[Math.max(0, t.k - 1)][1])
  if (!r.air && high - r.at[1] > 1.4 && waits > 100) {
    let [best, least] = [-1, 50]
    points.forEach((p, k) => {
      const far = flat(p, r.at) + (k < t.k ? 15 : 0)
      if (k === t.k || Math.abs(p[1] - r.at[1]) > 1.2 || far > least || Math.abs((w.solid.under(p[0], p[1] + 1, p[2])?.y ?? 1e9) - p[1]) > 1.2) return
      ;[best, least] = [k, far]
    })
    if (best >= 0) Object.assign(t, { k: best, since: s.tick, aside: looks(w, s, points[best]) })
  }

  const cue = act(t, leg, s)
  if (cue) return cue
  // Round whatever is in his way, once he sees that it is; and there he rolls slowly.
  if (!t.aside && r.kind === 'wheel' && r.stuck > PUSHES && v < 1 && !r.air && !t.play.gaze) t.aside = looks(w, s, points[t.k])
  if (t.aside) {
    const far = t.aside.way.map((p) => flat(p, r.at))
    const here = Math.min(...far)
    t.aside.way.splice(0, far.indexOf(here))
    // He turned too wide and has lost it: he looks again. But through a folder he comes back to where the way is: beside it is the river.
    const lost = here > 3 && here < 99 && (t.back || t.door !== t.k) && s.tick - t.aside.tick > 45
    const { way } = lost ? (t.aside = looks(w, s, points[t.k])) : t.aside
    // Nearer than he turns he would go round and round its end.
    const to = way.find((p) => flat(p, r.at) > 2.6)
    if (to) return steer(s, to, 4)
    t.aside = null
  }
  // On the ring he slows down in good time for the turn into the next folder.
  const speed = !leg.id.startsWith('ring') ? leg.speed : t.k > points.length - 3 ? 4.5 : lane(whereOn(r.at[0], r.at[2]).s).speed
  const go = steer(s, points[t.k], Math.min(speed, slows(leg, t, r.at)))
  const keys = leaps(w, s, points[t.k - 1], points[t.k]) ? { ...go, jump: true } : trouble(t, s, w, go)
  const sober = SOBER[leg.id]
  if (keys === go) {
    const antic = play(t.play, s, w, go, evenly(s, go) && !(sober && t.k >= sober[0] && t.k <= sober[1]) && !(leg.id.startsWith('ring') && lane(whereOn(r.at[0], r.at[2]).s).side))
    if (antic) {
      t.since = s.tick
      return antic
    }
  }
  return keys
}
/** A line of points, one every metre. */
const metres = (line: readonly V3[]): V3[] => line.flatMap((p, i): V3[] => {
  const q = line[i + 1]
  const n = q ? Math.max(1, Math.round(flat(p, q))) : 1
  return Array.from({ length: n }, (_, k) => (q ? [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n, p[2] + ((q[2] - p[2]) * k) / n] : p))
})
const goes = (way: V3[], s: State): NonNullable<Tour['aside']> => ({ way, tick: s.tick, long: way.length })
/** Round what is in his way. */
const looks = (w: World, s: State, to: V3): NonNullable<Tour['aside']> => goes(around(w, s, to), s)
/** On his way from one point to the next there is a gap, and beyond it it goes on as high as he is: he crouches until he is at its edge, and then
 * he lets go. */
function leaps(w: World, s: State, from: V3 | undefined, to: V3): boolean {
  const { at, v, air } = s.ride
  if (!from || air || v < 4 || Math.abs(to[1] - at[1]) > 1) return false
  const far = flat(from, to) || 1
  const [x, z] = [(to[0] - from[0]) / far, (to[2] - from[2]) / far]
  const [on, off] = [(at[0] - from[0]) * x + (at[2] - from[2]) * z, (at[2] - from[2]) * x - (at[0] - from[0]) * z]
  const falls = (d: number): boolean => (w.solid.under(from[0] + x * (on + d), at[1] + 1, from[2] + z * (on + d))?.y ?? -99) < at[1] - 1
  const [edge, sees] = [0.7 + v * 0.06, 1.2 + v * 0.55]
  return Math.abs(off) < 0.9 && falls(sees) && !falls(edge) && [2, 3, 4, 5, 6].some((d) => on + sees + d < far + 1 && !falls(sees + d))
}
/** So fast at most: at a tight corner he is slow, and he stands where the view is and not past it. */
function slows(leg: Leg, t: Tour, at: V3): number {
  const { points, cues, tight } = leg
  let [far, most] = [flat(points[t.k], at), Infinity]
  for (let k = t.k; k < t.k + 4 && k < points.length; k++) {
    if (k > t.k) far += flat(points[k - 1], points[k])
    const view = cues.some((c, i) => c.do === 'view' && c.k === k && !t.done.includes(i))
    if (view || tight.includes(k)) most = Math.min(most, Math.sqrt((view ? 0.2 : 12) + 6.4 * far))
  }
  return most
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
    const i = leg.cues.findIndex((c, n) => t.k >= c.k + Number(c.do === 'view') && t.k <= c.k + 3 && !t.done.includes(n))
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
