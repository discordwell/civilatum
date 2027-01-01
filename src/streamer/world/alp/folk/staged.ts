import { add, clamp, cross, dot, len, mul, smooth, sub, unit, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at } from '../../cast/paint'
import { heart } from '../../ride/fall'
import { along, topOfAll } from '../../ride/frame'
import type { Shot, State, World } from '../../types'
import { tallAt } from '../flora/grows'
import { SIZE, standing } from './jackdaw'

// Where the jackdaw is in the picture. What she does is in the rules (shows.ts, fetch.ts); where one sees her do it is worked out here, for the picture that is being drawn: the way is the wish and the picture is the rule (an art director, 2027-01-01: she was in six of his seven rejects, in pieces).
//
// In the air she has a place in the picture and not in the world: beyond him, beside his helmet, whole, about a fifth of the picture wide, on the side to which the way goes. Of all places that are free she takes the one that lies nearest to the way, goes there softly, and never through him or over the
// edge: from one side to the other she goes over his head. When none is free, in a tunnel of grass, under a roof, she sits down ahead on the way and waits for him. When there is nowhere to sit either, or the lens belongs to somebody else, she is out of the picture at once.
//
// It lives beside the state, as an eye does (ride/eye.ts): it goes on by the ticks that have passed, and begins afresh with a new run. So nothing in the rules may ask where she is drawn.

/** What she is at, and where she would be if nobody looked. */
export type Wish =
  /** Before him, where the way goes on: so far round to his left from where he looks, in radians. */
  | { is: 'flies'; round: number; /** He is up on something narrow: there she is as nearly as she can where it goes. */ exactly: boolean; way: readonly V3[] }
  /** Beside him, where he stands: at one of these points. */
  | { is: 'sits'; on: readonly V3[] }
  /** There, and nowhere else; `stays`: whoever comes by. */
  | { is: 'there'; at: V3; stays?: boolean }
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
const as = (x: number, y: number, z: number): V3 => [x * SIZE, y * SIZE, z * SIZE]
const MID = as(0.6, 2.9, 0)
const AIR: readonly V3[] = [as(3.35, 0.3, 0), as(2.3, 1.2, 0), as(-3.3, -0.35, 0.7), as(-3.3, -0.35, -0.7), as(-0.6, -1.15, 0)]
const TIP = { ahead: 1.1, out: 6.9, rests: 0.7, beats: 3.9, tucked: 0.52 } as const
const STANDS: readonly V3[] = [as(-3.95, -1.6, 0), as(2.05, 0.6, 0), as(1.2, 1.4, 0), as(0.4, -2.85, 0.6), as(0.4, -2.85, -0.6), as(-1.2, -0.5, 0.95), as(-1.2, -0.5, -0.95)]
/** So wide she is in the picture, as a part of it; upright the picture is so narrow that it has to be more. And so many metres beyond him at least, and at most: 2.5 to 4 wheels, and some more where the lens is long; and never farther before it than the last. */
const WIDE = { lies: 0.215, stands: 0.34 } as const, BEYOND = [6.5, 11.5, 30] as const, FAR = 31
/** In halves of the picture: as near to its edge as that she may come. In metres at him: as near to his outline, a quarter of a wheel and his whiskers. */
const EDGE = 0.045, CLEAR = 0.66
/** How high she is beside him, and where she is best: as high as his helmet, or a little higher; and how many lanes she tries. */
const BESIDE = [0.22, 0.5] as const, BEST = 0.5, TRIES = 14
/** What it costs to be so far round from the way, in radians: whoever rides at her and always finds her a little beside there rides in a circle; so far from her best height; farther off, and nearer; in another lane than now; and to go up or down. */
const DEAR = { round: 0.2, exactly: 0.11, high: 0.3, far: 0.9, near: 0.3, other: 0.35, moves: 0.8 } as const
/** No farther round from the way than that, or she shows him a wrong one; and than that up on planks and ridges, where whoever steers at her beside the way steers over the edge. Where it goes on behind him she is so far round, on that side, and draws him round; and stays on it until it is well before him. */
const WRONG = 0.6, NARROW = 0.17, SEEN = 1.05, BEHIND = { from: 1.3, keeps: 2.1 } as const
/** Ticks between two looks for a place; so long she looks in vain before she sits down; so long she stays where she sits, at least; and so long she is gone. */
const LOOKS = 7, VAIN = 75, STAYS = 34, RESTS = Number(process.env.RE ?? 50)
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

