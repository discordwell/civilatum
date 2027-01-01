import { add, clamp, cross, dot, len, mul, smooth, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at } from '../../cast/paint'
import { heart } from '../../ride/fall'
import { along, topOfAll } from '../../ride/frame'
import type { Shot, State, World } from '../../types'
import { tallAt } from '../flora/grows'
import { standing } from './jackdaw'

// Where the jackdaw is in the picture. What she does is in the rules (shows.ts, fetch.ts); where one sees her do it is worked out here, for the picture that is being drawn: the way is the wish and the picture is the rule (an art director, 2027-01-01: she was in six of his seven rejects, in pieces).
//
// In the air she has a place in the picture and not in the world: beyond him, beside his helmet, whole, about a fifth of the picture wide, on the side to which the way goes. Of all places that are free she takes the one that lies nearest to the way, goes there softly, and never through him or over the
// edge: from one side to the other she goes over his head. When none is free, in a tunnel of grass, under a roof, she sits down ahead on the way and waits for him. When there is nowhere to sit either, or the lens belongs to somebody else, she is out of the picture at once.
//
// It lives beside the state, as an eye does (ride/eye.ts): it goes on by the ticks that have passed, and begins afresh with a new run. So nothing in the rules may ask where she is drawn.

/** What she is at, and where she would be if nobody looked. */
export type Wish =
  /** Before him, so far round to his left from where he looks, in radians. */
  | { is: 'flies'; round: number; /** He is up on something narrow: there she is as nearly as she can where it goes. */ exactly: boolean; way: readonly V3[] }
  /** Beside him, where he stands: at one of these points. */
  | { is: 'sits'; on: readonly V3[] }
  /** There, and nowhere else. */
  | { is: 'there'; at: V3 }
  | { is: 'away' }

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
}

/** The middle of her, in her own axes; how far she reaches from there in the air: her bill, her tail, her feet, and a wing's tip at its highest, its lowest and half way; and standing. */
const MID: V3 = [0.6, 2.9, 0]
const AIR: readonly V3[] = [[3.35, 0.3, 0], [2.3, 1.2, 0], [-3.3, -0.35, 0.7], [-3.3, -0.35, -0.7], [-0.6, -1.15, 0]]
const TIP = { ahead: 1.1, out: 6.9, rests: 0.7, beats: 3.9, tucked: 0.52 } as const
const STANDS: readonly V3[] = [[-3.95, -1.6, 0], [2.05, 0.6, 0], [1.2, 1.4, 0], [0.4, -2.85, 0.6], [0.4, -2.85, -0.6], [-1.2, -0.5, 0.95], [-1.2, -0.5, -0.95]]
/** So wide she is in the picture, as a part of it; upright the picture is so narrow that it has to be more. And so many metres beyond him at least, and at most: 2.5 to 4 wheels, and some more where the lens is long. */
const WIDE = { lies: 0.215, stands: 0.34 } as const, BEYOND = [6.5, 13.5, 30] as const
/** In halves of the picture: as near to its edge as that she may come. In metres at him: as near to his outline, a quarter of a wheel and his whiskers. */
const EDGE = 0.045, CLEAR = 0.72
/** So many places she looks at on each side of him, these heights, and where she is best: as high as his helmet, or a little higher. */
const ACROSS = 7, TRIES = 14, UP = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.82] as const, BEST = 0.44
/** What it costs to be so far round from the way, in radians; so far from her best height; and to go over to his other side. */
const DEAR = { round: 0.3, exactly: 0.15, high: 0.34, moves: 0.9, over: 1.1 } as const
/** No farther round from the way than that, or she shows him a wrong one. */
const WRONG = 1.15
/** Ticks between two looks for a place; so long she looks in vain before she sits down; so long she stays where she sits, at least; and so long she is gone. */
const LOOKS = 7, VAIN = 75, STAYS = 34, RESTS = 50
/** He is so near, in metres and seconds: then she flies on. */
const NEAR = { at: 6, soon: 0.75 } as const
/** Where on the way she sits down, in metres before him. */
const SITS = [9, 11, 13, 15.5, 18, 21, 24] as const
/** So fast she goes out of the picture, in halves of it a second, and how soon she is as fast as that. */
const GOES = 3.4, SOON = 17, COMES = 2.8
/** Her great entrance: once in so many ticks at the most; from behind the lens, so many metres beside it; it lasts so many seconds. */
const SWEEP = { again: 60 * 50, long: 0.95, near: 5.2 } as const

