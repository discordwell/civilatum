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
// (`round`, with the half a radian of its view: 40 degrees beside the way he rolls, and not 34. With what a bend and the road take off that one had seen his wheel from its tread in a quarter of all looks, a red block without its label; two art directors, 2027-01-02: "at least 25 degrees".)
export const LEVEL: Record<'rolls' | Way, Required<Stand>> = {
  rolls: { back: 8, up: 1.25, wide: 1.05, round: 0.2, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.46 },
  waits: { back: 7.8, up: 1.2, wide: 1, round: 0.26, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.48 },
  fast: { back: 8.2, up: 1.25, wide: 1.14, round: 0.22, over: 0, left: LEFT, leans: 0.3, tilt: 0.05, high: 0.435 },
  /** Off the ground there is more over him. */
  flies: { back: 8.2, up: 0.9, wide: 1.12, round: 0.12, over: 0, left: LEFT, leans: 0, tilt: 0, high: 0.43 },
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
/** With snow on his wheel (alp/places/rocks/roll.ts) it goes round him until one sees him from three quarters, by so many radians: then the face of the cheese and what sticks to its tread are in the same picture, and nobody asks what he rides on. From right behind it was a white pillar (two art directors, 2027-01-01). */
export const SNOWY = 0.33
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
const ROUND = [0, 0.15, -0.15, 0.3, -0.3, 0.44, -0.44, 0.58, -0.58] as const, FARTHER = 0.8, UP = [0, 0.8] as const, NEAR = [1, 0.84, 0.7, 0.58] as const
/** What a whole one of each costs, and what is better than that. Half as near is worth it only when the others do not do. */
const COSTS = { turn: 1.5, rise: 0.5, near: 3.4 } as const
const cost = ({ turn, rise, near }: Clearing): number => Math.abs(turn) * COSTS.turn + rise * COSTS.rise + (1 - near) * COSTS.near
/** And under a roof, where all of that does not do, in a hen house, on a stair, right up to him. */
const CLOSE: readonly Clearing[] = [0.44, 0.33].flatMap((near) => ROUND.map((turn) => ({ turn, rise: 0, near })))
const OPEN: readonly Clearing[] = UP.flatMap((rise) => [...NEAR.flatMap((near) => ROUND.map((turn) => ({ turn, rise, near }))), { turn: FARTHER, rise, near: 1 }]).sort((a, b) => cost(a) - cost(b)), INDOORS = [...OPEN, ...CLOSE]
/** And where he has been hidden for so many ticks and none of these helps, all the way round him: under the throat of an ox, between two walls. That is a cut, for the way there goes through what hides him; and it stays there for so many ticks at least. */
const AROUND: readonly Clearing[] = [0.68, 0.5].flatMap((near) => [0.9, -0.9, 1.25, -1.25, 1.6, -1.6, 2, -2, 2.45, -2.45, 2.9, -2.9].map((turn) => ({ turn, rise: 0, near }))), LOST = { from: 18, looks: 4, stays: 75, again: 20, far: 1, dear: 0.2, home: 0.12, tires: 0.0025 } as const
/** And what that counts against what one does not see of him. So little in the picture it lets pass; for less than that it does not go elsewhere; and for so many ticks it goes elsewhere only for much more than that, unless he would be hidden there. */
const DEAR = 0.2, LETS = 0.03, BETTER = 0.05, MUCH_BETTER = 0.16, STICKS = 40
/** So many of them it looks at in one look; from where it is it goes on to them in the next. With him behind something it is in a hurry, and asks only whether it sees him from there; what stands beside him it looks at once it has him. */
const LOOKS = { rule: 9, hidden: 30 } as const, /** Ticks from one look to the next (ride/eye.ts). */ LOOKED = 3
/** The box round him: 1.3 times as wide and as high as he is. What is nearer to him than that does not stand before him but beside him. */
const BOX = { wide: 0.86, over: 0.3, low: 0.55, room: 1.15 } as const
/** Seconds ahead for which a view has to be clear: it has to be there before the thing is, and takes half a second for that; and for which its first one has to be before it goes back there. */
const NOW = [0] as const, SOON = [0, 0.3, 0.6, 0.9] as const, THERE_THEN = [0, 0.45, 0.9] as const, FADES = 0.4, HOME = [0, 0.3, 0.6, 0.95] as const
/** How hard it is drawn (follows, tuning.ts): in a hurry, when he is hidden already, it is there in a quarter of a second; before something that is only coming, in half a second; and back in four fifths. It goes round him no faster than this. What only stands beside him or near the lens has time. */
const THERE = 15, BEFORE = 9, BACK = 4.6, FAST = { turn: 1.5, rise: 7, near: 3.4 } as const, BESIDES = { hard: 6, slow: 0.55 } as const
/** Something has happened, or is about to: a bell, somebody who gets on or off, a near-fall. Then it stays on the side on which he is free for so many ticks, and does not go home meanwhile. */
const HOLDS = 150, HOLDS_AT = 0.15, HAPPENS: ReadonlySet<string> = new Set(['bell', 'save', 'lift', 'lift-on', 'lift-off', 'lift-home', 'hat'])
/** The lens stands no nearer to anything than this, in metres, a wheel and a half; and right at it that counts as much as so much of him hidden. */
export const KEEPS = 3
const NEARS = 0.6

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
/** So many seconds it takes from one eye to another if it goes there softly and never turns faster than that. `round`: so far it goes round him on its way; `calmly`: about half as fast. */
export const goesIn = (a: Eye, b: Eye, round = 0, calmly = false): number => (1.5 * Math.max(Math.abs(round), apart(sub(a.aim, a.at), sub(b.aim, b.at)))) / (calmly ? CALMLY : TURNS)
/** As a place gives him back or takes him over nothing is in a hurry: from the snow to the cairn he had jumped from a third of the picture to two within four tenths of a second (an art director, 2027-01-01: "half as fast would do"). */
const CALMLY = TURNS * 0.55
/** Farther than this in one look, in metres, and farther for each tick of it, it is a cut, and there it may look anywhere. */
const CUTS = [5, 2.6] as const
const lasts = new WeakMap<State, { tick: number; eye: Eye; /** Where he was then. */ him: V3 }>(), where = (s: State): V3 => (s.fall ? s.fall.him.at : s.ride.at)
/** What one saw last, all done. And what one sees now: eye.ts says so at the very end. */
export const lastLook = (s: State): { eye: Eye; him: V3 } | undefined => { const l = seen.get(s) ?? lasts.get(s); return l && s.tick - l.tick >= 0 && s.tick - l.tick < 9 ? l : undefined }
export const looks = (s: State, eye: Eye): Eye => (lasts.set(s, { tick: s.tick, eye, him: where(s) }), eye)
/** And that is what is shown, if it is not the same (glide.ts). */
const seen = new WeakMap<State, { tick: number; eye: Eye; him: V3 }>()
export const saw = (s: State, eye: Eye): Eye => (seen.set(s, { tick: s.tick, eye, him: where(s) }), eye)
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

/** In a fall it stays where it is: as far from him as this, in metres, two wheels and a half; so high over the grass, half a wheel; and it turns after him no faster than that, in radians a second, but opens so far for him and for his helmet up there and his cheese (`spills`, compose.ts). His face stands in the air for so many
 * ticks, from so many after he has gone over: his helmet has just left him then, and he is not yet upside down. */
export const FALLS = { near: 6.5, over: 1, turns: 1.05, opens: 1.15, /** For his cheese it opens no farther than this, 48 degrees: it lies on the ground while he is still up in the air, and for both of them he had been a speck. */ wide: 0.84, /** So much of the height he takes at most, lying or sitting; there his eyes are, from the top. (A third farther off than it was, and looking down less: his feet had been cut off in the best joke of a minute, two art directors, 2027-01-02.) */ fills: 0.35, eyes: 0.55,
  /** How hard it opens, most of it within a quarter of a second, and how softly it closes again. */ back: [11, 2.6], /** So fast it goes round to where one sees his face when he runs for his wheel, in radians a second; and so many ticks before he is up there he gets his own lens back. */ round: 0.9, hops: 8, /** Out of a dive it turns more than twice as fast for so many ticks: from straight above him to level. */ rights: 50 } as const, FACE = { from: 7, stays: 18, drifts: 0.12 } as const

export interface Clear { now: Clearing; to: Clearing; v: Clearing; /** Which of the ways it looks at next. */ next: number; best: { way: Clearing; hid: number } | null; /** How much of him is behind something where it is going, 0 to 1. */ hid: number; /** Until this tick it stays on its side; and until this one with what it has chosen. */ holds: number; until: number; /** What fills the picture there at each of the times it looks at, one of them in a look. */ full: number[]; turn: number; /** So much of him is hidden where it is, whatever else there is: then it has to hurry. And so much will be in a moment: then it has half a second. */ gone: number; comes: number; /** For how many ticks he has been hidden from where it stands; and which of the places all round him it looks at next. */ lost: number; round: number }
export const FREE: Clearing = { turn: 0, rise: 0, near: 1 }
export const unclouded = (): Clear => ({ now: { ...FREE }, to: FREE, v: { turn: 0, rise: 0, near: 0 }, next: 0, best: null, hid: 0, holds: -1, until: -1, full: [], turn: 0, gone: 0, comes: 0, lost: 0, round: 0 })

/** So much higher his head is on a cheese in a coat of snow, in metres: what one asked about was his wheel, and the beam that ran into his hat nobody saw (two art directors, 2027-01-02). */
const coated = (s: State): number => (s.ride.kind === 'wheel' ? 2 * (s.ride.radius - 1) : 0)
/** How much of the box round him is behind something, seen from `eye`, 0 to 1. His feet count for less: a kerb may stand before them. `by`: so far on he will be. */
export function hides(s: State, see: Sight, eye: V3, by: V3, enough = 1): number {
  const foot = s.ride.at, top = topOfAll(s), high = top[1] - foot[1] + coated(s) + BOX.over, x = foot[0] + by[0], y = foot[1] + by[1], z = foot[2] + by[2], far = Math.hypot(eye[0] - x, eye[2] - z) || 1, rx = (eye[2] - z) / far, rz = -(eye[0] - x) / far
  let [hid, all] = [0, 0]
  for (const [up, much] of [[0.72, 1], [0.97, 1], [0.44, 1], [0, 0.35]] as const) for (const side of [0, 1, -1]) {
    all += much
    const p: V3 = [x + rx * side * BOX.wide, y + (up ? high * up : BOX.low), z + rz * side * BOX.wide], l = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2])
    if (see(eye, p) * l < l - BOX.room) hid += much
    if (hid / 10.05 > enough) return 1
  }
  return hid / all
}

