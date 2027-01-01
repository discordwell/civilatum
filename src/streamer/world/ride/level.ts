import { heightAt } from '../solid'
import type { Eye, State, V3, World } from '../types'
import { LEFT } from './compose'
import type { Stand, Way } from './eye'
import { topOfAll } from './frame'
import type { Sight } from './sight'
import { orbit } from './swing'
import { clamp, follows, wrap } from './tuning'

// How the eye stands where the map says `level` (MapDef.level: the alp). On the island it is low and looks up at him. Here it is a hand over his eyes and looks down a little: so the horizon is two fifths from the top, his head stands on it, and one sees how far
// one can see ("the lens looks at the floor", an art director, 2027-01-01). Uphill and down it goes along with the land by a part of it, and where he stands in the picture stays the same (compose.ts). And nothing stands between the two: it looks for a clear view of a box round him, and goes
// nearer, up or round him for it, whichever is least (`clears`). What is not solid, and what it cannot get round, the painter leaves out (draw/strip.ts).
//
// ride/eye.ts asks; nothing here is asked by the rules.

/** Where it stands for each way he can be (STANDS in eye.ts, which is the island's). `up` is over his heart: his eyes are a metre over that, and it looks down at them by a little. `high`: so much of the picture he takes, from his helmet to the ground; how wide the lens is and how far it
 * looks down comes out of that (compose.ts). */
export const LEVEL: Record<'rolls' | Way, Required<Stand>> = {
  rolls: { back: 8, up: 1.25, wide: 1.05, round: 0.1, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.46 },
  waits: { back: 7.8, up: 1.2, wide: 1, round: 0.22, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.48 },
  fast: { back: 8.2, up: 1.25, wide: 1.14, round: 0.12, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.435 },
  /** Off the ground there is more over him. */
  flies: { back: 8.2, up: 0.9, wide: 1.12, round: 0, over: 0, left: LEFT, leans: 0, tilt: 0, high: 0.43 },
  backs: { back: 8.2, up: 1.9, wide: 1.14, round: -0.1, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.43 },
  topples: { back: 5.6, up: 0.8, wide: 1.06, round: 0.38, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.54 },
}
/** Down a hill it goes along with the slope by so much of it, and is higher for that. */
export const SLOPES = { down: 0.2 } as const
/** Uphill the hill itself is the horizon. It lies at least so far from the top of the picture, and for that the lens goes down, no lower over his heart than `low`: he stays where he is in the picture, and there is the crest and the sky over it. */
export const SKY = { top: 0.31, low: -1.5 } as const
/** How high over his heart it has to be for that: `line` is how steep up one looks at the edge of the land (skyline), `back` how far from him it is, `t` half of how high the picture is a metre off; his eyes lie at `eyes` in it. */
export const underSky = (line: number, back: number, t: number, eyes: number): number => HIGHEST.eyes + back * Math.tan(clamp(Math.atan((1 - 2 * SKY.top) * t) - line - Math.atan((1 - 2 * eyes) * t), -0.9, 0.9))
/** Over his heart it is no higher than his eyes and so much more for each metre it is away: from there it looks down by thirteen degrees. Only the ground may lift it farther. */
export const HIGHEST = { eyes: 0.95, more: 0.13 } as const
/** Nearer to him, for a clear view, he is larger for a while: by so much at most, or the lens would have to open as it comes. */
export const CLOSER = 0.22
/** Less of what moves him to and fro across the picture on the island (SWAYS, VIEW.turns in eye.ts). */
export const QUIET = 0.4
/** But along a road that is long he is now a little larger and now a little smaller, by such a part, and one sees him more from behind and more from the side, by so many radians, both by where he is: else he was like one sticker on many pictures (a stranger, 2027-01-01). */
export const WANDERS = { high: 0.045, round: 0.09, metres: 38 } as const
/** Down something steep the ground right behind him is higher than he is: the lens comes round to his side, from so steep on, by so much for each of it, and by no more than that. */
export const ASIDE = { from: 0.1, by: 1.1, most: 0.45 } as const
/** The ground lifts it by no more than this; where that is not enough it goes elsewhere. Beside the stairs in the cliff it had gone up by four metres and down again within a second. And from a cheese in a coat of snow it is so much farther, for each metre that it is larger. */
export const LIFTS = 1.7, COAT = 2.6
/** How steep up one looks at the land's own edge against the sky, in radians, from a point and one way: below nought where it falls away. What is nearer than he is does not count. */
export function skyline(w: World, at: V3, yaw: number): number {
  const all: number[] = []
  for (const aside of [-0.3, 0, 0.3]) {
    const x = Math.cos(yaw + aside), z = -Math.sin(yaw + aside)
    let most = -0.3
    for (let d = 10; d < 130; d *= 1.17) { const y = heightAt(w.land, at[0] + x * d, at[2] + z * d); if (y === y) most = Math.max(most, (y + 0.5 - at[1]) / d) }
    all.push(Math.atan(most))
  }
  // Where it is lowest there is sky enough.
  return (all[0]! + all[1]! + all[2]! - Math.min(...all)) / 2
}
/** With him it leans by no more than this: three degrees. */
export const LEVEL_LEANS = 0.052
/** And never turns faster than this, in radians a second: 110 degrees. */
export const TURNS = 1.92

