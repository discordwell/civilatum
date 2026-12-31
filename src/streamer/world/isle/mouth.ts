import { KEEPS, METRES, wanted } from '../ride/lure'
import { strays } from '../ride/pull'
import { handOf, joined, means, type Hand } from '../ride/steer'
import { clamp, wrap } from '../ride/tuning'
import type { Site, State, V3, Wheel, World } from '../types'

// The last metres into a toy. Whoever comes rolling at what he sees of it is turned before its mouth and goes in straight, as a ball does that runs over the rim of a funnel. It is far less
// than he would have to steer himself, and nobody who steers away from it, stands, or looks elsewhere is touched: as long as the hand points to one side no toy turns him to the other.

export interface Mouth {
  /** Where one goes in, and which way; without one it is open to all sides: pins, a trampoline. */
  at: V3
  yaw?: number
  /** What he looks at when he wants to be in it, on the ground, if that is not the mouth itself: the middle of a loop. */
  seen?: V3
  /** From so many metres before it on. */
  deep: number
  /** So many metres of straight way he has before it, at most: fewer where there is something in the way. */
  run?: number
  /** At most this fast he comes to it, and at least; m/s. */
  most?: number
  least?: number
  /** For whoever comes swimming, too. */
  wet?: boolean
}

/** So many metres he may look past it, and near it at most so far, in radians; how sharply it turns him, a tick; so far to either side of its line he is still before the mouth; so many metres straight before it he comes round to, and in the funnel at most. */
const ASIDE = 8.8, PAST = 0.52, TURNS = 0.036, CONE = 0.75, STRAIGHT = 5, RUN = 9
/** The hand points there when the toy, or the way in, lies so far to its side, in radians; and as long as the way in is within so much of where he looks, he turns the slower past it (ride/steer.ts). */
const WANTS = 0.08, LOOKS = 0.35
/** So many metres more it may be to go round the way the hand points. */
const ROUND = 9
/** Ticks for which no other toy has him once he is in one. */
const PEACE = 150
/** The bends he makes on his way there, in metres: wide ones while he is far off, and right before it as tight as it takes. */
const bend = (d: number): number => (d < 5 ? 2.2 : clamp(d * 0.3, 3.9, 8))

const to = (a: V3, b: V3): number => Math.atan2(a[2] - b[2], b[0] - a[0])
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const round = (a: number): number => { const u = ((a % TAU) + TAU) % TAU; return u > TAU - 0.06 ? 0 : u }
const TAU = Math.PI * 2

/** The shortest way for a wheel from where it is, as it stands, into the mouth, as that lies: a bend, a straight piece, a bend (Dubins, 1957). How far round to the left the first bend goes, and how long all of it is.
 * Of those whose first bend goes where the hand points, if it points to a side. */
function route(m: Mouth, at: V3, yaw: number, hand: Hand): { turn: number; long: number } {
  const d0 = far(m.at, at), ahead = to(at, m.at)
  if (m.yaw === undefined) { const turn = wrap(ahead - yaw); return { turn, long: d0 + 5 * Math.abs(turn) } }
  const before = (run: number): V3 => [m.at[0] - Math.cos(m.yaw!) * run, m.at[1], m.at[2] + Math.sin(m.yaw!) * run]
  const aside = Math.abs(wrap(m.yaw - ahead))
  // More or less before it already he runs into it as down a funnel: a wheel that is out by a hand's breadth right before it shall not make a round for that.
  if (aside < CONE) { const turn = wrap(to(at, before(Math.min(d0 * 0.45, m.run ?? RUN))) - yaw); return { turn, long: d0 + 5 * (Math.abs(turn) + aside) } }
  const run = Math.min(m.run ?? STRAIGHT, STRAIGHT), goal = before(run)
  const r = bend(d0), d = far(at, goal) / r, way = to(at, goal), a = yaw - way, b = m.yaw - way
  const [sa, sb, ca, cb, cab] = [Math.sin(a), Math.sin(b), Math.cos(a), Math.cos(b), Math.cos(a - b)]
  let best = { turn: wrap(way - yaw), long: Infinity }
  const word = (left: 1 | -1, first: number, straight: number, last: number): void => {
    if (left === hand && round(first) > 0.02) return
    const long = (round(first) + straight + round(last)) * r + run
    if (long < best.long) best = { turn: left * round(first), long }
  }
  const [ll, rr, lr, rl] = [2 + d * d - 2 * cab + 2 * d * (sa - sb), 2 + d * d - 2 * cab + 2 * d * (sb - sa), d * d - 2 + 2 * cab + 2 * d * (sa + sb), d * d - 2 + 2 * cab - 2 * d * (sa + sb)]
  if (ll >= 0) { const u = Math.atan2(cb - ca, d + sa - sb); word(1, u - a, Math.sqrt(ll), b - u) }
  if (rr >= 0) { const u = Math.atan2(ca - cb, d - sa + sb); word(-1, a - u, Math.sqrt(rr), u - b) }
  if (lr >= 0) { const p = Math.sqrt(lr), u = Math.atan2(-ca - cb, d + sa + sb) - Math.atan2(-2, p); word(1, u - a, p, u - b) }
  if (rl >= 0) { const p = Math.sqrt(rl), u = Math.atan2(ca + cb, d - sa - sb) - Math.atan2(2, p); word(-1, a - u, p, b - u) }
  return best
}

/** Of all toys that would have him only one does: the one he looks at, and of two in one line the nearer. Each makes its offer every tick; who had the best one in the last draws him in this. */
function mine(s: State, r: Wheel, id: string, cost: number): boolean {
  const old = r.drawn
  if (old?.tick !== s.tick) r.drawn = { tick: s.tick, id, cost, was: old?.tick === s.tick - 1 ? old.id : '', into: old?.into, till: old?.till, brought: old?.brought }
  const now = r.drawn!
  if (cost < now.cost) Object.assign(now, { id, cost })
  return now.was === id
}