/** Round his head, in metres: 0.8 wheels. Nothing is in front of that circle either, or it is at his ear in the next moment; and so much of a whole one counts for it. His feet and the ground beside them are looked after in `hides`. */
const CIRCLE = { r: 1.5, at: 2.95, counts: 0.3 } as const, RING = [[1, 0.1], [-1, 0.1], [0.74, 0.7], [-0.74, 0.7], [0, 1]] as const
/** How much of the circle round his head is behind something, 0 to 1, seen from `eye`; `by`: so far on he will be. */
export function rounds(s: State, see: Sight, eye: V3, by: V3): number {
  const x = s.ride.at[0] + by[0], y = s.ride.at[1] + by[1] + CIRCLE.at + coated(s), z = s.ride.at[2] + by[2], far = Math.hypot(eye[0] - x, eye[2] - z) || 1, rx = (eye[2] - z) / far, rz = -(eye[0] - x) / far
  let hid = 0
  for (const [a, b] of RING) { const p: V3 = [x + rx * a * CIRCLE.r, y + b * CIRCLE.r, z + rz * a * CIRCLE.r], l = Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]); if (see(eye, p) * l < l - BOX.room) hid++ }
  return hid / RING.length
}

/** What stands right behind his head, or behind whoever sits up there, is his hat: a post, a pole, up to so many metres beyond him, that stands so much nearer than what one sees so far to both sides of it (an art director, 2027-01-01: "the post behind his head"). A wall or a hill is none. It counts so little that the lens goes a step aside for it, and not round him. (`lined`, below, knows a beam and a rail as well and asks fourteen times: that is for a place somebody sets up, and this for the lens that goes along, which asks in every look.) */
const HAT = { near: 1.4, far: 15, aside: 1.7, before: 3, counts: 0.13 } as const
/** Whether he wears one, seen from `eye`, 0 to 1; `by`: so far on he will be. */
export function wears(s: State, see: Sight, eye: V3, by: V3): number {
  const top = topOfAll(s), x = s.ride.at[0] + by[0] - eye[0], z = s.ride.at[2] + by[2] - eye[2], far = Math.hypot(x, z) || 1, [rx, rz] = [-z / far, x / far]
  // How far beyond him something is, 0 to 1 of those metres.
  const beyond = (y: number, aside: number): number => {
    const at = (d: number): V3 => { const k = 1 + d / far; return [eye[0] + x * k + rx * aside, eye[1] + (y - eye[1]) * k, eye[2] + z * k + rz * aside] }
    return see(at(HAT.near), at(HAT.far))
  }
  // His own head, and whoever sits highest, if somebody does.
  const head = s.ride.at[1] + by[1] + CIRCLE.at + coated(s) + 0.3, gap = HAT.before / (HAT.far - HAT.near)
  for (const y of top[1] + by[1] > head + 1.2 ? [head, top[1] + by[1] - 0.2] : [head]) { const it = beyond(y, 0) + gap; if (it < 1 + gap && beyond(y, HAT.aside) >= Math.min(1, it) && beyond(y, -HAT.aside) >= Math.min(1, it)) return 1 }
  return 0
}