/** Where it goes for a clear view: round him, in radians; up, in metres; and nearer, as a part of the way. */
export interface Clearing { turn: number; rise: number; near: number }
const ROUND = [0, 0.15, -0.15, 0.3, -0.3, 0.44, -0.44, 0.58, -0.58] as const, UP = [0, 0.8] as const, NEAR = [1, 0.84, 0.7, 0.58] as const
/** What a whole one of each costs, and what is better than that. Half as near is worth it only when the others do not do. */
const COSTS = { turn: 1.5, rise: 0.5, near: 3.4 } as const
const cost = ({ turn, rise, near }: Clearing): number => Math.abs(turn) * COSTS.turn + rise * COSTS.rise + (1 - near) * COSTS.near
/** And under a roof, where all of that does not do, in a hen house, on a stair, right up to him. */
const CLOSE: readonly Clearing[] = [0.44, 0.33].flatMap((near) => ROUND.map((turn) => ({ turn, rise: 0, near })))
const OPEN: readonly Clearing[] = UP.flatMap((rise) => NEAR.flatMap((near) => ROUND.map((turn) => ({ turn, rise, near })))).sort((a, b) => cost(a) - cost(b)), INDOORS = [...OPEN, ...CLOSE]
/** And what that counts against what one does not see of him, where there is no clear view: the painter takes away what is left between them, so it does not come right up to him for it. */
const DEAR = 0.2
/** So many of them it looks at in one look; from where it is it goes on to them in the next. With him behind something it is in a hurry, and asks only whether it sees him from there; what stands beside him it looks at once it has him. */
const LOOKS = { rule: 14, hidden: 38 } as const
/** The box round him: 1.3 times as wide and as high as he is. What is nearer to him than that does not stand before him but beside him. */
const BOX = { wide: 0.86, over: 0.3, low: 0.55, room: 1.15 } as const
/** Seconds ahead for which a view has to be clear; and for which its first one has to be before it goes back there. */
const SOON = [0, 0.3] as const, HOME = [0, 0.25, 0.5, 0.85] as const, STAYS = [0, 0.3, 0.6] as const
/** It is there in a quarter of a second, and back in four fifths: how hard it is drawn (follows, tuning.ts); and it goes round him no faster than this. */
const THERE = 15, BACK = 4.6, FAST = { turn: 1.5, rise: 7, near: 3.4 } as const, BESIDES = { hard: 5, slow: 0.4 } as const

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
/** How far one has to turn from one way to look to the other, in radians. */
export function apart(a: V3, b: V3): number {
  return Math.acos(clamp((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b) || 1), -1, 1))
}
/** From one way to look to another, no farther than so many radians. */
export function turned(from: V3, to: V3, most: number): V3 {
  const a = Math.hypot(...from) || 1, b = Math.hypot(...to) || 1, off = apart(from, to)
  if (off <= most || off < 1e-4) return to
  const u = ((Math.sin(off - most) / Math.sin(off)) * b) / a, v = Math.sin(most) / Math.sin(off)
  return [from[0] * u + to[0] * v, from[1] * u + to[1] * v, from[2] * u + to[2] * v]
}
/** So many seconds it takes from one eye to another if it goes there softly and never turns faster than that. `round`: so far it goes round him on its way. */
export const goesIn = (a: Eye, b: Eye, round = 0): number => (1.5 * Math.max(Math.abs(round), apart(sub(a.aim, a.at), sub(b.aim, b.at)))) / TURNS
/** Farther than this in one look, in metres, and farther for each tick of it, it is a cut, and there it may look anywhere. */
const CUTS = [5, 2.6] as const
const lasts = new WeakMap<State, { tick: number; eye: Eye; /** Where he was then. */ him: V3 }>(), where = (s: State): V3 => (s.fall ? s.fall.him.at : s.ride.at)
/** What one saw last, all done. And what one sees now: eye.ts says so at the very end. */
export const lastLook = (s: State): { eye: Eye; him: V3 } | undefined => { const l = lasts.get(s); return l && s.tick - l.tick >= 0 && s.tick - l.tick < 9 ? l : undefined }
export const looks = (s: State, eye: Eye): Eye => (lasts.set(s, { tick: s.tick, eye, him: where(s) }), eye)
/** Where it would have been in the last look, had nothing held it back. */
const asked = new WeakMap<State, V3>()
/** How far round him it is, as an angle on the map. */
const bearing = (at: V3, him: V3): number => Math.atan2(at[2] - him[2], at[0] - him[0])
/** Nor does it open or close faster than this, in radians a second. */
const OPENS = { opens: 0.75, closes: 0.5 } as const
/** What it may hang back by, in radians, and how soon it makes up for more than that, a second: he goes before that. */
const LAGS = 0.38, CATCHES = 6
/** Last of all: whoever lent it, it does not turn faster than that, or somebody who only watches gets seasick. `free`: a picture that a game has set up for itself. `own`: it is his own, or on its way back to that: then it goes round him no faster either.
 * Behind him, round a post and back from the eye of a place, all at once, that had been 250 degrees a second (a stranger, 2027-01-01). */