/** For one tick, for whichever of the mouths of toy `id` is the nearest for him. Returns it with the metres that are left, null when he does not come to any. */
export function draws(s: State, id: string, mouths: readonly Mouth[]): { mouth: Mouth; left: number } | null {
  const r = s.ride
  if (r.kind !== 'wheel' || s.auto || s.input.drive <= 0 || r.air > 2 || r.v < 1.5 || s.fall || s.held || s.rail || s.hang) return null
  // Just got into another: on the first plank of the seesaws the trampoline beside them had fetched him off it. Only if he steers for this one it may have him.
  const hand = handOf(s.input.lean)
  // While he nearly falls the hand saves him, and means no way.
  if (hand && r.trouble) return null
  const peace = !!r.drawn?.till && s.tick < r.drawn.till && r.drawn.into !== id
  // The mouth that has him, not the toy: over a row of planks its other end had turned him round half way.
  const was = r.drawn && s.tick - r.drawn.tick < 2 ? r.drawn.was : ''
  let best: Mouth | null = null, name = '', way = { turn: 0, long: 0 }, cost = Infinity, meant = false
  for (const [k, m] of mouths.entries()) {
    const own = `${id}#${k}`, has = was === own
    const seen = m.seen ?? m.at, d = far(seen, r.at)
    if (d > m.deep || Math.abs(r.at[1] - m.at[1]) > 2.5 || (r.wet > 0.5 && !m.wet)) continue
    // He is in, and rolls on.
    if (m.yaw !== undefined && Math.cos(m.yaw - r.yaw) > 0.2 && (r.at[0] - m.at[0]) * Math.cos(m.yaw) - (r.at[2] - m.at[2]) * Math.sin(m.yaw) > -0.4) {
      if (has) Object.assign(r.drawn!, { into: id, till: s.tick + PEACE })
      continue
    }
    // Once it has him he need not look at it any more: before the mouth of a loop one looks past the loop.
    const aside = wrap(to(r.at, seen) - r.yaw), looks = Math.abs(aside), points = aside * hand < -WANTS
    // What only the hand had meant, far to its side, is nothing any more once it lets go: he had gone on turning there for fifty degrees (somebody who tried it out, 2026-12-31).
    // Not what he has looked into already: past that with a key held too long it brings him back.
    const keeps = has && (!!hand || !r.drawn?.brought || r.drawn.brought.in !== undefined)
    if (!keeps && looks > (points ? means(s.input.lean) : Math.min(PAST, ASIDE / d + 0.05))) continue
    // Nor is anybody taken away from where whoever sits on his hats points, unless he turns there himself.
    if (!has && !hand && strays(r, s.aim?.to, seen)) continue
    let next = route(m, r.at, r.yaw, 0)
    // It would take him round the other way than the hand points: round this way, if that is not much longer.
    if (next.turn * hand > LOOKS) { const other = route(m, r.at, r.yaw, hand); if (other.long < next.long + ROUND) next = other }
    // A long way round is none any more: he has missed it; and what one gets into only from its other side one does not mean.
    if (next.long > (has ? 60 : 2 * d + 12)) continue
    const asks = has ? next.long * KEEPS : next.long + looks * METRES
    // A hat that lies before the loop he gets first (ride/lure.ts).
    if (!has && wanted(s, r) < asks) continue
    if (peace && !(Math.abs(s.input.lean) > 0.3 && hand * next.turn < 0)) continue
    if (asks < cost) [best, name, way, cost, meant] = [m, own, next, asks, points || next.turn * hand < -WANTS]
  }
  if (!best || !mine(s, r, name, cost)) return null
  const { turn } = way, near = far(best.at, r.at), now = r.drawn!
  const most = Math.min(near < 5 ? TURNS * 2 : TURNS, (r.v / 60 / bend(near)) * 1.15)
  let by = clamp(turn * 0.2, -most, most)
  if (now.brought && (now.brought.hand !== hand || now.brought.id !== name)) now.brought = undefined
  if (hand) {
    if (meant) now.brought ??= { id: name, hand }
    const own = r.steers ?? 0, looks = now.brought && Math.abs(turn) < LOOKS ? s.tick - (now.brought.in ??= s.tick) : null
    // It points elsewhere, and he goes his own way.
    if (turn * hand > 0 && looks === null) return null
    by = (own - joined(own, -by * 60, hand, s.input.lean, looks)) / 60
  }
  r.yaw = wrap(r.yaw + by)
  // He leans into it, as if he had done it, and is steadier for it. Not for what only the hand means: that is for him to balance.
  if (!hand || Math.abs(wrap(to(r.at, best.seen ?? best.at) - r.yaw)) < PAST) r.lean += (clamp((hand ? (r.steers ?? 0) / 60 - by : -by) * 9, -0.24, 0.24) - r.lean) * 0.06
  if (best.most && r.v > best.most) r.v -= 0.12
  if (best.least && r.v < best.least) r.v += 0.12
  return { mouth: best, left: near }
}

/** The mouths of one toy, which do nothing but that: two toys need two ids, or the one that has him hands him to the other. `when`: not always, for whoever is closed now and then. */
export function mouths(site: Site, id: string, all: readonly Mouth[], when?: (s: State, w: World) => boolean): void {
  const [x, y, z] = all[0]!.seen ?? all[0]!.at
  site.actor<Record<string, never>>({
    id, at: [x, y, z], wakes: Math.max(...all.map((m) => m.deep)) + 20,
    begin: () => ({}),
    step(_me, s, w) { if (!when || when(s, w)) draws(s, id, all) },
    draw() {},
  })
}