/** A box round his head and his hats, a quarter of his wheel larger on each side: what has an edge in it beyond him, no farther off than so many metres, is a bar through his hat, a rail behind the frog, the end of a wall beside his ear; what lies farther off is soft in the picture (two art directors, 2027-01-02: "without his face, or with a bar behind his
 * head, there is no picture, however good the place"). One looks past him at eight points of its rim, from below his left ear over the top to below the right one, and where two that are neighbours meet something in different distances there is an edge between them. One is the corner of something; it counts as much as that, and two and more as all of it. Which shoulder the lens stands at goes by this (ride/eye.ts, `sides`), and not what it does in a hurry (`clears`): that had set out for somewhere else half as often again, now for this post and now for that one. */
const BARS = { aside: 1.45, low: -0.7, over: 0.45, from: 0.9, deep: 17, more: 1, part: 0.3, one: 0.6 } as const, RIM = [[-1, 0], [-1, 0.5], [-1, 1], [-0.36, 1], [0.36, 1], [1, 1], [1, 0.5], [1, 0]] as const
const SKY_ = 99
/** How much of that there is, 0 to 1, seen from `eye`; `by`: so far on he will be. */
export function bars(s: State, meets: Meets, eye: V3, by: V3): number {
  const top = topOfAll(s), y0 = s.ride.at[1] + by[1] + CIRCLE.at + coated(s), high = Math.max(1.2, top[1] + by[1] - y0) + BARS.over, x = s.ride.at[0] + by[0], z = s.ride.at[2] + by[2], far = Math.hypot(eye[0] - x, eye[2] - z) || 1, rx = (eye[2] - z) / far, rz = -(eye[0] - x) / far, l = Math.hypot(far, eye[1] - y0) || 1, k = BARS.from / l, q = BARS.deep / l
  let edges = 0, was = -1
  for (const [a, u] of RIM) {
    const p: V3 = [x + rx * a * BARS.aside - eye[0], y0 + BARS.low + (high - BARS.low) * u - eye[1], z + rz * a * BARS.aside - eye[2]], d = meets([eye[0] + p[0] * (1 + k), eye[1] + p[1] * (1 + k), eye[2] + p[2] * (1 + k)], [eye[0] + p[0] * (1 + q), eye[1] + p[1] * (1 + q), eye[2] + p[2] * (1 + q)])
    // (Nothing at all is as far as the sky.)
    const is = d < (BARS.deep - BARS.from) * 0.97 ? d : SKY_
    if (was >= 0 && Math.abs(is - was) > BARS.more + BARS.part * Math.min(is, was)) edges++
    was = is
  }
  return edges > 1 ? 1 : edges * BARS.one
}

