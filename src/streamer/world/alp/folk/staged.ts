import { add, clamp, dot, len, mul, smooth, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at } from '../../cast/paint'
import { heightAt } from '../../solid'
import type { Shot, State, World } from '../../types'
import { standing } from './jackdaw'
import { across, laneOf, towards, type Lane } from './lanes'
import { bearing, firstOf, fits, over, perchOf, stood } from './perches'
import { EDGE, hides, his, inside, Lens, meets, MID, reach, RIM, type Box, type In } from './picture'

// Where the jackdaw is in the picture. What she does is in the rules (shows.ts, fetch.ts); where one sees her do it is worked out here, for the picture that is being drawn: the way is the wish and the picture is the rule (two art directors, 2027-01-01: right before him she was in six of seven rejects, in
// pieces, a black thing without a head).
//
// She leads from perch to perch, and is seen sitting: on a post, a stone, or beside the way, six to twelve wheels ahead, whole, in the right third of the picture if there is a place, her head turned back to him (perches.ts). When he is four wheels away she flies on. As long as there is nothing to sit on, in a meadow as high
// as houses or round a bend, she flies ahead of him, small and beside his helmet (lanes.ts). She never comes before him nor over the edge: she comes out of the distance, whole from the first moment on, and into the distance she goes, where
// there is no room for her any more or the lens belongs to somebody else (two art directors, 2027-01-01: a scrap of wing at the upper edge in two pictures of 66, and "a whole bird can leave beautifully"). Only the very first time, with nobody looking on but whoever plays, she comes over the lens.
// And a picture that somebody has composed may have a part for her (`plays`, games/alp/shots.ts): there she is where it says.
//
// It lives beside the state, as an eye does (ride/eye.ts): it goes on by the ticks that have passed, and begins afresh with a new run. So nothing in the rules may ask where she is drawn.

/** What she is at, and where she would be if nobody looked. */
export type Wish =
  /** Ahead of him on the way, which goes on so far round to his left from where he looks, in radians; `exactly`: he is up on something narrow. */
  | { is: 'leads'; round: number; exactly: boolean; way: readonly V3[] }
  /** Beside him, where he stands: at one of these points, the first that will do. `down`: she has just let go of him and comes down there, though he rolls already, and though the lens is on its way from her to him. */
  | { is: 'waits'; on: readonly V3[]; down?: boolean }
  /** There, and nowhere else; `stays`: whoever comes by. */
  | { is: 'there'; at: V3; stays?: boolean }
  /** He lies there, or hangs: she sits where she is and looks, if she is not in the way. */
  | { is: 'looks' }
  | { is: 'away' }
  /** In a picture that somebody has composed: there, whoever's the lens is; `side`: to which side of the picture she looks, 1 its right; and the tick since which. */
  | { is: 'plays'; at: V3; side: number; since: number }

/** Where she may seek a place for herself. */
type Seeks = Exclude<Wish, { is: 'plays' }>

/** How one sees her. */
export interface Staged {
  frame: Frame
  /** The middle of her. */
  mid: V3
  /** 1 she flies, 0 she stands. */
  flies: number
  /** How hard she strokes; how far her wings are drawn in; and how far her feet hang down. */
  works: number
  tuck: number
  feet: number
  /** How many strokes she has made. */
  flap: number
}

/** In metres at him: so near to his outline she sits, a quarter of a wheel and his whiskers; and flies, half a wheel. */
const CLEAR = { sits: 0.7, flies: 1.3 } as const
/** So near she lets him come, in metres, four wheels; and if there is nowhere else to go, so near. A place to sit is so much farther than that, and by so many seconds of his. */
const NEAR = { at: 10.4, last: 5.5, more: 2, soon: 0.7 } as const
/** Farther round from the way than that she shows him a wrong one where she sits. Where it goes on behind him she is so far round, on that side, and draws him round; and stays on that side until it is well before him. */
const WRONG = 0.5, SEEN = 1.05, BEHIND = { from: 1.3, keeps: 2.1 } as const
/** Where the way leads out of the picture, as in every bend, she looks for a perch on that side: so far across the picture, and so many metres before the lens. */
const ASIDE = 0.58, THERE = 34
/** Ticks for which the lens has to belong to somebody else before she goes; between two looks for a place; so long she looks in vain for a lane before she is gone; so long she is gone; so long she flies at least before she sits down again; and sits, although the way has gone elsewhere; and beside him, although he looks elsewhere. */
const LENT = 6, LOOKS = 7, VAIN = 75, RESTS = 30, FLIES = 20, SITS = 40, STAYS = 90
/** So fast he rides away, in metres a second. */
const ROLLS = 3
/** So near she sits at the least where he stands and beside him is no place, in metres. */
const LEAST = 7
/** To a perch she is so long in the air, in seconds: by how far it is, at a metres a second; from far off a little longer. */
const AIRBORNE = { least: 0.5, most: 1, fast: 36, far: 2 } as const
/** So fast she gives way to him and to the edge; and so much of a flight to a perch is over when she comes back to it, for where she sits down she is nearer to him than where she flies. */
const YIELDS = 20, BACK = 0.7
/** In her lane: how stiffly she keeps to it, across the picture, up it and away from it, and how fast she is at most. (A jackdaw flies two hundred of these metres in a second.) */
const STIFF = [10, 7.6, 4.8] as const, MOST = [4, 3.2, 68] as const
/** So far round from straight away she flies, in radians; and so far across the picture, in halves of it within half a second, she has to go before she turns to the other side. */
const ACROSS = [1.15, 1.6] as const, TURNS = 0.3, /** Into the distance she goes in three-quarter view, and out of it she comes breast first. */ AWAY = 0.8, TOWARDS = 2.15
/** So far before the lens at the most, in metres, she goes over his head where he is high in the picture. Is there no room for her even so, she goes out of the picture after so many ticks, and comes in again on his other side: she had hung beside him on the wrong one. */
const OVER = 48, WRONGLY = 40
/** From so far off she comes, in metres before the lens, a dot over there; so much nearer she is by then each second, and so much higher in the picture she begins, in halves of it. Nothing may stand before her there, or else she comes as far off as one sees: then over the upper edge, so fast. */
const DEEP = { far: 150, fast: 135, high: [0.16, 0.3, 0.45] } as const, COMES = 4.2
/** And so she goes: up and away on her side of him, at last as fast as that, in metres a second; how soon she is, and how soon she is as high as that; and so far off she is gone. */
const GOES = { fast: 210, soon: 1.75, high: 0.52, rises: 3, far: 190 } as const
/** Her great entrance, once: when he has not seen her yet; from over the lens, so many metres before it, and so high, in halves of the picture, that her shadow is there a quarter of a second before her; so fast away from the lens, in metres a second, for so many seconds, and then to her place. */
const SWEEP = { near: 7, high: 2.3, slow: 6, over: 0.42 } as const
/** Strokes in a second: as she rises, in her lane, and before she sits down; and for so many seconds she is at it as she rises. Her feet hang down for the first of them, and with the second she draws them up. */
const STROKES = { rises: 3.3, flies: 1.9, lands: 2.9, for: 0.9 } as const
/** Farther than that, in metres, she is so small that it does not matter where she sits. */
const SMALL = 34