/** Farther than that, in metres, she is so small that it does not matter where she sits. */
const SMALL = 32

type In = readonly [x: number, y: number]
interface Box { left: number; right: number; low: number; top: number }
interface Play {
  tick: number
  /** `flies`: at a place in the picture. `lands`: on her way to a place in the world, in the air. `sits`: there. `goes`: out of the picture. `out`: she is not in it. */
  is: 'flies' | 'lands' | 'sits' | 'goes' | 'out'
  since: number
  /** Across the picture and up it, from -1 to 1, and how many metres before the lens; and how fast that changes. */
  at: [number, number, number]
  v: [number, number, number]
  to: [number, number, number] | null
  seat: V3 | null
  asked: number
  /** For so many ticks no place has been free. */
  vain: number
  yaw: number
  turns: number
  bank: number
  nod: number
  mid: V3
  /** The lens a picture ago, and when she swept over it last. */
  eye: V3
  aim: V3
  swept: number
  sweeps: number
  /** She is on her way in, and not whole yet: till then nothing holds her at the edge, and nothing slows her down. */
  comes: boolean
}
const plays = new WeakMap<State, Play>(), seen = new WeakMap<State, { tick: number; mid: V3 | null }>()
/** The middle of her where whoever plays saw her last; null: she is not in the picture. For the checks: their hands go where a hand would. */
export const seenAt = (s: State): V3 | null => seen.get(s)?.mid ?? null
/** And what she is at there. */
export const playOf = (s: State): Readonly<Play> | undefined => plays.get(s)

const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const ease = (a: number, b: number, k: number, dt: number): number => a + (b - a) * (1 - Math.exp(-k * dt))

/** The picture: where its axes are, and how much of the world it shows a metre away. */
class Lens {
  readonly ahead: V3
  readonly right: V3
  readonly up: V3
  readonly tall: number
  readonly wide: number
  readonly yaw: number
  constructor(readonly shot: Shot) {
    const back = unit(sub(shot.at, shot.aim))
    this.ahead = mul(back, -1)
    this.right = unit(cross(shot.up, back))
    this.up = cross(back, this.right)
    this.tall = Math.tan(shot.wide / 2)
    this.wide = this.tall * (shot.w / shot.h)
    this.yaw = Math.atan2(-this.ahead[2], this.ahead[0])
  }
  put([x, y]: In, far: number): V3 { return add(add(add(this.shot.at, this.ahead, far), this.right, x * this.wide * far), this.up, y * this.tall * far) }
  see(p: V3): [number, number, number] { const d = sub(p, this.shot.at), far = dot(d, this.ahead), f = Math.max(0.05, far); return [dot(d, this.right) / f / this.wide, dot(d, this.up) / f / this.tall, far] }
  /** How far something reaches round its middle, which is there: to the left, to the right, down and up. */
  round(mid: V3, points: readonly V3[], f: Frame): Box {
    const [x0, y0] = this.see(mid), b: Box = { left: 0, right: 0, low: 0, top: 0 }
    for (const q of points) {
      const [x, y] = this.see(add(add(add(mid, f.x, q[0]), f.y, q[1]), f.z, q[2]))
      b.left = Math.max(b.left, x0 - x); b.right = Math.max(b.right, x - x0); b.low = Math.max(b.low, y0 - y); b.top = Math.max(b.top, y - y0)
    }
    return b
  }
}
/** The points of her in the air, with her wings as far out and as hard at work as that. */
const reach = (works: number, tuck: number): V3[] => {
  const out = TIP.out * (1 - (1 - TIP.tucked) * tuck), high = TIP.beats * works
  return [...AIR, ...[1, -1].flatMap((k): V3[] => [[TIP.ahead - 2 * tuck, TIP.rests, out * k], [TIP.ahead, TIP.rests + high, (out - high * 0.45) * k], [TIP.ahead, TIP.rests - high * 0.75, (out - high * 0.2) * k]])]
}
/** Where he is in it, with his cheese and whoever sits on him, and room round all of it. */
function his(l: Lens, s: State): Box {
  const f = s.fall, balls: (readonly [V3, number])[] = f ? [[heart(s), 1.5]] : [[along(s, 1), 1.35], [along(s, 2.85), 1.1], [topOfAll(s), 0.35]], b: Box = { left: 1, right: -1, low: 1, top: -1 }
  for (const [p, r] of balls) {
    const [x, y, far] = l.see(p), k = (r + CLEAR) / Math.max(far, 0.5)
    b.left = Math.min(b.left, x - k / l.wide); b.right = Math.max(b.right, x + k / l.wide); b.low = Math.min(b.low, y - k / l.tall); b.top = Math.max(b.top, y + k / l.tall)
  }
  return b
}
const meets = (x: number, y: number, b: Box, h: Box): boolean => x + b.right > h.left && x - b.left < h.right && y + b.top > h.low && y - b.low < h.top
const inside = (x: number, y: number, b: Box, by = EDGE): boolean => x - b.left > by - 1 && x + b.right < 1 - by && y - b.low > by - 1 && y + b.top < 1 - by