export function steady(s: State, e: Eye, free: boolean, own = false): Eye {
  const was = lasts.get(s), gone = was ? s.tick - was.tick : 0, before = asked.get(s)
  // Whether it is a cut says where it would be from one look to the next, and not how far it has fallen behind that: more than five metres behind it had jumped after it all at once.
  const cuts = !before || e.take !== was?.eye.take || Math.hypot(...sub(e.at, before)) > Math.max(CUTS[0], CUTS[1] * gone)
  asked.set(s, e.at)
  if (!was || free || gone < 0 || gone > 30 || cuts) return e
  let to = e
  if (own && !s.fall && !e.both) {
    const by = wrap(bearing(e.at, where(s)) - bearing(was.eye.at, was.him)), most = TURNS * (gone / 60)
    to = orbit(e, where(s), clamp(by, -most, most) - by)
  }
  const way = sub(to.aim, to.at), last = sub(was.eye.aim, was.eye.at), goes = turned(last, way, (TURNS + CATCHES * Math.max(0, apart(last, way) - LAGS)) * (gone / 60))
  // Whoever falls it opens for at once, or he is out of the picture.
  const wide = s.fall ? to.wide : clamp(to.wide, was.eye.wide - OPENS.closes * (gone / 60), was.eye.wide + OPENS.opens * (gone / 60))
  return goes === way && wide === to.wide ? to : { ...to, wide, aim: [to.at[0] + goes[0], to.at[1] + goes[1], to.at[2] + goes[2]] }
}
/** How little one likes a picture of two (isle/pair.ts) here: it looks down at them by more than that, or the horizon is not in the upper half of it. */
export function tips(e: Eye): number {
  const d = sub(e.aim, e.at), down = -Math.atan2(d[1], Math.hypot(d[0], d[2])), high = 0.5 - Math.tan(down) / Math.tan(e.wide / 2) / 2
  return 5 * Math.max(0, down - 0.17) + 4 * Math.max(0, 0.28 - high) + 3 * Math.max(0, high - 0.52)
}