/** His wheel from its tread is a red block: nearer than 28 degrees to the way he rolls the lens had better not stand, before him or behind him, or one sees neither the label nor the open strip (two art directors, 2027-01-02). So much it counts to stand right behind it. */
const TREAD = { from: 0.49, counts: 0.24 } as const
function treads(s: State, eye: V3, by: V3): number {
  const r = s.ride, gone = Math.hypot(by[0], by[2]), yaw = gone > 1 ? r.yaw + 2 * wrap(Math.atan2(-by[2], by[0]) - r.yaw) : r.yaw, off = Math.abs(wrap(Math.atan2(r.at[2] + by[2] - eye[2], eye[0] - r.at[0] - by[0]) - yaw))
  return r.v < 1 ? 0 : clamp(1 - Math.min(off, Math.PI - off) / TREAD.from) * TREAD.counts
}

/** What runs on behind his head is no wall and no hill, but thin: of so many looks past his head, in a ring so far round it, in metres, and on for so many metres more, two stretches meet something that is much nearer than what is behind the others. A beam, a rail, a trunk: it grows out of his hat or goes into his eye, whichever way it lies
 * ("trunks and boards right behind his head in all six", two art directors, 2027-01-02). For whoever sets up a place for a lens, and for the checks. */
const LINE = { looks: 14, r: 1.25, from: 0.9, deep: 13, nearer: 0.7, most: 0.6 } as const
/** How far it is to what is there, from the one point to the other; the ground and the floor he is on are as far as nothing. */
export type Meets = (a: V3, b: V3) => number
export const lined = (s: State, meets: Meets, eye: V3): boolean => touched(s, meets, eye) === 1
/** The same as a number: 1 is such a line; less than that, something like it only comes up to his head from one side, and is at so much of it. */
export function touched(s: State, meets: Meets, eye: V3): number {
  const o: V3 = [s.ride.at[0], s.ride.at[1] + CIRCLE.at + coated(s), s.ride.at[2]], d = sub(o, eye), l = Math.hypot(...d) || 1, flat = Math.hypot(d[0], d[2]) || 1, right: V3 = [-d[2] / flat, 0, d[0] / flat], up: V3 = [(-d[0] * d[1]) / flat / l, flat / l, (-d[2] * d[1]) / flat / l]
  const all = Array.from({ length: LINE.looks }, (_, i) => {
    const a = (i / LINE.looks) * Math.PI * 2, x = Math.cos(a) * LINE.r, y = Math.sin(a) * LINE.r, p = sub([o[0] + right[0] * x + up[0] * y, o[1] + up[1] * y, o[2] + right[2] * x + up[2] * y], eye), k = 1 + LINE.from / l, q = k + LINE.deep / l
    return LINE.from + meets([eye[0] + p[0] * k, eye[1] + p[1] * k, eye[2] + p[2] * k], [eye[0] + p[0] * q, eye[1] + p[1] * q, eye[2] + p[2] * q])
  }), mid = [...all].sort((a, b) => a - b)[LINE.looks >> 1]!, near = all.map((k) => k < LINE.nearer * mid), n = near.filter(Boolean).length
  return n >= LINE.most * LINE.looks ? 0 : n > 1 && near.filter((is, i) => is && !near.at(i - 1)).length > 1 ? 1 : (0.9 * n) / LINE.looks
}