const go = (p: Play, is: Play['is']): void => { p.is = is; p.since = p.tick; p.vain = 0 }

/** Where one sees her in this picture, and how; null: not at all. `calm`: she does not sweep over the lens. */
export function staged(s: State, w: World, shot: Shot, wish: Wish, from: V3): Staged | null {
  const l = new Lens(shot), had = plays.get(s), gone = had ? s.tick - had.tick : 0, fresh = !had || gone < 0 || gone > 40
  const p: Play = fresh ? { tick: s.tick, is: 'out', since: s.tick, at: [0, 2, 30], v: [0, 0, 0], to: null, seat: null, asked: -99, vain: 0, yaw: l.yaw - 0.9, turns: 0, bank: 0, nod: 0, mid: from, eye: shot.at, aim: shot.aim, swept: had && gone > 0 ? had.swept : -1e9, sweeps: 0, comes: false } : had
  if (fresh) plays.set(s, p)
  // A lens that is somewhere else from one picture to the next: there nobody sees how she got there.
  const cuts = !fresh && gone > 0 && (len(sub(shot.at, p.eye)) > 1.2 + gone * 0.9 || dot(unit(sub(shot.aim, shot.at)), unit(sub(p.aim, p.eye))) < Math.cos(0.12 + gone * 0.07))
  p.eye = shot.at
  p.aim = shot.aim
  const lent = !!(shot.both || shot.also || shot.still), h = his(l, s)
  if (fresh || cuts) begins(p, l, s, w, wish, h, lent)
  for (let left = Math.min(gone, 40); left > 0; left -= 2) { const ticks = Math.min(2, left); p.tick = s.tick - left + ticks; decides(p, l, s, w, lent ? { is: 'away' } : wish, h); moves(p, l, h, ticks / 60) }
  p.tick = s.tick
  const now = p.is === 'out' ? null : shows(p, l, s)
  seen.set(s, { tick: s.tick, mid: now && now.mid })
  return now
}

/** She is there, whoever looks, and goes on from there. */
export function holds(s: State, shot: Shot, foot: V3, yaw: number): void {
  const was = plays.get(s)
  plays.set(s, { ...(was ?? { swept: -1e9 }), tick: s.tick, is: 'sits', since: s.tick, at: [0, 0, 20], v: [0, 0, 0], to: null, seat: foot, asked: -99, vain: 0, yaw, turns: 0, bank: 0, nod: 0, mid: add(foot, [0, 1, 0], MID[1]), eye: shot.at, aim: shot.aim, sweeps: 0, comes: false })
}
/** Nobody has seen her before this picture: she is where she belongs already. */
function begins(p: Play, l: Lens, s: State, w: World, wish: Wish, h: Box, lent: boolean): void {
  p.v = [0, 0, 0]
  p.to = null
  p.seat = null
  p.asked = -99
  if (lent || wish.is === 'away') return go(p, 'out')
  if (wish.is === 'there') { p.seat = wish.at; p.mid = add(wish.at, [0, 1, 0], MID[1]); return go(p, hides(l, p.mid) || l.see(p.mid)[2] > SMALL || fits(p, l, wish.at, h) ? 'sits' : 'out') }
  const to = wish.is === 'flies' ? place(p, l, s, w, wish, h) : null
  if (to) { p.to = to; p.at = [...to]; p.mid = l.put(p.at as unknown as In, p.at[2]); p.yaw = l.yaw - 0.9 * (to[0] < h.left ? -1 : 1); return go(p, 'flies') }
  const seat = seatOf(p, l, w, wish, h, s.ride.at)
  if (!seat) return go(p, 'out')
  p.seat = seat
  p.mid = add(seat, [0, 1, 0], MID[1])
  go(p, 'sits')
}