interface Play {
  tick: number
  /** `sits`: on her seat. `lands`: on her way there. `flies`: in her lane. `goes`: out of the picture. `out`: she is not in it. */
  is: 'sits' | 'lands' | 'flies' | 'goes' | 'out'
  since: number
  asked: number
  seat: V3 | null
  lane: Lane | null
  /** In which direction from him the way goes on, as the world has it; and to which side of him, 1 his left, as long as that is behind him. */
  way: number
  side: number
  /** For so many ticks no lane has been free; and she has been on the wrong side of him, and no way over his head. */
  vain: number
  wrongly: number
  /** She goes over his head: there she sails, for with her wings up she would be as high again. */
  passes: boolean
  /** The middle of her, and how fast that goes, in metres. */
  mid: V3
  v: V3
  /** In the picture: across it, up it, and how many metres before the lens; and how fast that changes. Where across it her way was a moment ago, and how fast it drifts. */
  at: [number, number, number]
  slides: [number, number, number]
  goal: number
  drifts: number
  /** To a perch: where this flight began, how fast, and how many seconds it takes. */
  from: V3
  off: V3
  long: number
  /** So far beside that flight she is, across the picture and up it, because of him or the edge. */
  aside: [number, number]
  yaw: number
  turns: number
  bank: number
  nod: number
  /** The lens a picture ago. */
  eye: V3
  aim: V3
  /** Her strokes, and how many they were when she rose. */
  beats: number
  rose: number
  /** When she swept over it, and the tick of this sweep, or 0; she is coming in and not whole yet; when one saw her last. */
  swept: number
  sweeps: number
  comes: boolean
  shown: number
  /** For so many ticks the lens has belonged to somebody else. */
  lent: number
}
const plays = new WeakMap<State, Play>()
/** The middle of her where whoever plays saw her last; null: she is not in the picture. For the checks: their hands go where a hand would. */
export const seenAt = (s: State): V3 | null => { const p = plays.get(s); return p && p.shown === s.tick ? p.mid : null }
/** She is in the air, and near: then nobody else is (meadow.ts, flyers.ts), for two in the air are one too many to look at. */
export const fliesNear = (s: State): boolean => { const p = plays.get(s); return !!p && s.tick - p.shown < 30 && p.is !== 'sits' && len(sub(p.mid, p.eye)) < 45 }
/** And what she is at there. */
export const playOf = (s: State): Readonly<Play> | undefined => plays.get(s)

const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const ease = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt))
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const go = (p: Play, is: Play['is']): void => { p.is = is; p.since = p.tick; p.vain = 0; p.wrongly = 0; p.passes = false; p.goal = NaN }
const anew = (s: State, shot: Shot, mid: V3, yaw: number, was?: Play): Play => ({
  tick: s.tick, is: 'out', since: s.tick, asked: -99, seat: null, lane: null, way: NaN, side: 0, vain: 0, wrongly: 0, passes: false, mid, v: [0, 0, 0], at: [0, 2, 30], slides: [0, 0, 0], goal: NaN, drifts: 0, from: mid, off: [0, 0, 0], long: 1, aside: [0, 0], yaw, turns: 0, bank: 0, nod: 0, beats: 0, rose: 0,
  eye: shot.at, aim: shot.aim, swept: was && was.tick <= s.tick ? was.swept : -1e9, sweeps: 0, comes: false, shown: -1e9, lent: 0,
})

