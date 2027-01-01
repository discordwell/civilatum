import type { State, Wheel, World } from '../types'
import type { Near } from './bodies'
import { groundAt } from './ground'
import { led } from './lure'
import { pull } from './pull'
import type { Rest } from './rest'
import { G, TURN, byV, clamp } from './tuning'
import type { Key } from './wheel'

// Which way he goes. The hand says it, and where it says nothing whatever else would like to have him may turn him: the middle of a narrow way, what he is pointed at, a road (lure.ts). As long as the hand points to one
// side nothing turns him to the other, not even his own lean from before. A stranger had held the thumb a little to the left and gone right, back to the road, twice in six seconds (2026-12-31).

/** -1 to the left, 1 to the right, 0: it says nothing. How much of a thumb is nothing, whoever reads it knows (cheese/hands.ts). */
export type Hand = -1 | 0 | 1
export const handOf = (lean: number): Hand => Math.sign(lean) as Hand

/** From here on he is steered, and no edge holds him back. */
const HELD = 0.3
/** Once the hand has turned him to look into a mouth, a gate or a ramp he turns the slower past it: so much, for a thumb a little aside and for all of it. */
const GRIP = { little: 0.9, all: 0.65 }
/** But whoever goes on pointing means to go past: so many ticks it holds him, a thumb a little aside and all of it, and then it lets go over so many. */
const LETS = { little: 60, all: 26, over: 16 }
/** And it turns him so many times as fast as the hand does, and so many radians a second more, at most, for a hand from a quarter to a half on: a little stays a little. */
const HELPS = { times: 1.4, more: 0.35 }
/** Ticks after the hand let go in which he still goes straight on sooner than he is upright. */
const SOON = 60
/** A hand that points to a side means what stands there, up to so far beside where he looks, in radians: the farther aside, the more of a hand it takes. */
export const means = (lean: number): number => 0.5 + 0.9 * clamp((Math.abs(lean) - 0.1) / 0.4)

/** What stands before him and what the hand makes of it, both the same way measured: it turns him further the way the hand points, if that is not enough; and brought there by the hand he does not overshoot it. `looks`:
 * for so many ticks he has looked into it by now, null: he does not. */
export function joined(own: number, to: number, hand: Hand, much: number, looks: number | null): number {
  const there = to * hand > 0 === own * hand > 0 ? to : 0
  if (Math.abs(there) > Math.abs(own)) return hand * Math.min(Math.abs(there), Math.abs(own) * HELPS.times + HELPS.more * clamp((Math.abs(much) - 0.2) / 0.3))
  if (looks === null) return own
  const all = clamp((Math.abs(much) - 0.3) / 0.6), mix = (a: { little: number; all: number }): number => a.little + (a.all - a.little) * all
  return own + (there - own) * mix(GRIP) * (1 - clamp((looks - mix(LETS)) / LETS.over))
}

/** On the ground: radians a second to the right. */
export function steer(w: World, s: State, r: Wheel, key: Key, on: Rest, near: readonly Near[], edge: number): number {
  const lean = clamp(r.lean, -edge, edge), much = Math.abs(key.lean), hand = handOf(key.lean), drives = key.drive > 0
  // It turns the way it leans, the tighter the slower it goes.
  if (s.led === 'road') return directed(w, r, key, turns(lean, r.v, r.v < -0.8), on, near)
  // Backwards it turns the other way, as a car does, for whoever means to go backwards. Whoever pushes on up something too steep and rolls down it goes where the hand points: with the thumb all the way to the right he had
  // turned to the left for a second (somebody who tried it out on Grandma's hill, 2026-12-31).
  const mountain = s.place === 'heap', mirrors = r.v < 0 && (mountain || !(drives && hand)), backs = mirrors && r.v < -0.8
  const free = clamp((HELD - much) / (HELD - 0.1))
  // The mountain's planks were built for the way he turned then (places/heap/way/way.check.ts). The log rocks under him and does not turn him: else it throws him facing out to sea.
  // And whoever has not steered for a while rolls as he always did.
  const own = (mountain || (!hand && s.tick - (r.meant ?? -1e6) > SOON) ? before(r, key, turns(lean, r.v, backs)) : answers(r, key, lean, edge, backs)) * (s.feel?.turn ?? 1) * (1 - 0.8 * r.wet * free)
  const past = much <= 0.1 && drives && !w.map.edge ? round(w, near, r, on, hand) : 0
  if (past) r.nudge += (past - r.nudge) * 0.2
  // Where he gets on by himself (onward.ts) no slope turns him round, as long as somebody holds W or S.
  const settles = settle(r, on, !w.map.edge || !key.drive)
  if (!hand) return own + settles + (drives ? led(w, s, r, 0).turn : 0)
  // The edge of a narrow way holds him back, the less the more he means it, and does not turn him round.
  const held = own + settles * free, goes = held * hand > 0 || mirrors ? held : 0
  // While he nearly falls the hand saves him, and means no way.
  const { turn, looks } = led(w, s, r, hand, drives && !r.trouble)
  return joined(goes, turn, hand, much, looks)
}