// ---- where there is room

/** So many metres before the lens she is as wide as she should be. */
function farOf(l: Lens, his_: number): number {
  const wide = l.wide / l.tall > 1 ? WIDE.lies : WIDE.stands, long = 2.55 + 3.9
  return clamp((long + 1.6) / (2 * l.wide * wide), his_ + BEYOND[0], his_ + (l.wide / l.tall > 1 ? BEYOND[1] : BEYOND[2]))
}
/** The best place in the picture that is free, and how far off it is. */
function place(p: Play, l: Lens, s: State, w: World, wish: Wish & { is: 'flies' }, h: Box): [number, number, number] | null {
  const him = add(s.ride.at, [0, 1, 0], 2), far = farOf(l, l.see(him)[2]), way = s.ride.yaw + wish.round, side = Math.sign(p.at[0] - (h.left + h.right) / 2), flying = p.is === 'flies', all: { at: [number, number, number]; dear: number }[] = []
  const mid = (h.left + h.right) / 2
  for (const f of [far, far * 1.4]) for (const k of [-1, 1]) {
    const b = l.round(l.put([k * 0.5, 0.35], f), reach(0.4, 0), at(standing([0, 0, 0], l.yaw - 0.92 * k), [0, 0, 0], 0, -0.25 * k, 0)), [from, to] = [EDGE - 1 + b.left, 1 - EDGE - b.right]
    for (const y of UP) {
      if (y + b.top > 1 - EDGE || y - b.low < EDGE - 1) continue
      // On this side of him, or over his head.
      const beside = y - b.low < h.top, low = k < 0 ? from : Math.max(mid, beside ? h.right + b.left : -1), high = k < 0 ? Math.min(mid, beside ? h.left - b.right : 1) : to
      if (low > high) continue
      for (let i = 0; i < ACROSS; i++) {
        const x = low + ((high - low) * i) / (ACROSS - 1), q = l.put([x, y], f), off = Math.abs(turn(Math.atan2(him[2] - q[2], q[0] - him[0]) - way))
        if (off > WRONG) continue
        all.push({ at: [x, y, f], dear: (off / (wish.exactly ? DEAR.exactly : DEAR.round)) ** 2 + ((y - clamp(h.top - 0.1, BEST, 0.66)) / DEAR.high) ** 2 + (flying ? ((x - p.at[0]) / DEAR.moves) ** 2 + (side && side !== k ? DEAR.over : 0) : 0) + (f > far ? 0.5 : 0) })
      }
    }
  }
  // The dearest last, and none beside one in whose way something is.
  const not: (readonly [number, number, number])[] = []
  let half: [number, number, number] | null = null
  for (const { at } of all.sort((a, b) => a.dear - b.dear)) {
    if (not.length >= TRIES) break
    if (not.some((o) => o[2] === at[2] && Math.hypot(o[0] - at[0], o[1] - at[1]) < 0.15)) continue
    const is = free(w, l, l.put([at[0], at[1]], at[2]))
    if (is === 'free') return at
    if (is === 'half') half ??= at
    not.push(at)
  }
  return half
}
/** Nothing stands between the lens and her, she is in nothing, and under her there is room, over the grass too. `half`: one sees her, but not all of her wings. */
function free(w: World, l: Lens, q: V3): 'free' | 'half' | null {
  const eye = l.shot.at, tall = tallAt(w, q[0], q[2]), under = w.solid.under(q[0], q[1] + 1, q[2])?.y ?? -1e3
  if (q[1] - under < 2.4 + tall * 1.15 || w.solid.touch(q, 1.9).length || w.solid.ray(eye, q) || grassy(w, eye, q, 0.45)) return null
  return [-3.2, 3.2].some((k) => w.solid.ray(eye, add(q, l.right, k))) ? 'half' : 'free'
}
/** Is there high grass before her, from that part of the way on? Before that it is right before the lens, and goes (draw/alp/meadow.ts). */
function grassy(w: World, a: V3, b: V3, from: number): boolean {
  for (const u of [0.3, 0.45, 0.6, 0.75, 0.88]) {
    if (u < from) continue
    const x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, y = a[1] + (b[1] - a[1]) * u, tall = tallAt(w, x, z)
    if (tall > 1.4 && y < (w.solid.under(x, y + 30, z)?.y ?? -1e3) + tall * 0.85) return true
  }
  return false
}
/** How she stands there: her side to whoever looks, a little turned to the lens. */
const stood = (l: Lens, x: number): number => l.yaw + (x < 0 ? -1 : 1) * 1.95
/** Standing there she is whole and does not touch him. */
function fits(p: Play, l: Lens, seat: V3, h: Box): boolean {
  const mid = add(seat, [0, 1, 0], MID[1]), [x, y, far] = l.see(mid)
  if (far < 2) return false
  const b = l.round(mid, STANDS, standing([0, 0, 0], p.is === 'sits' ? p.yaw : stood(l, x)))
  return inside(x, y, b) && !meets(x, y, b, h)
}
/** Where on the way, or beside him, she can sit down: whole, beside him in the picture, and seen from bill to foot. */
function seatOf(p: Play, l: Lens, w: World, wish: Wish, h: Box, him: V3): V3 | null {
  const points: V3[] = []
  if (wish.is === 'sits') points.push(...wish.on)
  if (wish.is === 'flies') {
    let gone = 0, next = 0
    for (let i = 1; i < wish.way.length && next < SITS.length; i++) {
      const a = wish.way[i - 1]!, b = wish.way[i]!
      gone += Math.hypot(b[0] - a[0], b[2] - a[2])
      // (The way was looked for a moment ago, and he has gone on since.)
      while (next < SITS.length && Math.hypot(b[0] - him[0], b[2] - him[2]) >= SITS[next]!) { const way = unit([b[0] - a[0], 0, b[2] - a[2]]); for (const aside of [0, 2, -2]) points.push([b[0] - way[2] * aside, b[1], b[2] + way[0] * aside]); next++ }
    }
  }
  let best: { at: V3; dear: number } | null = null
  for (const [i, q] of points.entries()) {
    const g = w.solid.under(q[0], q[1] + 2.5, q[2])
    if (!g || Math.abs(g.y - q[1]) > 2.4 || g.n[1] < 0.8) continue
    const seat: V3 = [q[0], g.y, q[2]]
    if (!fits(p, l, seat, h) || tallAt(w, seat[0], seat[2]) > 1.2 || w.solid.touch(add(seat, [0, 1, 0], 2.6), 1.1).length) continue
    const eye = l.shot.at
    if ([1, 2.6, 3.9].some((k) => w.solid.ray(eye, add(seat, [0, 1, 0], k))) || grassy(w, eye, add(seat, [0, 1, 0], 1.6), 0.45)) continue
    const dear = i * 0.1
    if (!best || dear < best.dear) best = { at: seat, dear }
  }
  return best?.at ?? null
}