/** Where one sees her in this picture, and how; null: not at all. */
export function staged(s: State, w: World, shot: Shot, wish: Wish): Staged | null {
  const l = new Lens(shot), had = plays.get(s), gone = had ? s.tick - had.tick : 0, begun = !!had && gone >= 0 && gone <= 40, p = begun ? had : anew(s, shot, over(s.ride.at), l.yaw, had)
  if (!begun) plays.set(s, p)
  // A lens that is somewhere else from one picture to the next: there nobody sees how she got there.
  const cuts = begun && gone > 0 && (len(sub(shot.at, p.eye)) > 1.2 + gone * 0.9 || dot(unit(sub(shot.aim, shot.at)), unit(sub(p.aim, p.eye))) < Math.cos(0.12 + gone * 0.07))
  p.eye = shot.at
  p.aim = shot.aim
  // (Somebody may have the lens for a picture or two and give it back.)
  p.lent = shot.both || shot.also || shot.still ? p.lent + Math.max(1, gone) : 0
  if (wish.is === 'plays') return acts(p, l, s, wish, begun && !cuts ? Math.min(gone, 40) / 60 : 0)
  const now: Seeks = p.lent && (cuts || p.lent > LENT) && !(wish.is === 'waits' && wish.down) ? { is: 'away' } : wish, sits = his(l, s, CLEAR.sits), flies = his(l, s, CLEAR.flies)
  if (!begun || cuts) begins(p, l, s, w, now, sits, flies)
  for (let left = Math.min(gone, 40); left > 0; left -= 2) {
    const ticks = Math.min(2, left)
    p.tick = s.tick - left + ticks
    if (now.is === 'leads') heads(p, s.ride.yaw + shown(p, now.round), ticks / 60)
    // At a bell nobody has told her a way, and over his head to there, or over the lens, she flies in a lane as well: once she had none, and lost her tail and her legs for the rest of the day.
    else if (now.is === 'there' || now.is === 'waits') p.way = bearing(s, now.is === 'there' ? now.at : now.on[0] ?? s.ride.at)
    decides(p, l, s, w, now, sits, flies)
    moves(p, l, s.ride.at, sits, flies, ticks / 60)
  }
  p.tick = s.tick
  return shows(p, l, s)
}
/** She has a part in this picture: where that is somebody has worked out (games/alp/shots.ts), and here is only how she flies there. From a phone, where the picture is narrower, she may not be in it, and then not in pieces either. */
function acts(p: Play, l: Lens, s: State, { at: to, side, since }: Wish & { is: 'plays' }, dt: number): Staged | null {
  const first = p.is !== 'flies' || p.seat || p.since < since || !dt
  if (first) { Object.assign(p, { is: 'flies', since, seat: null, lane: null, sweeps: 0, comes: false, swept: s.tick, beats: 0.4, rose: -9, v: [0, 0, 0], yaw: l.yaw - side * FACES } satisfies Partial<Play>); p.at = l.see(to); p.slides = [0, 0, 0] }
  else {
    const was = p.at
    p.at = l.see(to)
    p.slides = [0, 1, 2].map((k) => (p.at[k]! - was[k]!) / dt) as [number, number, number]
    p.v = mul(sub(to, p.mid), 1 / dt)
  }
  p.mid = to
  p.tick = s.tick
  p.yaw += turn(l.yaw - side * FACES - p.yaw) * (1 - Math.exp(-6 * dt))
  p.bank = ease(p.bank, -side * -0.3 - clamp(p.slides[0], -0.6, 0.6) * 0.5, 6, dt)
  p.nod = ease(p.nod, clamp(p.v[1] / 40, -0.35, 0.45), 6, dt)
  p.beats += dt * STROKES.flies * 1.25
  const [x, y, far] = p.at
  if (far < 3 || !inside(x, y, l.round(to, reach(0.5, 0), held(p)), 0.01)) return null
  return shows(p, l, s)
}
/** In such a part she looks so far round from straight away, in radians: across the picture and a little to us, so one sees breast, bill and eye. */
const FACES = 2.02
/** She is there, whoever looks, and goes on from there. */
export function holds(s: State, shot: Shot, foot: V3, yaw: number): void { plays.set(s, { ...anew(s, shot, over(foot), yaw, plays.get(s)), is: 'sits', seat: foot, shown: s.tick }) }
/** Nobody has seen her before this picture: she is where she belongs already. */
function begins(p: Play, l: Lens, s: State, w: World, wish: Seeks, h: readonly Box[], air: readonly Box[]): void {
  p.sweeps = 0
  p.comes = false
  p.lane = null
  if (wish.is === 'leads') p.way = s.ride.yaw + shown(p, wish.round)
  // (When the lens jumps as he falls, she sits where she sat.)
  if (wish.is === 'looks' && p.seat && p.is !== 'out') return go(p, fits(l, p.seat, h) ? 'sits' : 'out')
  p.seat = wish.is === 'there' ? wish.at : wish.is === 'waits' ? firstOf(l, w, wish.on, h) : wish.is === 'leads' ? perchOf(l, s, w, wish.way, wish.exactly, wish.exactly ? p.way : shownBy(p, l, s), h, NEAR.at + NEAR.more) : null
  if (p.seat) {
    p.mid = over(p.seat)
    p.yaw = stood(l, l.see(p.mid)[0])
    return go(p, wish.is !== 'there' || wish.stays || hides(l, p.mid) || l.see(p.mid)[2] > SMALL || fits(l, p.seat, h) ? 'sits' : 'out')
  }
  p.lane = wish.is === 'leads' ? laneOf(l, s, w, p.way, wish.exactly, air, h, null) : null
  if (!p.lane) return go(p, 'out')
  const x = clamp(towards(l, s.ride.at, p.way, p.lane.far), -0.7, 0.7)
  p.at = [x, p.lane.y, p.lane.far]
  p.slides = [0, 0, 0]
  p.mid = l.put([x, p.lane.y], p.lane.far)
  p.yaw = l.yaw - 0.9 * (Math.sign(x) || 1)
  go(p, 'flies')
}