const KX = Number(process.env.KX ?? 2)
type In = readonly [x: number, y: number]
interface Box { left: number; right: number; low: number; top: number }
/** A lane of the picture: to his left (-1), over his head (0), to his right (1); how high; and how many metres before the lens. In which she is wherever the way goes: he turns, and the lens after him, and she stays where she flies in the world. */
interface Lane { k: number; y: number; far: number }
interface Play {
  tick: number
  /** `flies`: at a place in the picture. `lands`: on her way to a place in the world, in the air. `sits`: there. `goes`: out of the picture. `out`: she is not in it. */
  is: 'flies' | 'lands' | 'sits' | 'goes' | 'out'
  since: number
  /** Across the picture and up it, from -1 to 1, and how many metres before the lens; and how fast that changes. */
  at: [number, number, number]
  v: [number, number, number]
  /** In the air before him: the lane in which she is, and in which direction from him the way goes on, as the world has it. Else the way out: how fast, across and up. */
  lane: Lane | null
  way: number
  /** Where across the picture that was a moment ago, and how fast it goes. */
  goal: number
  drifts: number
  out: readonly [number, number]
  seat: V3 | null
  /** To which side of him it goes on, 1 his left, as long as that is behind him. */
  side: number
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
  return [...AIR, ...[1, -1].flatMap((k): V3[] => [as(TIP.ahead - 2 * tuck, TIP.rests, out * k), as(TIP.ahead, TIP.rests + high, (out - high * 0.45) * k), as(TIP.ahead, TIP.rests - high * 0.75, (out - high * 0.2) * k)])]
}
/** Where he is in it, with room round him: his cheese, and he himself up to whoever sits on him. */
function his(l: Lens, s: State): Box[] {
  const round = (balls: readonly (readonly [V3, number])[]): Box => {
    const b: Box = { left: 9, right: -9, low: 9, top: -9 }
    for (const [p, r] of balls) {
      const [x, y, far] = l.see(p), k = (r + CLEAR) / Math.max(far, 0.5)
      b.left = Math.min(b.left, x - k / l.wide); b.right = Math.max(b.right, x + k / l.wide); b.low = Math.min(b.low, y - k / l.tall); b.top = Math.max(b.top, y + k / l.tall)
    }
    return b
  }
  return s.fall ? [round([[heart(s), 1.5]])] : [round([[along(s, 2.95), 1.05], [topOfAll(s), 0.3]]), round([[along(s, 1), 1.3]])]
}
const meets = (x: number, y: number, b: Box, h: readonly Box[]): boolean => h.some((o) => x + b.right > o.left && x - b.left < o.right && y + b.top > o.low && y - b.low < o.top)
const inside = (x: number, y: number, b: Box, by = EDGE): boolean => x - b.left > by - 1 && x + b.right < 1 - by && y - b.low > by - 1 && y + b.top < 1 - by

const go = (p: Play, is: Play['is']): void => { p.is = is; p.since = p.tick; p.vain = 0 }

/** Where one sees her in this picture, and how; null: not at all. `calm`: she does not sweep over the lens. */
export function staged(s: State, w: World, shot: Shot, wish: Wish, from: V3): Staged | null {
  const l = new Lens(shot), had = plays.get(s), gone = had ? s.tick - had.tick : 0, fresh = !had || gone < 0 || gone > 40
  const p: Play = fresh ? { tick: s.tick, is: 'out', since: s.tick, at: [0, 2, 30], v: [0, 0, 0], lane: null, way: NaN, goal: NaN, drifts: 0, out: [0, 0], seat: null, side: 0, asked: -99, vain: 0, yaw: l.yaw - 0.9, turns: 0, bank: 0, nod: 0, mid: from, eye: shot.at, aim: shot.aim, swept: had && gone > 0 ? had.swept : -1e9, sweeps: 0, comes: false } : had
  if (fresh) plays.set(s, p)
  // A lens that is somewhere else from one picture to the next: there nobody sees how she got there.
  const cuts = !fresh && gone > 0 && (len(sub(shot.at, p.eye)) > 1.2 + gone * 0.9 || dot(unit(sub(shot.aim, shot.at)), unit(sub(p.aim, p.eye))) < Math.cos(0.12 + gone * 0.07))
  p.eye = shot.at
  p.aim = shot.aim
  const lent = !!(shot.both || shot.also || shot.still), h = his(l, s)
  if (fresh || cuts) begins(p, l, s, w, wish, h, lent)
  for (let left = Math.min(gone, 40); left > 0; left -= 2) { const ticks = Math.min(2, left); p.tick = s.tick - left + ticks; const now = lent ? { is: 'away' } as const : wish; if (now.is === 'flies') heads(p, s.ride.yaw + shown(p, now.round), ticks / 60); decides(p, l, s, w, now, h); moves(p, l, s.ride.at, h, ticks / 60) }
  p.tick = s.tick
  const now = p.is === 'out' ? null : shows(p, l, s)
  seen.set(s, { tick: s.tick, mid: now && now.mid })
  return now
}