/** In a fall it stays where it is: as far from him as this, in metres, two wheels and a half; so high over the grass, half a wheel; and it turns after him no faster than that, in radians a second, but opens so far for him. His face stands in the air for so many ticks, from so
 * many after he has gone over: his helmet has just left him then, and he is not yet upside down. */
export const FALLS = { near: 5, over: 1, turns: 1.05, opens: 1.15 } as const, FACE = { from: 7, stays: 18, drifts: 0.12 } as const

export interface Clear { now: Clearing; to: Clearing; v: Clearing; /** Which of the ways it looks at next. */ next: number; best: { way: Clearing; hid: number } | null; /** How much of him is behind something where it is going, 0 to 1, and for how many ticks. */ hid: number; since: number; /** What fills the picture there at each of the times it looks at, one of them in a look. */ full: number[]; turn: number; /** So much of him is hidden where it is, whatever else there is: then it has to hurry. */ gone: number }
const FREE: Clearing = { turn: 0, rise: 0, near: 1 }
export const unclouded = (): Clear => ({ now: { ...FREE }, to: FREE, v: { turn: 0, rise: 0, near: 0 }, next: 0, best: null, hid: 0, since: 0, full: [], turn: 0, gone: 0 })

/** How much of the box round him is behind something, seen from `eye`, 0 to 1. His feet count for less: a kerb may stand before them. `by`: so far on he will be. */
export function hides(s: State, see: Sight, eye: V3, by: V3, enough = 1): number {
  const foot = s.ride.at, top = topOfAll(s), high = (top[1] - foot[1]) + BOX.over, x = foot[0] + by[0], y = foot[1] + by[1], z = foot[2] + by[2], far = Math.hypot(eye[0] - x, eye[2] - z) || 1, rx = (eye[2] - z) / far, rz = -(eye[0] - x) / far
  let [hid, all] = [0, 0]
  for (const [up, much] of [[0.72, 1], [0.97, 1], [0.44, 1], [0, 0.35]] as const) for (const side of [0, 1, -1]) {
    all += much
    const p: V3 = [x + rx * side * BOX.wide, y + (up ? high * up : BOX.low), z + rz * side * BOX.wide], l = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])
    if (see(eye, p) * l < l - BOX.room) hid += much
    if (hid / 10.05 > enough) return 1
  }
  return hid / all
}

/** Across the picture beside him, in parts of the way to him, and over its middle: looks that should get farther than three quarters of the way. Of eighteen one may be stopped; what stops more of them is a post over a sixth of the picture, and nobody looks at him any more. */
const BESIDE = [-0.62, -0.36, 0.3, 0.5, 0.7, 0.9] as const, OVER = [0.34, 0.06, -0.2] as const, FULL = { far: 0.78, lets: 0.06, counts: 0.6 } as const
/** A post that goes by is there for a moment only, and after it comes the next one: it looks so many seconds on from where it is at home, and from anywhere else. */
const PASSING = [0, 0.4, 0.8] as const, THEN = [0, 0.4] as const, NONE: readonly number[] = []
/** From so much of him hidden on it does not count what stands beside him as well. */
const MUCH = 0.3
/** Something that stands there, and not the ground it stands on. */
export type Stops = (a: V3, b: V3) => boolean
/** How much of the picture from `eye` something before the lens fills, over what one lets pass: 0 is nothing. */
function fills(s: State, stops: Stops, eye: V3, by: V3): number {
  const x = s.ride.at[0] + by[0] - eye[0], y = s.ride.at[1] + by[1] + 1.9 - eye[1], z = s.ride.at[2] + by[2] - eye[2], far = Math.hypot(x, z)
  let n = 0
  for (const a of BESIDE) for (const b of OVER) if (stops(eye, [eye[0] + (x - z * a) * FULL.far, eye[1] + (y + far * b) * FULL.far, eye[2] + (z + x * a) * FULL.far])) n++
  return Math.max(0, n / (BESIDE.length * OVER.length) - FULL.lets) * FULL.counts
}