// ---- what she does about it

/** One look at it: where she goes from here. */
function decides(p: Play, l: Lens, s: State, w: World, wish: Wish, h: Box): void {
  // Once she is on her way out nothing calls her back, and when she is gone she is for a moment.
  if (p.is === 'goes') return
  if (wish.is === 'away') { if (p.is !== 'out') leaves(p, l); return }
  if (wish.is === 'there') return bell(p, l, s, wish.at, h)
  if (p.is === 'sits' && hides(l, p.mid)) go(p, 'out')
  const whole = !p.seat || fits(p, l, p.seat, h)
  if ((p.tick - p.asked < LOOKS && whole) || (p.is === 'out' && p.tick - p.since < RESTS)) return
  p.asked = p.tick
  const him = s.ride.at, far = (q: V3): number => Math.hypot(q[0] - him[0], q[2] - him[2]), near = p.seat ? far(p.seat) : 0
  // She stays where she sits until he is almost there.
  if (p.seat && whole && (wish.is === 'sits' ? wish.on.some((q) => Math.hypot(q[0] - p.seat![0], q[2] - p.seat![2]) < 4) : p.is === 'lands' || p.tick - p.since < STAYS)) return
  if (wish.is === 'flies') {
    const to = place(p, l, s, w, wish, h)
    if (to) return flew(p, l, s, to)
    if (p.seat && whole && near > NEAR.at + Math.abs(s.ride.v) * NEAR.soon) return
  }
  // Nowhere in the air: for a while she stays where she is, for he passes most things in a second.
  if (p.is === 'flies' && (p.vain += LOOKS) < VAIN) return
  const seat = seatOf(p, l, w, wish.is === 'flies' ? { ...wish, way: wish.way.filter((q) => far(q) > near + 3) } : wish, h, him)
  if (seat) lands(p, l, s, seat)
  else if (p.is !== 'out') leaves(p, l)
}
/** On the bell. Where one does not see it she is there without a word; far off she is small, and whoever turns his lens past her may. Nearer she is gone before she is in his way. */
function bell(p: Play, l: Lens, s: State, at: V3, h: Box): void {
  const mid = add(at, [0, 1, 0], MID[1]), off = hides(l, mid), [x, y, far] = l.see(mid), good = off || far > SMALL || fits(p, l, at, h)
  if (p.is === 'sits' && p.seat && len(sub(p.seat, at)) < 1) { if (!good) leaves(p, l) }
  else if (p.is === 'out' || (p.is === 'sits' && hides(l, p.mid))) { if (off) { p.seat = at; p.mid = mid; go(p, 'sits') } else if (good && p.tick - p.since > RESTS) lands(p, l, s, at) }
  else if (off || !good || Math.abs(x) > 0.94 || Math.abs(y) > 0.94) leaves(p, l)
  else if (p.is !== 'lands') lands(p, l, s, at)
}
/** To that place in the picture. */
function flew(p: Play, l: Lens, s: State, to: [number, number, number]): void {
  p.to = to
  p.vain = 0
  if (p.is === 'flies') return
  p.seat = null
  if (p.is === 'out') return enters(p, l, s, to)
  if (p.is === 'sits') rises(p, l)
  go(p, 'flies')
}