/** Radians a second to the right, for that much of a lean at that speed. */
const turns = (lean: number, v: number, backs: boolean): number => ((G * TURN.gain * Math.tan(lean)) / Math.hypot(v, TURN.slow)) * (backs ? -1 : 1)
/** So far he comes to lean for so much of a hand, as a part of the lean at which he goes over (wheel.ts `balance`). */
const asks = (much: number): number => 0.58 * much + 0.42 * much ** 6

/** What he makes of the hand and of his lean, radians a second to the right. Leaning over takes a cheese a while, and the hand is not to wait for it: it turns the nose at once, and hands him over to the lean. */
function answers(r: Wheel, key: Key, lean: number, edge: number, backs: boolean): number {
  const v = Math.abs(r.v), much = Math.abs(key.lean), hand = handOf(key.lean), most = byV(TURN.most, v)
  // What he leans further than the hand asks for he is on his way back from, and it hardly turns him any more: with the thumb taken back from 34 pixels to 9 he had gone on turning for a second as if it had not been
  // (somebody who tried it out, 2026-12-31). A lean to the other side counts for nothing.
  const mine = lean * hand > 0 ? clamp(lean, -edge * asks(much), edge * asks(much)) : 0
  const own = turns(mine, r.v, backs), leans = own + (turns(lean, r.v, backs) - own) * TURN.after * (!backs && lean * hand < 0 ? 1 - clamp(much / TURN.sure) : 1)
  // A little of a hand turns the nose in the same picture. All of it goes with his weight, which takes a twentieth of a second: else the picture is thrown round with each key.
  const comes = 1 + (clamp((r.shift * hand) / (much || 1)) - 1) * clamp((much - 0.25) / 0.4)
  const nose = hand * much ** TURN.fine * byV(TURN.nose, v) * Math.max(byV(TURN.stays, v), 1 - (lean * key.lean) / TURN.gives) * comes
  return clamp(leans + nose, -most, most)
}
/** The same as it was until 2026-12-31. */
function before(r: Wheel, key: Key, leans: number): number {
  const holds = Math.abs(key.lean) < 0.1 ? 0.4 + 0.6 * Math.abs(r.shift) : 1
  return clamp(leans * holds + r.shift * 1.3 * Math.max(0, 1 - (r.lean * r.shift) / 0.3), -1.9, 1.9)
}

/** Hands off he finds the middle of a narrow way, and across a steep slope the way down; in the water the bank is where he wants to go. */
function settle(r: Wheel, on: Rest, rolls = true): number {
  let turn = r.lip * -TURN.middle * clamp(Math.abs(r.v) / 3)
  if (rolls && !r.wet && Math.hypot(on.slope, on.cross) > 0.6 && Math.abs(on.cross) > Math.abs(on.slope) && Math.abs(r.v) < 2.5)
    turn += Math.atan2(on.cross, -on.slope) * -1.6
  return turn
}

/** Pushing up something too steep for him he turns along it, to the side the hand points to, or else to where it is lower: radians a second to the right, 0 where he gets up. */
function round(w: World, near: readonly Near[], r: Wheel, on: Rest, hand: Hand): number {
  if (on.slope < TURN.steep || r.v > 1 || r.wet || r.cliff) return 0
  if (hand) return hand * TURN.round
  if (Math.abs(r.nudge) > 0.3) return Math.sign(r.nudge) * TURN.round
  const high = (side: number): number => {
    const a = r.yaw - side * 1.1
    return groundAt(w, near, r.at[0] + Math.cos(a) * 4, r.at[1] + 4, r.at[2] - Math.sin(a) * 4)?.y ?? Infinity
  }
  return high(1) < high(-1) ? TURN.round : -TURN.round
}

/** The films that were directed before 2026-12-31 are keys and nothing else, and stay what they were (film/reels/): he turns as he did then, and the road turned him with the hand a little aside too. */
function directed(w: World, r: Wheel, key: Key, leans: number, on: Rest, near: readonly Near[]): number {
  const turn = before(r, key, leans), free = clamp((HELD - Math.abs(key.lean)) / (HELD - 0.1))
  if (!free) return turn
  const past = free === 1 && key.drive > 0 ? round(w, near, r, on, 0) : 0
  if (past) r.nudge += (past - r.nudge) * 0.2
  return turn * (1 - 0.8 * r.wet * free) + (settle(r, on) + (key.drive > 0 ? pull(w, r) : 0)) * free
}