/**
 * A look for a clear view. `at` says where the eye would be for a way, so many seconds on, and `by` where he will be then. It stays where it is as long as it sees all of him there, and goes back when it would see him from where it likes to be for a while.
 */
export function clears(c: Clear, s: State, see: Sight, stops: Stops, at: (way: Clearing, t: number) => V3, by: (t: number) => V3, inside: (p: V3) => boolean, roof = false): void {
  const ways = roof ? INDOORS : OPEN
  const hid = (way: Clearing, times: readonly number[], enough = 1): number => {
    let most = inside(at(way, 0)) ? 1 : 0
    for (const t of times) { if (most >= enough) break; most = Math.max(most, hides(s, see, at(way, t), by(t), enough)) }
    return most
  }
  const full = (way: Clearing, t: number): number => fills(s, stops, at(way, t), by(t))
  /** What is hidden and what is full. Where much of him is hidden nobody asks for the rest. */
  const poor = (way: Clearing, times: readonly number[], fulls: readonly number[], enough = 1): number => {
    let most = hid(way, times, enough), f = 0
    if (most < Math.min(enough, MUCH)) for (const t of fulls) { if (most + f >= enough) break; f = Math.max(f, full(way, t)) }
    return Math.min(1, most + f)
  }
  const home = c.to === FREE
  const goes = (to: Clearing, hid: number): void => void Object.assign(c, { to, hid, next: 0, best: null, full: [] })
  if (!home && poor(FREE, HOME, PASSING, 0.01) === 0) return goes(FREE, 0)
  const fulls = home ? PASSING : THEN
  c.turn = (c.turn + 1) % fulls.length
  c.full[c.turn] = full(c.to, fulls[c.turn]!)
  const gone = hid(c.to, SOON), here = Math.min(1, gone + Math.max(...c.full.filter((f) => f !== undefined)))
  Object.assign(c, { hid: here, gone })
  if (here < 0.02) {
    // All of him is there; and is there something less than that, for a while? A few of them in a look.
    const own = cost(c.to)
    for (let n = 0; !home && n < 7; n++) {
      const way = ways[c.next]
      if (!way || cost(way) > own - 0.12) { c.next = 0; break }
      c.next++
      if (poor(way, STAYS, THEN, 0.02) < 0.02) return goes(way, c.hid)
    }
    return void (c.best = null)
  }
  if (!c.best) c.next = 0
  // The least of them that is clear; and where none is, the one from which one sees most of him.
  const hurries = gone > 0.1
  for (let n = 0; n < (hurries ? LOOKS.hidden : LOOKS.rule) && c.next < ways.length; n++) {
    const way = ways[c.next++]!, k = poor(way, SOON, hurries ? NONE : THEN, c.best ? Math.min(1, c.best.hid) : 1)
    if (k < 0.02) return goes(way, 0)
    if (!c.best || k + cost(way) * DEAR < c.best.hid) c.best = { way, hid: k + cost(way) * DEAR }
  }
  if (c.next < ways.length) return
  if (c.best && c.best.hid < here + cost(c.to) * DEAR - 0.06) return goes(c.best.way, c.best.hid)
  Object.assign(c, { next: 0, best: null })
}

/** And it goes there: in a hurry if he is hidden, and at leisure if only something stands beside him, or it turned to and fro with each post of a fence. */
export function goesClear(c: Clear, dt: number): void {
  const hurries = c.gone > 0.05, hard = cost(c.to) < cost(c.now) - 0.02 ? BACK : hurries ? THERE : BESIDES.hard, slow = hurries ? 1 : BESIDES.slow
  for (const k of ['turn', 'rise', 'near'] as const) {
    const [to, v] = follows(c.now[k], c.v[k], c.to[k], hard, dt), most = FAST[k] * slow * dt, step = clamp(to - c.now[k], -most, most)
    c.now[k] += step
    c.v[k] = Math.abs(to - c.now[k]) > 1e-9 && step === to - c.now[k] ? v : clamp(v, -FAST[k] * slow, FAST[k] * slow)
  }
}