// ---- how she goes

function moves(p: Play, l: Lens, h: Box, dt: number): void {
  const was = p.mid
  if (p.is === 'out') return
  if (p.is === 'sits') {
    const [x] = l.see(p.mid)
    p.mid = add(p.seat!, [0, 1, 0], MID[1])
    p.yaw += turn(stood(l, x) - p.yaw) * (1 - Math.exp(-3 * dt))
    p.bank = ease(p.bank, 0, 9, dt)
    p.nod = ease(p.nod, 0, 9, dt)
    p.turns = 0
    return
  }
  flies(p, l, h, dt)
  // Which way she looks: the way she flies, but never straight away from whoever looks, and never straight at him.
  const v = mul(sub(p.mid, was), 1 / dt), fast = Math.hypot(v[0], v[2]), side = p.v[0] < -0.35 ? 1 : p.v[0] > 0.2 || p.is === 'goes' ? -1 : Math.sign(turn(p.yaw - l.yaw)) || -1, aim = fast > 2 ? turn(Math.atan2(-v[2], v[0]) - l.yaw) : side * 0.95
  const held = side * clamp(side * aim, 0.72, p.is === 'lands' ? 2 : 1.25), by = turn(l.yaw + held - p.yaw) * (1 - Math.exp(-4.5 * dt))
  p.yaw += by
  p.turns = ease(p.turns, by / dt, 8, dt)
  // She leans into every bend, and as a rule a little to whoever looks: so one sees the blue on her back and not her belly.
  p.bank = ease(p.bank, clamp(-p.turns * 0.42, -0.8, 0.8) + side * -0.3, 6, dt)
  p.nod = ease(p.nod, clamp(v[1] / Math.max(9, fast) * 0.7, -0.5, 0.5), 6, dt)
}
/** In the air: a step of it. */
function flies(p: Play, l: Lens, h: Box, dt: number): void {
  const t = p.tick / 60, [x, y, far] = p.at
  if (p.is === 'goes') {
    // Up and out, faster and faster: the last of her is gone in a tenth of a second.
    p.v = [ease(p.v[0], p.to![0], SOON * 0.6, dt), ease(p.v[1], p.to![1], SOON * 0.6, dt), ease(p.v[2], 14, 3, dt)]
    p.at = [x + p.v[0] * dt, y + p.v[1] * dt, far + p.v[2] * dt]
    p.mid = l.put(p.at as unknown as In, p.at[2])
    if (Math.abs(p.at[0]) > 1.7 || Math.abs(p.at[1]) > 1.9) go(p, 'out')
    return
  }
  const goal: readonly [number, number, number] = p.is === 'lands' ? l.see(add(p.seat!, [0, 1, 0], MID[1])) : [p.to![0] + 0.035 * Math.sin(t * 0.9), p.to![1] + 0.03 * Math.sin(t * 1.35 + 1), p.to![2] + 0.8 * Math.sin(t * 0.7)]
  const sweeps = p.sweeps && p.tick - p.sweeps < SWEEP.long * 60, b = l.round(p.mid, reach(works(p), sweeps ? 0.8 : 0), held(p)), mid = (h.left + h.right) / 2
  // To his other side she goes over his head; and where there is no room for that as large as she is, from farther off.
  let [gx, gy, gf] = goal
  const over = x + p.v[0] * 0.3 + b.right > h.left && x + p.v[0] * 0.3 - b.left < h.right, passes = Math.sign(gx - mid) !== Math.sign(x - mid) && Math.abs(gx - x) > 0.05
  if ((over || passes) && p.is === 'flies') {
    const room = 1 - EDGE - h.top, need = b.low + b.top + 0.04
    if (need > room) gf = Math.max(gf, Math.min(46, far * (need / Math.max(0.12, room))))
    gy = Math.max(gy, Math.min(1 - EDGE - b.top, h.top + b.low + 0.03))
    // And not before she is high enough.
    if (passes && !over && y - b.low < h.top) gx = x < mid ? Math.min(gx, h.left - b.right - 0.02) : Math.max(gx, h.right + b.left + 0.02)
  }
  const stiff: readonly [number, number, number] = p.is === 'lands' ? [4.2, 4.6, 3.6] : [2.5, 3.2, 2.1], most = [1.15, 1.5, 34] as const, goals = [gx, gy, gf], a = p.at, v = p.v
  for (const k of [0, 1, 2] as const) {
    const o = stiff[k]!, q = goals[k]! - a[k]
    v[k] += (o * o * q - 2 * o * v[k]) * dt
    v[k] = clamp(v[k], -most[k]!, most[k]!)
    if (k === 1 && p.comes) v[k] = -COMES
    a[k] += v[k] * dt
  }
  if (p.comes && (inside(a[0]!, a[1]!, b) || a[1]! < -0.2)) p.comes = false
  const last = p.is === 'lands' && len(sub(p.mid, add(p.seat!, [0, 1, 0], MID[1]))) < 4, [nx, ny] = held_(a, b, h, !p.comes && (p.is !== 'lands' || inside(gx, gy, b)), !last)
  if (nx !== a[0]) { a[0] = nx; v[0] *= 0.5 }
  if (ny !== a[1]) { a[1] = ny; v[1] *= 0.5 }
  p.mid = l.put(a as unknown as In, a[2])
  if (p.is === 'lands' && len(sub(p.mid, add(p.seat!, [0, 1, 0], MID[1]))) < 0.7) go(p, 'sits')
}
/** There, or as near to it as she neither touches him nor the edge. */
function held_([x, y]: readonly number[], b: Box, h: Box, edge: boolean, him: boolean): [number, number] {
  let [a, c] = [x!, y!]
  const into = (v: number, low: number, high: number): number => (low > high ? (low + high) / 2 : clamp(v, low, high))
  if (edge) { a = into(a, EDGE - 1 + b.left, 1 - EDGE - b.right); c = into(c, EDGE - 1 + b.low, 1 - EDGE - b.top) }
  if (him && meets(a, c, b, h)) {
    // Out of there the shortest way that is in the picture.
    const ways: [number, number, number][] = [[h.left - b.right, c, 0], [h.right + b.left, c, 0], [a, h.top + b.low, 0]]
    for (const w of ways) w[2] = Math.abs(w[0] - a) * 1.3 + Math.abs(w[1] - c) + (inside(w[0], w[1], b, 0) ? 0 : 5)
    const [na, nc] = ways.sort((p, q) => p[2] - q[2])[0]!
    a = na
    c = nc
  }
  return [a, c]
}
/** From where she sits into the air. */
function rises(p: Play, l: Lens): void { p.at = l.see(p.mid); p.v = [0, 0.4, 0]; p.comes = false }
/** From where she sits or flies to a place where she can sit. */
function lands(p: Play, l: Lens, s: State, seat: V3): void {
  if (p.is === 'sits' && hides(l, p.mid)) go(p, 'out')
  if (p.is === 'out') enters(p, l, s, l.see(add(seat, [0, 1, 0], MID[1])))
  else if (p.is === 'sits') rises(p, l)
  p.seat = seat
  go(p, 'lands')
}
/** Out of the picture, over the edge that is nearest. */
function leaves(p: Play, l: Lens): void {
  if (p.is === 'sits') p.at = l.see(p.mid)
  const [x, y] = p.at, side = 1 - Math.abs(x) < (1 - y) * 0.6
  p.to = side ? [Math.sign(x) * GOES, 0.5, 0] : [Math.sign(x) * 0.4, GOES, 0]
  p.seat = null
  go(p, 'goes')
}
/** There nobody sees her: behind the lens, or out of the picture. */
const hides = (l: Lens, mid: V3): boolean => { const [x, y, far] = l.see(mid); return far < 1 || Math.abs(x) > 1.3 || Math.abs(y) > 1.3 }
/** Into the picture, to there. If she has not been in it for a while and he rolls: from behind whoever looks, over the lens, large, and away to her place. Else down over its upper edge, from farther off. */
function enters(p: Play, l: Lens, s: State, [x, y, far]: readonly [number, number, number]): void {
  const sweeps = s.tick - p.swept > SWEEP.again && Math.abs(s.ride.v) > 3.5 && !s.fall && !s.ride.air && y > 0.1 && far < 30
  p.sweeps = 0
  p.yaw = l.yaw - 0.5 * (Math.sign(x) || 1)
  p.comes = true
  if (sweeps) { p.at = [x * 1.25, 1.75, SWEEP.near]; p.v = [0, -COMES, 13]; p.swept = p.sweeps = s.tick }
  else { p.at = [clamp(x, -0.7, 0.7), 1.35, Math.max(27, far)]; p.v = [0, -COMES, 0] }
  p.mid = l.put(p.at as unknown as In, p.at[2])
  go(p, 'flies')
}