/** Across the picture beside him, in parts of the way to him, and over its middle: looks that should get farther than three quarters of the way. Of eighteen one may be stopped; what stops more of them is a post over a sixth of the picture, and nobody looks at him any more. */
const BESIDE = [-0.62, -0.36, 0.3, 0.5, 0.7, 0.9] as const, OVER = [0.34, 0.06, -0.2] as const, FULL = { far: 0.78, lets: 0.06, counts: 1 } as const
/** A post that goes by is there for a moment only, and after it comes the next one: it looks so many seconds on from where it is at home, and from anywhere else. */
const PASSING = [0, 0.4, 0.8] as const, THEN = [0.25, 0.5, 0.75] as const, NONE: readonly number[] = []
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

/** What a picture from `eye` is the worse for, though one sees him in it: what the lens would stand too near to, what he would wear for a hat, what comes into the circle round his head, and what fills the picture beside him. What costs least is asked first, and from `enough` on nobody asks for the rest. */
export function spoils(s: State, see: Sight, stops: Stops, close: (p: V3, him: V3) => number, eye: V3, by: V3, enough = Infinity): number {
  let n = close(eye, [s.ride.at[0] + by[0], s.ride.at[1] + by[1] + 1.9, s.ride.at[2] + by[2]]) * NEARS
  if (n < enough) n += wears(s, see, eye, by) * HAT.counts
  if (n < enough) n += rounds(s, see, eye, by) * CIRCLE.counts
  return n < enough ? n + fills(s, stops, eye, by) : n
}