// ---- what she does about it

/** How far round from where he looks the way goes on, as she shows it. Right behind him left and right are the same, and she had gone from one to the other with every look, and he after her in a circle. */
function shown(p: Play, round: number): number {
  const a = Math.abs(round)
  if (a < BEHIND.from) p.side = 0
  else if (!p.side || a < BEHIND.keeps) p.side = Math.sign(round)
  return p.side ? p.side * SEEN : clamp(round, -SEEN, SEEN)
}
/** In which direction from him there is a place to sit: on the way, as far as the picture shows it. */
function shownBy(p: Play, l: Lens, s: State): number {
  const x = towards(l, s.ride.at, p.way, THERE)
  return Math.abs(x) < ASIDE ? p.way : bearing(s, l.put([Math.sign(x) * ASIDE, 0], THERE))
}
/** The way is looked for anew twice a second, and then it may go elsewhere from one tick to the next: she goes there in a tenth of one. */
function heads(p: Play, way: number, dt: number): void { p.way = p.way === p.way ? p.way + turn(way - p.way) * (1 - Math.exp(-10 * dt)) : way }

/** One look at it: where she goes from here. */
function decides(p: Play, l: Lens, s: State, w: World, wish: Seeks, h: readonly Box[], air: readonly Box[]): void {
  // Once she is on her way out nothing calls her back, and when she is gone she is for a moment.
  if (p.is === 'goes') return
  if (wish.is === 'away') { if (p.is !== 'out') leaves(p, l); return }
  if (wish.is === 'looks') { if (p.is === 'flies' || (p.is !== 'out' && !fits(l, p.seat!, h))) leaves(p, l); return }
  if (wish.is === 'there') return bell(p, l, s, w, wish.at, !!wish.stays, h)
  const down = wish.is === 'waits' && !!wish.down
  if (p.is === 'sits' && hides(l, p.mid) && !down) go(p, 'out')
  const seated = p.is === 'sits' || p.is === 'lands', whole = !seated || fits(l, p.seat!, h, p.is === 'sits' ? p.yaw : undefined)
  if ((p.tick - p.asked < LOOKS && whole) || (p.is === 'out' && p.tick - p.since < RESTS)) return
  p.asked = p.tick
  if (wish.is === 'waits') {
    // (Once she is on her way there she sits down first, and then sits a while: he turns on the spot, and she had gone round him with every look.)
    if (seated && (p.is === 'lands' ? !edge(l, over(p.seat!)) && !crosses(p, l, p.seat!, h) : whole && (p.tick - p.since < STAYS || wish.on.some((q) => flat(q, p.seat!) < 4)))) return
    const first = down || Math.abs(s.ride.v) < ROLLS ? firstOf(l, w, wish.on, h) : null
    // Between leeks there is no room beside him: then on a post of the fence, or ahead on the way, and there she stays.
    if (!first && seated && whole) return
    // And after somebody who rides away from her she does not go.
    const seat = first ?? (Math.abs(s.ride.v) < ROLLS && !down ? perchOf(l, s, w, [], false, p.way, h, LEAST) : null)
    if (seat) return lands(p, l, s, w, seat, h, down)
    // And if there is none at all she is in the air, where the way goes on: whoever stands there does not know where to go.
    const lane = Math.abs(s.ride.v) < ROLLS && !down ? laneOf(l, s, w, p.way, false, air, h, p.is === 'flies' ? p.lane : null) : null
    if (lane) into(p, l, s, w, lane)
    else if (p.is !== 'out' && (!whole || p.is === 'flies')) leaves(p, l)
    return
  }
  const way = wish.exactly ? p.way : shownBy(p, l, s), far = seated ? flat(p.seat!, s.ride.at) : 0, off = seated ? Math.abs(turn(bearing(s, p.seat!) - way)) : 9
  // Her perch has come to his other side, for the lens turns: she goes there over his head.
  if (p.is === 'lands' && whole && crosses(p, l, p.seat!, h)) return into(p, l, s, w, beyond(l, p.seat!, h))
  // He is not there yet, and it is still that way: there she sits. And on her way there she thinks better of it only when she would not be seen.
  if (whole && (p.is === 'lands' || (far > NEAR.at && (off < WRONG || p.tick - p.since < SITS)))) return
  const perch = p.is === 'flies' && p.tick - p.since < (p.sweeps ? FLIES * 2 : FLIES) ? null : perchOf(l, s, w, wish.way, wish.exactly, way, h, NEAR.at + NEAR.more + Math.abs(s.ride.v) * NEAR.soon, (q) => !gone(p, l) && crosses(p, l, q, h))
  const round = !!perch && !gone(p, l) && crosses(p, l, perch, h)
  if (perch && !round) return lands(p, l, s, w, perch, h)
  const lane = laneOf(l, s, w, p.way, wish.exactly, air, h, gone(p, l) ? null : p.is === 'flies' && !p.wrongly ? p.lane : hers(l.see(p.mid), air))
  if (lane || round) return into(p, l, s, w, lane ?? beyond(l, perch!, h))
  // Nowhere else: she waits where she sits until he is there.
  if (seated && whole && far > NEAR.last && off < 1) return
  // And in the air she stays where she is, though something hides her: he passes most things in a second. Only what she would fly through, or a way that is not hers any more, drives her out.
  if (p.is === 'lands') {
    return into(p, l, s, w, hers(l.see(p.mid), air))
  }
  if (p.is === 'flies') {
    const wrong = Math.abs(turn(bearing(s, p.mid) - p.way))
    p.vain = w.solid.touch(p.mid, 1.9).length || wrong > (wish.exactly ? 0.3 : 1) ? p.vain + LOOKS : 0
    if (p.vain < (wish.exactly ? LOOKS * 3 : VAIN)) return
  }
  if (p.is !== 'out') leaves(p, l)
}
/** All but out of the picture. */
const edge = (l: Lens, mid: V3): boolean => { const [x, y, far] = l.see(mid); return far < 1 || Math.abs(x) > 0.94 || Math.abs(y) > 0.94 }
/** On the bell. Where one does not see it she is there without a word; far off she is small, and whoever turns his lens past her may. Nearer she is gone before she is in his way. */
function bell(p: Play, l: Lens, s: State, w: World, at: V3, stays: boolean, h: readonly Box[]): void {
  const mid = over(at), off = hides(l, mid), [x, y, far] = l.see(mid), good = off || stays || far > SMALL || fits(l, at, h, p.is === 'sits' && len(sub(p.seat!, at)) < 1 ? p.yaw : undefined), out = off || edge(l, mid)
  // On her way there, and the lens turns away from it: she had slid along the edge of the picture towards a bell nobody saw any more.
  if ((p.is === 'sits' || p.is === 'lands') && len(sub(p.seat!, at)) < 1) { if (!good || (out && p.is === 'lands')) leaves(p, l); else if (p.is === 'lands' && crosses(p, l, at, h)) into(p, l, s, w, beyond(l, at, h)) }
  else if (p.is === 'out' || (p.is === 'sits' && hides(l, p.mid))) {
    if (off) { p.seat = at; p.mid = mid; go(p, 'sits') }
    // She is seen to come to it only where it stays in the picture.
    else if (!good || Math.abs(x) > 0.8 || Math.abs(y) > 0.8) { if (p.is === 'out') p.since = p.tick } else if (p.tick - p.since > RESTS) lands(p, l, s, w, at, h)
  } else if (!good || out) leaves(p, l)
  else lands(p, l, s, w, at, h)
}
/** The first time he sees her, and he rolls, she comes over the lens. */
const missed = (p: Play, s: State): boolean => p.swept < 0 && Math.abs(s.ride.v) > 3.5 && !s.ride.air && !s.fall
/** Into the picture, to there: from behind whoever looks, over the lens, large, and away, that one time; else out of the distance. */
function enters(p: Play, l: Lens, s: State, w: World, [x, y, far]: readonly [number, number, number]): void {
  const sweeps = missed(p, s), near = sweeps ? SWEEP.near : Math.max(24, far)
  p.sweeps = 0
  const from = sweeps ? null : DEEP.high.map((up): In => [clamp(x * 1.15, -0.8, 0.8), clamp(y + up, 0.1, 0.84)]).find((q) => clearTo(w, l, l.put(q, DEEP.far)))
  if (from) {
    p.at = [from[0], from[1], Math.max(DEEP.far, far * 1.6)]
    p.mid = l.put(from, p.at[2])
    p.slides = [0, 0, -DEEP.fast]
    p.v = mul(l.ahead, -DEEP.fast)
    p.yaw = l.yaw + (Math.sign(x) || 1) * 1.9
    p.comes = false
    return
  }
  // Large as she is there, she comes in on that side of him where there is more room, in the middle of it, wherever she goes then.
  const head = his(l, s, CLEAR.flies)[0]!
  p.at = [sweeps ? (1 - head.right > head.left + 1 ? head.right + 1 : head.left - 1) / 2 : clamp(x, -0.72, 0.72), sweeps ? SWEEP.high : 1.3, near]
  p.slides = [0, -COMES, sweeps ? SWEEP.slow : 0]
  p.mid = l.put(p.at as unknown as In, near)
  p.v = add(mul(l.up, -COMES * l.tall * near), l.ahead, sweeps ? SWEEP.slow : 0)
  // (From behind she was a lump without a head: across the picture one sees her bill.)
  p.yaw = l.yaw - (sweeps ? 1.1 : 0.5) * (Math.sign(x) || 1)
  if (sweeps) p.swept = p.sweeps = p.tick
  p.comes = true
}
/** Nothing stands before her over there, neither a house nor a hill. */
function clearTo(w: World, l: Lens, q: V3): boolean {
  const a = l.shot.at, d = sub(q, a)
  if (w.solid.ray(a, q)) return false
  for (const u of [0.12, 0.25, 0.4, 0.6, 0.8, 1]) { const g = heightAt(w.land, a[0] + d[0] * u, a[2] + d[2] * u); if (g > a[1] + d[1] * u - 3 * u) return false }
  return true
}
const gone = (p: Play, l: Lens): boolean => p.is === 'out' || (p.is === 'sits' && hides(l, p.mid))
/** He is between her and there, as one sees it, and she is not above him. */
function crosses(p: Play, l: Lens, seat: V3, [head]: readonly Box[]): boolean {
  const [x0, y0] = l.see(p.mid), [x1, y1] = l.see(over(seat)), mid = (head!.left + head!.right) / 2
  return (x0 - mid) * (x1 - mid) < 0 && y0 + ((y1 - y0) * (mid - x0)) / (x1 - x0) < head!.top
}
/** The lane that goes through there, on that side of him. */
const hers = ([x, y, far]: readonly [number, number, number], [head]: readonly Box[]): Lane => ({ k: x < (head!.left + head!.right) / 2 ? -1 : 1, y, far: Math.max(18, far) })
/** The lane on that side of him, as far off as that. */
const beyond = (l: Lens, seat: V3, h: readonly Box[]): Lane => { const a = hers(l.see(over(seat)), h); return { ...a, y: clamp(a.y, 0.2, 0.6), far: Math.min(a.far, SMALL) } }
/** To a perch. `down`: from over his head, where she let go of him, though that is over the edge of the picture. */
function lands(p: Play, l: Lens, s: State, w: World, seat: V3, h: readonly Box[], down = false): void {
  const to = over(seat), a = l.see(to)
  if (!gone(p, l) && crosses(p, l, seat, h)) return into(p, l, s, w, beyond(l, seat, h))
  // Over the lens she comes into the air first, and then sees where she sits down.
  if (gone(p, l) && missed(p, s)) return into(p, l, s, w, { k: a[0] < 0 ? -1 : 1, y: clamp(a[1], 0.25, 0.5), far: clamp(a[2], 18, 24) })
  if (down && p.is === 'sits') { p.comes = true; p.sweeps = 0; p.v = [0, 3, 0] }
  else if (gone(p, l)) enters(p, l, s, w, l.see(to))
  else { p.comes = false; p.sweeps = 0; if (p.is === 'sits') rises(p) }
  const d = len(sub(to, p.mid))
  p.from = p.mid
  p.off = p.v
  p.aside = [0, 0]
  p.long = d > 50 ? AIRBORNE.far : clamp(d / AIRBORNE.fast, AIRBORNE.least, AIRBORNE.most)
  p.seat = seat
  go(p, 'lands')
}
/** Into a lane. */
function into(p: Play, l: Lens, s: State, w: World, lane: Lane): void {
  p.lane = lane
  p.vain = 0
  if (p.is === 'flies') return
  if (gone(p, l)) enters(p, l, s, w, [clamp(towards(l, s.ride.at, p.way, lane.far), -0.7, 0.7), lane.y, lane.far])
  else {
    if (p.is === 'sits') rises(p)
    const a = l.see(p.mid), b = l.see(add(p.mid, p.v, 0.02))
    p.at = a
    p.slides = [(b[0] - a[0]) / 0.02, (b[1] - a[1]) / 0.02, (b[2] - a[2]) / 0.02]
    p.comes = false
    p.sweeps = 0
  }
  p.seat = null
  go(p, 'flies')
}
/** She pushes off, her wings up. */
function rises(p: Play): void { p.v = [0, 7, 0]; p.beats = Math.ceil(p.beats) + 0.2; p.rose = p.beats }
/** Out of the picture, into the distance. */
function leaves(p: Play, l: Lens): void {
  if (p.is === 'sits') rises(p)
  const [x, y, far] = l.see(p.mid)
  p.at = [x, y, far]
  // (From behind the lens nobody sees her go.)
  if (far < 2) return go(p, 'out')
  p.slides = p.is === 'flies' ? [p.slides[0], p.slides[1], Math.max(0, p.slides[2])] : [0, 0, 0]
  p.seat = null
  go(p, 'goes')
}