/** She is there, whoever looks, and goes on from there. */
export function holds(s: State, shot: Shot, foot: V3, yaw: number): void {
  const was = plays.get(s)
  plays.set(s, { ...(was ?? { swept: -1e9 }), tick: s.tick, is: 'sits', since: s.tick, at: [0, 0, 20], v: [0, 0, 0], lane: null, way: NaN, goal: NaN, drifts: 0, out: [0, 0], seat: foot, side: 0, asked: -99, vain: 0, yaw, turns: 0, bank: 0, nod: 0, mid: add(foot, [0, 1, 0], MID[1]), eye: shot.at, aim: shot.aim, sweeps: 0, comes: false })
}
/** Nobody has seen her before this picture: she is where she belongs already. */
function begins(p: Play, l: Lens, s: State, w: World, wish: Wish, h: readonly Box[], lent: boolean): void {
  p.v = [0, 0, 0]
  p.lane = null
  p.seat = null
  p.goal = NaN
  p.asked = -99
  if (lent || wish.is === 'away') return go(p, 'out')
  if (wish.is === 'there') { p.seat = wish.at; p.mid = add(wish.at, [0, 1, 0], MID[1]); return go(p, hides(l, p.mid) || l.see(p.mid)[2] > SMALL || fits(p, l, wish.at, h) ? 'sits' : 'out') }
  if (wish.is === 'flies') {
    p.way = s.ride.yaw + shown(p, wish.round)
    p.lane = laneOf(p, l, s, w, wish.exactly, h)
    if (p.lane) {
      const { y, far } = p.lane, x = clamp(towards(l, s.ride.at, p.way, far), -0.66, 0.66)
      p.at = [x, y, far]
      p.mid = l.put([x, y], far)
      p.yaw = l.yaw - 0.9 * (Math.sign(x) || 1)
      return go(p, 'flies')
    }
  }
  const seat = seatOf(p, l, w, wish, h, s.ride.at)
  if (!seat) return go(p, 'out')
  p.seat = seat
  p.mid = add(seat, [0, 1, 0], MID[1])
  go(p, 'sits')
}

// ---- where there is room