/**
 * A look for a clear view. `at` says where the eye would be for a way, so many seconds on, and `by` where he will be then; `close`: how near it would stand to something, 0 to 1. What is hidden, what fills the picture, what it stands too near to, and what the way itself costs are
 * one sum, and the least of them is where it goes. It stays where it is as long as nothing is much better, and once it has set out it does not think of something else at once: among the boulders it had wanted to go elsewhere five times a second.
 */
export function clears(c: Clear, s: State, see: Sight, stops: Stops, at: (way: Clearing, t: number) => V3, by: (t: number) => V3, inside: (p: V3) => boolean, close: (p: V3, him: V3) => number, roof = false, firm = see): void {
  const ways = roof ? INDOORS : OPEN
  const hid = (way: Clearing, times: readonly number[], enough = 1): number => {
    let most = inside(at(way, 0)) ? 1 : 0
    // What is farther off in time is less certain.
    for (const t of times) { if (most >= enough) break; most = Math.max(most, hides(s, see, at(way, t), by(t), enough) * (1 - FADES * t)) }
    return most
  }
  const full = (way: Clearing, t: number, enough?: number): number => spoils(s, see, stops, close, at(way, t), by(t), enough)
  /** Going aside for something it had gone behind him, in two looks of five. At home that is no reason to set out: as he turns it comes round by itself. */
  const behind = (way: Clearing): number => (way.turn ? treads(s, at(way, 0.3), by(0.3)) : 0)
  /** All of that but what the way costs. Where much of him is hidden nobody asks for the rest. */
  const poor = (way: Clearing, times: readonly number[], fulls: readonly number[], enough: number): number => {
    let most = hid(way, times, Math.min(1, enough)), f = 0
    if (most < Math.min(enough, MUCH)) for (const t of fulls) { if (most + f >= enough) break; f = Math.max(f, full(way, t, enough - most)) }
    return Math.min(1, most + f)
  }
  /** Whether something thick lies between where it is and there, round him. */
  const stone = (to: Clearing): boolean => {
    if (s.fall || Math.abs(c.now.turn - to.turn) < SLIDES) return false
    const [a, m, b] = [0, 0.5, 1].map((u) => at({ turn: c.now.turn + (to.turn - c.now.turn) * u, rise: c.now.rise + (to.rise - c.now.rise) * u, near: c.now.near + (to.near - c.now.near) * u }, 0)) as [V3, V3, V3]
    return through(see, a, m, b)
  }
  const home = c.to === FREE, again = (): void => void Object.assign(c, { next: 0, best: null })
  if (s.ride.kind === 'wheel' && s.ride.trouble) c.holds = s.tick + HOLDS
  for (let i = s.moments.length - 1, m; (m = s.moments[i]) && s.tick - m.tick < 6; i--) if (HAPPENS.has(m.kind)) c.holds = m.tick + HOLDS
  const fulls = home ? PASSING : THEN
  c.turn = (c.turn + 1) % fulls.length
  c.full[c.turn] = full(c.to, fulls[c.turn]!)
  // Hidden where it stands, and not only where it wants to go.
  c.lost = s.ride.kind === 'wheel' && hides(s, firm, at(c.now, 0), by(0), 0.5) >= 0.5 ? c.lost + LOOKED : 0
  if (c.lost >= LOST.from) return around(c, s, hid)
  c.round = 0
  const now = hid(c.to, NOW), comes = Math.max(now, hid(c.to, SOON)), here = Math.min(1, comes + Math.max(...c.full.filter((f) => f !== undefined))), own = here + Math.min(cost(c.to) * DEAR, LOST.dear) + behind(c.to), hurries = comes > 0.1
  Object.assign(c, { hid: here, gone: now, comes })
  // To the other side of something thick it goes with a cut, also if that has come between the two only on its way: past the chimney it had gone through the chimney, and for a quarter of a second he stood in a round hole in the stone (two art directors, 2027-01-02).
  const within = inside(at(c.now, 0))
  if (now < MUCH && (within || stone(c.to))) Object.assign(c, { now: { ...c.to }, v: { turn: 0, rise: 0, near: 0 }, until: s.tick + LOST.stays })
  // It has only just cut to there: not two cuts one after the other.
  if (Math.abs(c.now.turn) > LOST.far && s.tick < c.until && now < 0.6) return again()
  if ((home && here < LETS) || (!hurries && s.tick < c.holds && here < HOLDS_AT)) return again()
  // And from such a place it goes only to one from which one sees him; the longer it has been there the less it asks for.
  const lets = Math.abs(c.now.turn) > LOST.far && now < 0.6 ? Math.min(0.4, LOST.home + Math.max(0, s.tick - c.until) * LOST.tires) : own - (!hurries && s.tick < c.until ? MUCH_BETTER : BETTER)
  // The cheapest first: what costs more than the best of them is worth nobody has to ask for.
  for (let n = 0; n < (hurries ? LOOKS.hidden : LOOKS.rule); n++) {
    const way = ways[c.next], dear = way ? cost(way) * DEAR + behind(way) : Infinity, bound = Math.min(c.best?.hid ?? Infinity, lets)
    // (Behind him it costs more, and the next of them may be to his side.)
    if (!way || cost(way) * DEAR >= bound) {
      const { best } = c
      if (!best || best.hid >= lets) return again()
      const to = cost(best.way) ? best.way : FREE, cuts = (Math.abs(c.now.turn) > LOST.far && Math.abs(to.turn - c.now.turn) > LOST.far) || within || stone(to)
      return void Object.assign(c, { to, hid: Math.max(0, best.hid - cost(best.way) * DEAR - behind(best.way)), next: 0, best: null, full: [], until: s.tick + STICKS, ...(cuts && { now: { ...to }, v: { turn: 0, rise: 0, near: 0 } }) })
    }
    c.next++
    if (dear >= bound) continue
    const first = !cost(way), k = poor(way, first ? HOME : THERE_THEN, hurries ? NONE : first ? PASSING : THEN, bound - dear)
    if (k + dear < bound) c.best = { way, hid: k + dear }
  }
}