// ---- how she goes

function moves(p: Play, l: Lens, him: V3, h: readonly Box[], air: readonly Box[], dt: number): void {
  if (p.is === 'out') return
  if (p.is === 'sits') {
    p.mid = over(p.seat!)
    p.v = [0, 0, 0]
    // She does not turn on the spot with the lens; when one would see her back she takes a step.
    const by = turn(stood(l, l.see(p.mid)[0]) - p.yaw)
    if (Math.abs(by) > 0.9 || p.turns) { p.turns = Math.abs(by) < 0.1 ? 0 : 1; p.yaw += by * (1 - Math.exp(-9 * dt)) }
    p.bank = ease(p.bank, 0, 9, dt)
    p.nod = ease(p.nod, 0, 9, dt)
    return
  }
  const was = p.mid
  p.beats += dt * strokes(p)
  if (p.is === 'goes') out(p, l, air, dt)
  else if (p.is === 'lands') down(p, l, h, dt)
  else keepsLane(p, l, him, h, air, dt)
  p.v = mul(sub(p.mid, was), 1 / dt)
  // Which way she looks: the way she flies, but all but across the picture, so that one sees her bill and her eye: from behind her own wing hides her head. And before she sits down as she will sit.
  const [vx, vy, vz] = p.v, fast = Math.hypot(vx, vz), ends = p.is === 'lands' ? smooth(((p.tick - p.since) / 60 / p.long - 0.55) / 0.45) : 0, aim = turn(Math.atan2(-vz, vx) - l.yaw)
  // To the other side she turns only when she really goes there: with every little drift she had shown her back.
  const was_ = Math.sign(turn(p.yaw - l.yaw)) || -1, goes = p.is === 'lands' ? l.see(over(p.seat!))[0] - p.at[0] : p.slides[0] * 0.5, side = Math.abs(goes) > TURNS ? -Math.sign(goes) : was_
  const flying = l.yaw + side * clamp(side * aim, p.is === 'goes' ? AWAY : ACROSS[0], p.v[0] * l.ahead[0] + p.v[2] * l.ahead[2] < -25 ? TOWARDS : ACROSS[1]), goal = flying + turn(stood(l, l.see(p.mid)[0]) - flying) * ends, by = turn(goal - p.yaw) * (1 - Math.exp(-6 * dt))
  p.yaw += by
  p.turns = ease(p.turns, by / dt, 8, dt)
  // She leans into every bend, and as a rule a little away from whoever looks, her nearer wing up: so it does not lie before her.
  p.bank = ease(p.bank, (clamp(-p.turns * 0.3, -0.75, 0.75) + side * -0.3) * (1 - ends), 7, dt)
  p.nod = ease(p.nod, clamp((vy / Math.max(9, fast)) * 0.7, -0.5, 0.6) * (1 - ends) + 0.35 * ends, 7, dt)
}
/** Up and away from whoever looks, on her side of him, faster and faster, and whole for as long as one can see her. */
function out(p: Play, l: Lens, h: readonly Box[], dt: number): void {
  const [x, , far] = p.at, b = wider(l.round(p.mid, reach(works(p), 0), held(p)))
  p.slides = [ease(p.slides[0], clamp(Math.sign(x) * 0.5 - x, -0.5, 0.5), GOES.rises, dt), ease(p.slides[1], (GOES.high - p.at[1]) * 2.4, GOES.rises, dt), ease(p.slides[2], GOES.fast, GOES.soon, dt)]
  for (const k of [0, 1, 2] as const) p.at[k] += p.slides[k] * dt
  const [nx, ny] = keeps(p.at[0], p.at[1], b, h, true, x), k = 1 - Math.exp(-YIELDS * dt)
  p.at[0] += (nx - p.at[0]) * k
  p.at[1] += (ny - p.at[1]) * k
  p.mid = l.put(p.at as unknown as In, p.at[2])
  if (far > GOES.far || Math.abs(p.at[0]) > 1.6 || Math.abs(p.at[1]) > 1.8) go(p, 'out')
}
/** Off with a push, in a bow, and softly down onto it. On her way she keeps clear of him and, once she is whole, inside. */
function down(p: Play, l: Lens, h: readonly Box[], dt: number): void {
  const to = over(p.seat!), u = clamp((p.tick - p.since) / 60 / p.long), d = sub(to, p.from), end: V3 = [d[0] * 0.5, -3, d[2] * 0.5], [a, b, c, e] = [1 - 3 * u * u + 2 * u ** 3, u - 2 * u * u + u ** 3, 3 * u * u - 2 * u ** 3, u ** 3 - u * u], bow = (1 + Math.min(4, len(d) * 0.12)) * 4 * u * (1 - u)
  const mid = [0, 1, 2].map((k) => a * p.from[k]! + b * p.long * p.off[k]! + c * to[k]! + e * end[k]! + (k === 1 ? bow : 0)) as unknown as V3, [x, y, far] = l.see(mid), box = wider(l.round(mid, reach(works(p), tucks(p)), held(p)))
  if (p.comes && (inside(x, y, box) || u > 0.5)) p.comes = false
  // To the side on which she sits down, and little by little: to the nearer one she had been on his left in one picture and on his right in the next, whenever her way led behind him.
  const [nx, ny] = far > 2 ? keeps(x, y, box, u < BACK ? h : [], !p.comes, l.see(to)[0], RIM) : [x, y], k = 1 - Math.exp(-YIELDS * dt)
  p.aside = [p.aside[0] + (nx - x - p.aside[0]) * k, p.aside[1] + (ny - y - p.aside[1]) * k]
  p.mid = u >= 1 ? to : far > 2 ? l.put([x + p.aside[0], y + p.aside[1]], far) : mid
  p.at = [x + p.aside[0], y + p.aside[1], far]
  if (u >= 1) { p.turns = 0; go(p, 'sits') }
}
/** Her wings beat, and the lens turns on meanwhile. */
const wider = (b: Box): Box => ({ left: b.left * 1.1, right: b.right * 1.1, low: b.low * 1.1, top: b.top * 1.1 })
/** A step in her lane. */
function keepsLane(p: Play, l: Lens, him: V3, h: readonly Box[], air: readonly Box[], dt: number): void {
  const t = p.tick / 60, [x, y, far] = p.at, a = p.at, v = p.slides, b = wider(l.round(p.mid, reach(works(p), tucks(p)), held(p))), head = air[0]!, top = h[0]!.top, mid = (head.left + head.right) / 2, lane = p.lane!, room = across(lane.k, lane.y, b, air) ?? [mid, mid], column = (q: number): boolean => q + b.right > head.left && q - b.left < head.right
  let gx = clamp(towards(l, him, p.way, Math.max(far, 12)) + 0.02 * Math.sin(t * 0.9), room[0], room[1]), gy = lane.y, gf = lane.far + 0.8 * Math.sin(t * 0.7)
  // Over his head, and on her way to his other side, she is as high as that takes, no nearer to his helmet than where she sits, and as far off; and she does not go there before she is.
  const over = !lane.k || column(x + v[0] * 0.25) || (gx - mid) * (x - mid) < 0
  p.passes = over && !p.comes
  if (over) {
    const high = top + b.low + 0.03, most = 1 - RIM - b.top, takes = (far * (b.low + b.top + 0.04)) / Math.max(0.02, 1 - RIM - top)
    if (high > most) gf = Math.max(gf, Math.min(OVER, takes))
    p.wrongly = takes > OVER && y - b.low < top && (gx - mid) * (x - mid) < 0 && !p.comes ? p.wrongly + dt * 60 : 0
    if (p.wrongly > WRONGLY) return leaves(p, l)
    if (!column(x) && y - b.low < top && (column(gx) || (gx - mid) * (x - mid) < 0)) gx = x < mid ? head.left - b.right - 0.02 : head.right + b.left + 0.02
    gy = Math.min(lane.k ? Math.max(gy, high) : high, most)
  }
  // How fast that goes across the picture: she does not run after it.
  p.drifts = ease(p.drifts, p.goal === p.goal ? clamp((gx - p.goal) / dt, -2, 2) : 0, 12, dt)
  p.goal = gx
  // Over the lens first, and then away.
  const nears = p.sweeps > 0 && (p.tick - p.sweeps) / 60 < SWEEP.over
  if (nears) gx = x
  const goals = [gx, gy + 0.02 * Math.sin(t * 1.35 + 1), gf]
  for (const k of [0, 1, 2] as const) {
    const o = STIFF[k], most = k === 2 ? Math.max(MOST[2], far * 1.7) : MOST[k]
    v[k] = clamp(v[k] + (o * o * (goals[k]! - a[k]) - 2 * o * (v[k] - (k ? 0 : p.drifts))) * dt, -most, most)
    // Coming in she is not slowed down at the edge.
    if (k === 1 && p.comes) v[1] = -COMES
    if (k === 2 && nears) v[2] = SWEEP.slow
    a[k] += v[k] * dt
  }
  if (p.comes && (inside(a[0], a[1], b) || a[1] < -0.2)) { p.comes = false; v[1] *= 0.4 }
  const by = keeps(a[0], a[1], b, over && y - b.low > top - 0.03 ? h : air, !p.comes, x, over ? RIM : EDGE), k = 1 - Math.exp(-YIELDS * dt)
  for (const q of [0, 1] as const) if (by[q] !== a[q]) { a[q] += (by[q] - a[q]) * k; v[q] *= 0.5 }
  p.mid = l.put(a as unknown as In, a[2])
}
/** There, or as near to it as she neither touches him nor the edge. */
function keeps(x: number, y: number, b: Box, h: readonly Box[], edge: boolean, from = x, rim = EDGE): [number, number] {
  let [a, c] = [x, y]
  const within = (v: number, low: number, high: number): number => (low > high ? (low + high) / 2 : clamp(v, low, high))
  if (edge) { a = within(a, EDGE - 1 + b.left, 1 - EDGE - b.right); c = within(c, EDGE - 1 + b.low, 1 - rim - b.top) }
  for (const o of h) {
    if (!meets(a, c, b, [o])) continue
    // Out of there up, if that is not far, or to the side on which she is anyway.
    const up = o.top + b.low, aside = from < (o.left + o.right) / 2 ? o.left - b.right : o.right + b.left, high = up + b.top < 1 - EDGE * 0.5, near = aside - b.left > EDGE * 0.5 - 1 && aside + b.right < 1 - EDGE * 0.5
    if (high && (!near || up - c < Math.abs(aside - a))) c = up
    else a = aside
  }
  return [a, c]
}