/** How far round she shows it. Right behind him left and right are the same, and she had gone from one to the other with every look, and he after her in a circle. */
function shown(p: Play, round: number): number {
  const a = Math.abs(round)
  if (a < BEHIND.from) p.side = 0
  else if (!p.side) p.side = Math.sign(round)
  else if (a < BEHIND.keeps) p.side = Math.sign(round)
  return p.side ? p.side * SEEN : clamp(round, -SEEN, SEEN)
}
/** So many metres before the lens she is as wide as she should be. */
function farOf(l: Lens, his_: number): number {
  const wide = l.wide / l.tall > 1 ? WIDE.lies : WIDE.stands, long = 8 * SIZE
  return clamp(long / (2 * l.wide * wide), his_ + BEYOND[0], his_ + (l.wide / l.tall > 1 ? BEYOND[1] : BEYOND[2]))
}
/** From where to where across the picture she may be in a lane, as far as she reaches round her middle; null: there is no room. */
function across(k: number, y: number, b: Box, h: readonly Box[]): readonly [from: number, to: number] | null {
  const mid = (h[0]!.left + h[0]!.right) / 2, by = k ? h.filter((o) => y - b.low < o.top && y + b.top > o.low) : []
  const from = k > 0 ? Math.max(mid, ...by.map((o) => o.right + b.left)) : EDGE - 1 + b.left, to = k < 0 ? Math.min(mid, ...by.map((o) => o.left - b.right)) : 1 - EDGE - b.right
  return from < to ? [from, to] : null
}
/** Where across the picture somebody is, so many metres before the lens, who is in that direction from him. */
function towards(l: Lens, him: V3, way: number, far: number): number {
  const d: V3 = [Math.cos(way), 0, -Math.sin(way)], goes = dot(d, l.ahead), [x, , his_] = l.see(him)
  if (goes < 0.12) return 9 * Math.sign(dot(d, l.right))
  return (x * l.wide * his_ + ((far - his_) / goes) * dot(d, l.right)) / (l.wide * far)
}
/** The lane in which she is nearest to the way, of those that are free where she would be in it. */
function laneOf(p: Play, l: Lens, s: State, w: World, exactly: boolean, h: readonly Box[]): Lane | null {
  const him = add(s.ride.at, [0, 1, 0], 2), far = farOf(l, l.see(him)[2]), was = p.is === 'flies' ? p.lane : null, head = h[0]!, all: { lane: Lane; x: number; dear: number }[] = [], round = (q: V3): number => turn(Math.atan2(him[2] - q[2], q[0] - him[0]) - p.way), aside = turn(p.way - s.ride.yaw)
  for (const k of [-1, 0, 1]) for (const [f0, dear] of [[far, 0], [far * 1.3, DEAR.far], ...(Math.abs(aside) > 0.5 ? [[far * 0.8, DEAR.near] as const] : [])] as const) {
    const side = k || (towards(l, him, p.way, f0) < 0 ? -1 : 1), turned = at(standing([0, 0, 0], l.yaw - 0.92 * side), [0, 0, 0], 0, -0.25 * side, 0), large = (f: number): Box => l.round(l.put([side * 0.4, 0.4], f), reach(0.35, 0), turned)
    // Between him and the edge there is so much room, and over his head: where it is not enough she is farther off.
    let b = large(f0)
    const room0 = k ? (k < 0 ? head.left - (EDGE - 1) : 1 - EDGE - head.right) : 1 - EDGE - head.top, f = f0 * Math.max(1, ((k ? b.left + b.right : b.low + b.top) + 0.07) / Math.max(0.05, room0))
    if (f > FAR) continue
    if (f > f0) b = large(f)
    for (const low of k ? BESIDE : [head.top + b.low + 0.03]) {
      let y: number = low, x = 0, room: ReturnType<typeof across> = null
      // Where the ground goes up before him she is so much higher.
      for (let i = 0; i < 3; i++) {
        room = across(k, y, b, h)
        if (!room) break
        x = clamp(towards(l, him, p.way, f), room[0], room[1])
        const lacks = lowest(w, l.put([x, y], f))
        if (lacks < 0.05) break
        y += (lacks + 0.1) / (f * l.tall)
      }
      if (!room || y + b.top > 1 - EDGE || y - b.low < EDGE - 1) continue
      const off = round(l.put([x, y], f)), edge = aside > 0 ? x <= EDGE - 1 + b.left + 0.01 : x >= 1 - EDGE - b.right - 0.01
      // Where the way is beyond the edge of the picture she is at that edge.
      if (Math.abs(off) > (exactly ? NARROW : WRONG) && (exactly || !edge)) continue
      all.push({ lane: { k, y, far: f }, x, dear: (off / (exactly ? DEAR.exactly : DEAR.round)) ** 2 + (k ? ((y - BEST) / DEAR.high) ** 2 : 0.3) + dear + (f / f0 - 1) * DEAR.far * 2 + (was ? (was.k === k ? 0 : DEAR.other) + Math.abs(y - was.y) * DEAR.moves : 0) })
    }
  }
  let half: Lane | null = null
  for (const { lane, x } of all.sort((a, b) => a.dear - b.dear).slice(0, TRIES)) {
    const is = free(w, l, l.put([x, lane.y], lane.far))
    if (is === 'free') return lane
    if (is === 'half') half ??= lane
  }
  if (!half && (globalThis as any).WHY) console.log('   no lane, way', turn(p.way - s.ride.yaw).toFixed(2), 'head', [head.left, head.right, head.top].map((v) => v.toFixed(2)).join(), all.slice(0, 5).map(({ lane, x }) => { const q = l.put([x, lane.y], lane.far), eye = l.shot.at; return `${lane.k}|${lane.y.toFixed(2)}|${lane.far.toFixed(0)} x ${x.toFixed(2)} lacks ${lowest(w, q).toFixed(1)} grass ${tallAt(w, q[0], q[2]).toFixed(1)} touch ${w.solid.touch(q, 1.9).length} ray ${w.solid.ray(eye, q) ? len(sub(w.solid.ray(eye, q)!.at, eye)).toFixed(0) : '-'} ${grassy(w, eye, q, 0.45) ? 'grassy' : ''}` }).join(' ; '))
  return half
}
/** So many metres she is too low there: over whatever is under her she has room, over the grass too. */
function lowest(w: World, q: V3): number {
  const g = w.solid.under(q[0], q[1] + 9, q[2])?.y ?? -1e3
  return 2.4 + tallAt(w, q[0], q[2]) * 1.15 - (q[1] - g)
}
/** Nothing stands between the lens and her, she is in nothing, and under her there is room, over the grass too. `half`: one sees her, but not all of her wings. */
function free(w: World, l: Lens, q: V3): 'free' | 'half' | null {
  const eye = l.shot.at, under = w.solid.under(q[0], q[1] + 1, q[2])?.y ?? -1e3
  if (q[1] - under < 2.3 + tallAt(w, q[0], q[2]) * 1.15 || w.solid.touch(q, 1.9).length || w.solid.ray(eye, q) || grassy(w, eye, q, 0.45)) return null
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
function fits(p: Play, l: Lens, seat: V3, h: readonly Box[]): boolean {
  const mid = add(seat, [0, 1, 0], MID[1]), [x, y, far] = l.see(mid)
  if (far < 2) return false
  const b = l.round(mid, STANDS, standing([0, 0, 0], p.is === 'sits' ? p.yaw : stood(l, x)))
  return inside(x, y, b) && !meets(x, y, b, h)
}
/** Where on the way, or beside him, she can sit down: whole, beside him in the picture, and seen from bill to foot. */
function seatOf(p: Play, l: Lens, w: World, wish: Wish, h: readonly Box[], him: V3): V3 | null {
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

/** The way is looked for anew twice a second, and then it may go elsewhere from one tick to the next: she goes there in a tenth of one. */
function heads(p: Play, way: number, dt: number): void { p.way = p.way === p.way ? p.way + turn(way - p.way) * (1 - Math.exp(-10 * dt)) : way }

/** One look at it: where she goes from here. */
function decides(p: Play, l: Lens, s: State, w: World, wish: Wish, h: readonly Box[]): void {
  // Once she is on her way out nothing calls her back, and when she is gone she is for a moment.
  if (p.is === 'goes') return
  if (wish.is === 'away') { if (p.is !== 'out') leaves(p, l); return }
  if (wish.is === 'there') return bell(p, l, s, wish.at, !!wish.stays, h)
  if (p.is === 'sits' && hides(l, p.mid)) go(p, 'out')
  const whole = !p.seat || fits(p, l, p.seat, h)
  if ((p.tick - p.asked < LOOKS && whole) || (p.is === 'out' && p.tick - p.since < RESTS)) return
  p.asked = p.tick
  if (wish.is === 'flies' && p.way !== p.way) p.way = s.ride.yaw + shown(p, wish.round)
  const him = s.ride.at, far = (q: V3): number => Math.hypot(q[0] - him[0], q[2] - him[2]), near = p.seat ? far(p.seat) : 0
  // She stays where she sits until he is almost there.
  if (p.seat && whole && (wish.is === 'sits' ? wish.on.some((q) => Math.hypot(q[0] - p.seat![0], q[2] - p.seat![2]) < 4) : p.is === 'lands' || p.tick - p.since < STAYS)) return
  if (wish.is === 'flies') {
    const lane = laneOf(p, l, s, w, wish.exactly, h)
    if (lane) return flew(p, l, s, lane)
    if (p.seat && whole && near > NEAR.at + Math.abs(s.ride.v) * NEAR.soon) return
  }
  // Nowhere in the air: for a while she stays where she is, for he passes most things in a second; and longer where something only hides her.
  if (p.is === 'flies' && !(wish.is === 'flies' && wish.exactly && p.vain > LOOKS * 2) && (p.vain += LOOKS) < (w.solid.touch(p.mid, 1.9).length ? VAIN : VAIN * 2.5)) return
  const seat = seatOf(p, l, w, wish.is === 'flies' ? { ...wish, way: wish.way.filter((q) => far(q) > near + 3) } : wish, h, him)
  if (seat) lands(p, l, s, seat)
  else if (p.is !== 'out') leaves(p, l)
}
/** On the bell. Where one does not see it she is there without a word; far off she is small, and whoever turns his lens past her may. Nearer she is gone before she is in his way. */
function bell(p: Play, l: Lens, s: State, at: V3, stays: boolean, h: readonly Box[]): void {
  const mid = add(at, [0, 1, 0], MID[1]), off = hides(l, mid), [x, y, far] = l.see(mid), good = off || stays || far > SMALL || fits(p, l, at, h)
  if (p.is === 'sits' && p.seat && len(sub(p.seat, at)) < 1) { if (!good) leaves(p, l) }
  else if (p.is === 'out' || (p.is === 'sits' && hides(l, p.mid))) { if (off) { p.seat = at; p.mid = mid; go(p, 'sits') } else if (!good || Math.abs(x) > 0.8 || Math.abs(y) > 0.8) p.since = p.tick; else if (p.tick - p.since > RESTS) lands(p, l, s, at) }
  else if (off || !good || Math.abs(x) > 0.94 || Math.abs(y) > 0.94) leaves(p, l)
  else if (p.is !== 'lands') lands(p, l, s, at)
}
/** Into that lane. */
function flew(p: Play, l: Lens, s: State, lane: Lane): void {
  p.lane = lane
  p.vain = 0
  if (p.is === 'flies') return
  p.seat = null
  if (p.is === 'out') return enters(p, l, s, [clamp(towards(l, s.ride.at, p.way, lane.far), -0.66, 0.66), lane.y, lane.far])
  if (p.is === 'sits') rises(p, l)
  go(p, 'flies')
}

// ---- how she goes

function moves(p: Play, l: Lens, him: V3, h: readonly Box[], dt: number): void {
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
  flies(p, l, him, h, dt)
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
function flies(p: Play, l: Lens, him: V3, h: readonly Box[], dt: number): void {
  const t = p.tick / 60, [x, y, far] = p.at
  if (p.is === 'goes') {
    // Up and out, faster and faster: the last of her is gone in a tenth of a second.
    p.v = [ease(p.v[0], p.out[0], SOON * 0.6, dt), ease(p.v[1], p.out[1], SOON * 0.6, dt), ease(p.v[2], 14, 3, dt)]
    p.at = [x + p.v[0] * dt, y + p.v[1] * dt, far + p.v[2] * dt]
    p.mid = l.put(p.at as unknown as In, p.at[2])
    if (Math.abs(p.at[0]) > 1.7 || Math.abs(p.at[1]) > 1.9) go(p, 'out')
    return
  }
  const sweeps = p.sweeps && p.tick - p.sweeps < SWEEP.long * 60, b = l.round(p.mid, reach(works(p), sweeps ? 0.8 : 0), held(p)), head = h[0]!, mid = (head.left + head.right) / 2
  let [gx, gy, gf] = p.is === 'lands' ? l.see(add(p.seat!, [0, 1, 0], MID[1])) : [0, p.lane!.y, p.lane!.far + 0.8 * Math.sin(t * 0.7)]
  if (p.is === 'flies') {
    const room = across(p.lane!.k, gy, b, h) ?? [mid, mid], column = (q: number): boolean => q + b.right > head.left && q - b.left < head.right
    gx = clamp(towards(l, him, p.way, Math.max(far, 12)) + 0.02 * Math.sin(t * 0.9), room[0], room[1])
    // Over his head, and on her way to his other side, she is as high as that takes, and as far off; and she does not go there before she is.
    if (!p.lane!.k || column(x + p.v[0] * 0.25) || (gx - mid) * (x - mid) < 0) {
      const over = head.top + b.low + 0.03, most = 1 - EDGE - b.top
      if (over > most) gf = Math.max(gf, Math.min(FAR, (far * (b.low + b.top + 0.05)) / Math.max(0.1, 1 - EDGE - head.top)))
      gy = p.lane!.k ? Math.max(gy, over) : over
      if (!column(x) && y - b.low < head.top && (column(gx) || (gx - mid) * (x - mid) < 0)) gx = x < mid ? head.left - b.right - 0.02 : head.right + b.left + 0.02
      gy = Math.min(gy, most)
    }
    gy += 0.02 * Math.sin(t * 1.35 + 1)
  }
  // How fast that goes across the picture: she does not run after it.
  p.drifts = ease(p.drifts, p.goal === p.goal ? clamp((gx - p.goal) / dt, -2, 2) : 0, 12, dt)
  p.goal = gx
  const stiff: readonly [number, number, number] = p.is === 'lands' ? [4.2, 4.6, 3.6] : [5 * KX, 3.8 * KX, 2.4 * KX], most = [2 * KX, 1.6 * KX, Math.max(34 * KX, far * 1.7)] as const, goals = [gx, gy, gf], a = p.at, v = p.v
  for (const k of [0, 1, 2] as const) {
    const o = stiff[k]!, q = goals[k]! - a[k]
    v[k] += (o * o * q - 2 * o * (v[k] - (k ? 0 : p.drifts))) * dt
    v[k] = clamp(v[k], -most[k]!, most[k]!)
    if (k === 1 && p.comes) v[k] = -COMES
    a[k] += v[k] * dt
  }
  if (p.comes && (inside(a[0]!, a[1]!, b) || a[1]! < -0.2)) { p.comes = false; v[1] *= 0.4 }
  const last = p.is === 'lands' && len(sub(p.mid, add(p.seat!, [0, 1, 0], MID[1]))) < 4, [nx, ny] = held_(a, b, h, !p.comes && (p.is !== 'lands' || inside(gx, gy, b)), !last)
  if (nx !== a[0]) { a[0] = nx; v[0] *= 0.5 }
  if (ny !== a[1]) { a[1] = ny; v[1] *= 0.5 }
  p.mid = l.put(a as unknown as In, a[2])
  if (p.is === 'lands' && len(sub(p.mid, add(p.seat!, [0, 1, 0], MID[1]))) < 0.7) go(p, 'sits')
}
/** There, or as near to it as she neither touches him nor the edge. */
function held_([x, y]: readonly number[], b: Box, h: readonly Box[], edge: boolean, him: boolean): [number, number] {
  let [a, c] = [x!, y!]
  const into = (v: number, low: number, high: number): number => (low > high ? (low + high) / 2 : clamp(v, low, high))
  if (edge) { a = into(a, EDGE - 1 + b.left, 1 - EDGE - b.right); c = into(c, EDGE - 1 + b.low, 1 - EDGE - b.top) }
  for (const o of him ? h : []) {
    if (!meets(a, c, b, [o])) continue
    // Out of there up, if that is not far, or to the side on which she is anyway.
    const up = o.top + b.low, aside = a < (o.left + o.right) / 2 ? o.left - b.right : o.right + b.left, high = up + b.top < 1 - EDGE * 0.5, near = aside - b.left > EDGE * 0.5 - 1 && aside + b.right < 1 - EDGE * 0.5
    if (high && (!near || up - c < Math.abs(aside - a))) c = up
    else a = aside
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
  p.out = side ? [Math.sign(x) * GOES, 0.5] : [Math.sign(x) * 0.4, GOES]
  p.seat = null
  go(p, 'goes')
}
/** There nobody sees her: behind the lens, or out of the picture. */
const hides = (l: Lens, mid: V3): boolean => { const [x, y, far] = l.see(mid); return far < 1 || Math.abs(x) > 1.3 || Math.abs(y) > 1.3 }
/** Into the picture, to there. If she has not been in it for a while and he rolls: from behind whoever looks, over the lens, large, and away to her place. Else down over its upper edge, from farther off. */
function enters(p: Play, l: Lens, s: State, [x, y, far]: readonly [number, number, number]): void {
  const sweeps = s.tick - p.swept > SWEEP.again && Math.abs(s.ride.v) > 3.5 && !s.fall && !s.ride.air && Math.abs(x) > 0.4 && far < 30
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