/** Whether something thicker than that lies between two points, in metres: not a post, a rail or a board. And over less of a turn than that, in radians, it only slides a little. */
const THICK = 1.5, SLIDES = 0.2
/** `by`: a point of the way, for it goes round him and not straight on. Where one comes upon something from the one end, and where from the other. */
function through(see: Sight, a: V3, by: V3, b: V3): boolean {
  const on = (p: V3, q: V3, u: number): V3 => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u, p[2] + (q[2] - p[2]) * u], first = (p: V3, q: V3): V3 | null => { const u = see(p, by); if (u < 1) return on(p, by, u); const v = see(by, q); return v < 1 ? on(by, q, v) : null }
  const from = first(a, b), to = from && first(b, a)
  return !!from && !!to && Math.hypot(...sub(from, to)) > THICK
}

/** A few of AROUND in each look; the first from which one sees all of him, or else the best of them if it is much better than here. */
function around(c: Clear, s: State, hid: (way: Clearing, times: readonly number[], enough?: number) => number): void {
  for (let n = 0; n < LOST.looks && c.round < AROUND.length; n++, c.round++) {
    const way = AROUND[c.round]!, k = hid(way, [0, 0.35], c.best ? c.best.hid : 1)
    if (!c.best || k < c.best.hid) c.best = { way, hid: k }
    if (k < 0.04) c.round = AROUND.length
  }
  if (c.round < AROUND.length) return
  const { best } = c
  Object.assign(c, { round: 0, best: null, next: 0, lost: -LOST.again })
  if (best && best.hid < 0.45) Object.assign(c, { to: best.way, now: { ...best.way }, v: { turn: 0, rise: 0, near: 0 }, hid: best.hid, gone: best.hid, comes: best.hid, full: [], until: s.tick + LOST.stays, holds: s.tick + LOST.stays })
}

/** And it goes there: in a hurry if he is hidden, and at leisure if only something stands beside him, or it turned to and fro with each post of a fence. */
export function goesClear(c: Clear, dt: number): void {
  const hurries = c.gone > 0.05, comes = c.comes > 0.05, hard = hurries ? THERE : comes ? BEFORE : cost(c.to) < cost(c.now) - 0.02 ? BACK : BESIDES.hard, slow = hurries || comes ? 1 : BESIDES.slow
  for (const k of ['turn', 'rise', 'near'] as const) {
    const [to, v] = follows(c.now[k], c.v[k], c.to[k], hard, dt), most = FAST[k] * slow * dt, step = clamp(to - c.now[k], -most, most)
    c.now[k] += step
    c.v[k] = Math.abs(to - c.now[k]) > 1e-9 && step === to - c.now[k] ? v : clamp(v, -FAST[k] * slow, FAST[k] * slow)
  }
}