// ---- how one sees it

const strokes = (p: Play): number => { const t = (p.tick - p.since) / 60, up = 1 - smooth((t - 0.3) / (STROKES.for - 0.3)); return p.is === 'lands' ? STROKES.rises + (STROKES.lands - STROKES.rises) * clamp(t / p.long) : STROKES.flies + (STROKES.rises - STROKES.flies) * up }
/** Hard at it as she rises and before she sits, and in between she sails; in her lane three or four strokes, and then she sails a little. */
function works(p: Play): number {
  const t = (p.tick - p.since) / 60, u = clamp(t / p.long)
  if (p.is === 'goes') return 0.3 + 0.3 * (1 - smooth(t / 0.6))
  if (p.comes || p.passes) return 0.15
  if (p.is === 'lands') return 0.2 + 0.5 * (1 - smooth(u / 0.35)) + 0.45 * smooth((u - 0.62) / 0.3)
  return clamp(0.12 + 0.34 * smooth((Math.sin((p.tick / 60) * 1.9) + 0.25) * 2) + Math.max(0, p.slides[1]) * 0.3 + 0.4 * (1 - smooth(t / 0.5)), 0.1, 0.85)
}
/** As she comes down over the lens; over the edge, like a stone, so that it cuts her for no longer than it has to; and a little whenever she sails to a perch. */
const tucks = (p: Play): number => { const t = (p.tick - p.since) / 60; return p.is === 'goes' ? 0 : p.comes && !p.sweeps ? 0.8 : p.sweeps ? 1 - smooth((t - 0.35) / 0.5) : p.is === 'lands' ? 0.35 * Math.sin(Math.PI * clamp((t / p.long - 0.2) / 0.5)) : 0 }
const held = (p: Play): Frame => at(standing([0, 0, 0], p.yaw), [0, 0, 0], 0, p.bank, p.nod)
function shows(p: Play, l: Lens, s: State): Staged | null {
  if (p.is === 'out') return null
  const sits = p.is === 'sits', [x, y] = l.see(p.mid), f = sits ? standing([0, 0, 0], p.yaw) : held(p), t = (p.tick - p.since) / 60, u = clamp(t / p.long)
  if (!hides(l, p.mid) && Math.abs(x) < 1.1 && Math.abs(y) < 1.2) p.shown = s.tick
  return { frame: { ...f, o: sits ? p.seat! : add(add(p.mid, f.x, -MID[0]), f.y, -MID[1]) }, mid: p.mid, flies: sits ? 0 : 1, works: works(p), tuck: tucks(p), flap: p.beats, feet: sits ? 1 : Math.max(1 - smooth((p.beats - p.rose - 1) / 0.7), p.is === 'lands' ? smooth((u - 0.6) / 0.25) : 0) }
}