// ---- how one sees it

/** Three or four strokes, and then she sails a little. */
const works = (p: Play): number => {
  const t = p.tick / 60, sails = smooth((Math.sin(t * 1.9) + 0.25) * 2)
  return p.is === 'goes' ? 0.85 : p.is === 'lands' ? 0.5 : clamp(0.1 + 0.34 * sails + Math.max(0, p.v[1]) * 0.35, 0.1, 0.8)
}
const held = (p: Play): Frame => at(standing([0, 0, 0], p.yaw), [0, 0, 0], 0, p.bank, p.nod)
function shows(p: Play, l: Lens, s: State): Staged | null {
  const [x, y] = l.see(p.mid), sits = p.is === 'sits'
  void s
  // Out of the picture nobody draws her, but for her shadow on her way into it.
  if (!sits && !p.sweeps && (Math.abs(x) > 1.6 || Math.abs(y) > 1.8)) return null
  const f = sits ? standing([0, 0, 0], p.yaw) : held(p), o = add(add(p.mid, f.x, -MID[0]), f.y, -MID[1]), lands = p.is === 'lands' ? 1 - smooth((len(sub(p.mid, add(p.seat!, [0, 1, 0], MID[1]))) - 1) / 5) : 0, since = (p.tick - p.sweeps) / 60
  return { frame: { ...f, o: sits ? p.seat! : o }, mid: p.mid, flies: sits ? 0 : 1, works: works(p), tuck: p.sweeps && since < SWEEP.long ? 1 - smooth((since - 0.3) / (SWEEP.long - 0.3)) : 0, feet: sits ? 1 : Math.max(lands, p.is === 'goes' || p.tick - p.since < 12 ? 1 - smooth((p.tick - p.since) / 14) : 0) }
}
