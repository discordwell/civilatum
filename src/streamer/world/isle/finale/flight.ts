import { add, clamp, lerp, mix3, smooth } from '../../../deadwatch/ending/mesh'
import { climbOf, TOP } from '../../places/heap/gate'
import { say } from '../../ride/moments'
import { byV, LEAN, wrap } from '../../ride/tuning'
import { balance, edgeOf } from '../../ride/wheel'
import { heightAt } from '../../solid'
import { carried } from '../../solid/cuts'
import type { State, V3, Wheel, World } from '../../types'
import { fallIn } from '../sky'
import { cutOf } from '../cursor/boxes'
import { DECK, deckFrame, tipOf, type Deck } from '../cursor/deck'
import { AWAY, flat, secs, type Cursor } from '../cursor/state'
import { SIZE, sets } from './climb'
import { rides, shifts } from './rodeo'
import { FINALE, to, type Finale } from './state'
import { hand, lets } from './toys'
import { east } from './turn'

// The pointer is his, and the island lies under it: W rolls it on, S stops it and then sets him down, A and D lean him over, and it goes the way he leans, as on the ground. The faster,
// the higher. Whoever leans too far falls off it, and that is the longest fall there is; but not the first time (`first`), as long as the button on the top is still to be pressed. Over that it
// stops by itself, as over what one is meant to click, and waits.

const GOES = { most: 46, soon: 1.1, stops: 1.9 }
/** Metres over whatever is under it: standing, so that one sees what one points at; as fast as it goes; and with something in its hand. */
const HIGH = { low: 8.5, fast: 44, holds: 17 }
/** Radians a second it turns, as far over as he can lean. */
const TURNS = 1.55
/** The tip of it goes down to the ground and is up again: seconds. */
export const DIP = { down: 0.12, up: 0.42 }
/** Over the button: he so near it, and what the tip covers so near it, and there it stops and waits until he has clicked; it slides there so fast at most, gathers so much speed in a second, and turns so fast. A and D held for so many ticks take it away, and for so many seconds it leaves him alone. It had taken whoever flew about for twenty seconds round and round over the button by
 * itself, which could be pressed for a third of a second in every eleven: 131 presses, none of them counted (a stranger, 2026-12-31). */
const DOCK = { from: 50, near: 16, fast: 38, soon: 1.6, gathers: 46, turns: 1.7, leaves: 16, off: 3 }
/** There it lies as a pointer does on what it is about to click: its tip so far over the button and before its middle, its tail up; and it points at whoever can read what is written on that (eye.ts). */
const LIES = { yaw: 1.01, pitch: 0.34, over: 1.3, before: 0.7 }
/** Ticks until he looks at it, at you, and wherever he likes. */
const LOOKS = { at: 24, you: 84, on: 190 }
/** And whoever does nothing at all for so many seconds is taken there, once he has been in the air for a while. */
const DRIFTS = { after: 9, idle: 3.5 }
/** The button is what he clicks as soon as it is anywhere near the arrow, or near what that points at, in metres: "PUBLISH stood as big as a plate under us", and that was beside it. */
const NEAR = 24

/** The highest there is under it, and where it will be in a moment. What it carries is no ground: over that it climbed for ever, for that climbed too. */
function groundOf(me: Finale, s: State, w: World, d: Deck, v: number): number {
  const mine = me.has?.is === 'carries' ? cutOf(s, me.has.id) : undefined, o = mine && carried(mine, mine.at), r = mine && Math.hypot(mine.half[0], mine.half[2]) + 1
  const f = deckFrame({ ...d, pitch: 0, roll: 0 }), from = d.at[1] + 25
  let y = 0
  for (const a of [-6, 0, 8, 8 + v * 0.4, 8 + v * 0.8, 8 + v * 1.3, 8 + v * 1.9]) for (const b of a < 10 ? [-4, 4] : [0]) {
    const [x, , z] = add(add(d.at, f.x, a), f.z, b)
    y = Math.max(y, (o && Math.hypot(x - o[0], z - o[2]) < r! ? heightAt(w.land, x, z) : w.solid.under(x, from, z)?.y) || 0)
  }
  return y
}
/** What its tip points at, on the ground: as on a desk that is what the tip covers for whoever looks, and one looks from behind, from above and a little from the right (eye.ts `own`): so
 * far down and to the left for each metre ahead. Straight under it the arrow itself was before everything one pointed at; and without the left it had clicked beside it (2026-12-31). */
const SEEN = { falls: 0.36, left: 0.15, most: 56, step: 4 }
const sight = (yaw: number): V3 => [Math.cos(yaw) - Math.sin(yaw) * SEEN.left, 0, -Math.sin(yaw) - Math.cos(yaw) * SEEN.left]
export function pointed(w: World, d: Deck): V3 {
  const level = { ...d, pitch: 0, roll: 0 }, [x, y, z] = tipOf(level), f = sight(d.yaw)
  const ground = (far: number): number => Math.max(0.05, w.solid.under(x + f[0] * far, y + 1, z + f[2] * far)?.y ?? 0)
  // Along the line from the eye past the tip, down to where it meets something.
  let far = 0, y0 = y - ground(0)
  while (far < SEEN.most) {
    const y1 = y - (far + SEEN.step) * SEEN.falls - ground(far + SEEN.step)
    if (y1 <= 0) {
      far += (SEEN.step * Math.max(0, y0)) / (Math.max(0, y0) - y1 || 1)
      break
    }
    far += SEEN.step
    y0 = y1
  }
  return [x + f[0] * far, ground(far), z + f[2] * far]
}
/** How far beside the button it points: where the line past its tip is as high as that is. What stands round it is no ground. */
function offButton(d: Deck): number {
  const level = { ...d, pitch: 0, roll: 0 }, tip = tipOf(level), far = clamp((tip[1] - TOP[1]) / SEEN.falls, 0, SEEN.most)
  return flat(add(tip, sight(d.yaw), far), TOP)
}
/** The button on the top is what it points at now; for whoever is on his way to it. */
export const atButton = (me: Finale, d: Deck): boolean => !!me.first && (flat(d.at, TOP) < NEAR || (flat(d.at, TOP) < DOCK.from && (me.docked || offButton(d) < NEAR)))

/** It holds still over the button from here on, or no longer. */
function docks(me: Finale, s: State, d: Deck): boolean {
  const { drive, lean } = s.input
  if (drive || lean) me.used = s.tick
  if (!me.first || me.has) return (me.docked = false)
  if (me.docked) {
    // Who steers it away has it back.
    me.leans = Math.abs(lean) > 0.4 ? (me.leans ?? 0) + 1 : 0
    if (me.leans < DOCK.leaves) return true
    me.let = s.tick
    return (me.docked = false)
  }
  const idle = secs(s, me.tick) > DRIFTS.after && secs(s, Math.max(me.tick, me.used ?? 0)) > DRIFTS.idle
  if (!idle && (secs(s, me.let ?? -999) < DOCK.off || flat(d.at, TOP) > DOCK.from || offButton(d) > DOCK.near)) return false
  me.leans = 0
  return (me.docked = true)
}
const OVER: V3 = (() => {
  const nose = DECK.tip * SIZE, out = nose * Math.cos(LIES.pitch) + LIES.before
  return [TOP[0] - Math.cos(LIES.yaw) * out, TOP[1] + LIES.over + nose * Math.sin(LIES.pitch), TOP[2] + Math.sin(LIES.yaw) * out]
})()

export function begins(me: Finale, s: State): void {
  const { at, yaw } = east()
  // The Space with which he has pressed Cancel is none of its business any more.
  Object.assign(me, { on: null, held: s.input.jump, hold: -999, press: -999, moved: false, own: true, first: true, docked: false, nods: 0, used: s.tick, let: undefined })
  me.fly = { at, yaw, v: 0, vy: 0 }
}
/** How it lies on the air now: into the bend, nose down when it gets going, and when it clicks all the way. */
function lies(me: Finale, s: State, w: World): Deck {
  const { at, yaw, v, vy } = me.fly, r = s.ride as Wheel, t = secs(s, me.press)
  const in_ = t < DIP.down ? smooth(t / DIP.down) : Math.max(0, 1 - smooth((t - DIP.down) / (DIP.up - DIP.down)))
  const d: Deck = { at, yaw, pitch: clamp(vy * 0.012, -0.22, 0.22) - 0.05 * (v / GOES.most) + 0.012 * Math.sin(s.tick / 40) - LIES.pitch * (me.nods ?? 0), roll: r.lean * 0.75, size: SIZE, press: 0 }
  if (!in_) return d
  // It darts at what it points at until its tip is there, and back; from high up it only makes as if.
  const tip = tipOf(d), to = me.on ? TOP : pointed(w, d), k = in_ * Math.min(1, 24 / Math.max(1, Math.hypot(to[0] - tip[0], to[1] - tip[1], to[2] - tip[2])))
  return { ...d, at: [at[0] + (to[0] - tip[0]) * k, at[1] + (to[1] + 1.6 - tip[1]) * k, at[2] + (to[2] - tip[2]) * k], pitch: d.pitch - 0.24 * in_, press: in_ * 0.4 }
}

export function stepFlies(me: Finale, c: Cursor, s: State, w: World): void {
  const f = me.fly, r = s.ride as Wheel, { drive, lean, squeak } = s.input, level: Deck = { at: f.at, yaw: f.yaw, pitch: 0, roll: 0, size: SIZE, press: 0 }
  if (drive || lean) me.moved = true
  const to = docks(me, s, level) ? OVER : null, off = flat(f.at, OVER)
  me.nods = (me.nods ?? 0) + ((to ? smooth(1 - off / 18) : 0) - (me.nods ?? 0)) * 0.07
  // It lies still. He looks at it; and he looks at you.
  if (!to || me.nods < 0.97) {
    if (me.lain) s.act = null
    me.lain = undefined
  } else {
    const t = s.tick - (me.lain ??= s.tick)
    if (t === LOOKS.at) s.act = { kind: 'under', tick: s.tick }
    if (t === LOOKS.you) s.act = { kind: 'look', tick: s.tick }
    if (t === LOOKS.on) s.act = null
  }
  // As he rides on the ground at a fifth of that. On the way to the button it takes its time where that is: it was over it and past it in half a second.
  const near = me.first ? offButton(level) : 1e9, ahead = Math.cos(f.yaw) * (TOP[0] - f.at[0]) - Math.sin(f.yaw) * (TOP[2] - f.at[2]) > 40
  const beside = wrap(Math.atan2(f.at[2] - TOP[2], TOP[0] - f.at[0]) - f.yaw)
  const most = ahead ? Math.min(GOES.most, 9 + near * 0.6) : GOES.most
  // S stops it, and whoever keeps it down is set down (below): it does not fly backwards.
  const want = Math.max(0, drive) * most, slow = drive <= 0 || want < f.v
  if (!to) f.v += clamp(want - f.v, -GOES.most / (slow ? GOES.stops : GOES.soon) / 60, GOES.most / (slow ? GOES.stops : GOES.soon) / 60)
  r.v = (Math.abs(f.v) / GOES.most) * 10
  shifts(r, lean)
  const edge = edgeOf(s, r)
  if (r.help > 0) r.help--
  const over = balance(w, s, r, { ...s.input, drive: 0 }, { y: 0, slope: 0, cross: 0, floor: 'plate', lip: 0, hollow: 0 }, 0)
  if (me.first || r.v < 3) {
    r.lean = clamp(r.lean, -edge * 0.8, edge * 0.8)
    Object.assign(r, { danger: 0, trouble: 0 })
  } else if (over) return falls(me, c, s, w)
  const turned = (clamp(r.lean / byV(LEAN.edge, 8), -1, 1) * 0.75 + r.shift * 0.5) * TURNS
  if (to) f.yaw = wrap(f.yaw + clamp(wrap(LIES.yaw - f.yaw) * 2.4, -DOCK.turns, DOCK.turns) / 60)
  else f.yaw = wrap(f.yaw - turned / 60)
  // And whoever holds W and nothing else is led to it, as on every road (ride/pull.ts).
  if (!to && me.first && ahead && drive > 0 && !lean && Math.abs(beside) < 0.9) f.yaw = wrap(f.yaw + clamp(beside * 1.6, -0.5, 0.5) / 60)
  // Never over the end of the world.
  const rim = w.map.half - 26, [cos, sin] = [Math.cos(f.yaw), Math.sin(f.yaw)]
  let on: V3 = [cos * f.v + sin * (f.side ?? 0), 0, -sin * f.v + cos * (f.side ?? 0)]
  if (to) {
    // Over the button it slides about as on a desk, and lies still.
    const way: V3 = [to[0] - f.at[0], 0, to[2] - f.at[2]], fast = Math.min(DOCK.fast, off * DOCK.soon) / Math.max(0.01, off)
    const by: V3 = [way[0] * fast - on[0], 0, way[2] * fast - on[2]], k = Math.min(1, DOCK.gathers / 60 / Math.max(0.01, Math.hypot(by[0], by[2])))
    on = [on[0] + by[0] * k, 0, on[2] + by[2] * k]
    f.v = on[0] * cos - on[2] * sin
  }
  f.side = (on[0] * sin + on[2] * cos) * (to ? 1 : 0.94)
  const x = clamp(f.at[0] + on[0] / 60, -rim, rim), z = clamp(f.at[2] + on[2] / 60, -rim, rim)
  const high = lerp(HIGH.low, HIGH.fast, smooth((Math.abs(f.v) - 12) / 34)), least = me.has?.is === 'carries' ? HIGH.holds : 0
  // On the way to the button it stays over that: one looks down at it.
  const over_top = me.first ? (TOP[1] + 15) * smooth((190 - flat(f.at, TOP)) / 60) : 0
  const y = to ? to[1] + 9 * smooth((off - 6) / 24) : Math.max(over_top, groundOf(me, s, w, { ...lies(me, s, w), at: f.at }, f.v) + Math.max(high, least))
  const up = clamp((y - f.at[1]) * (y > f.at[1] ? 3.2 : 1.5), -26, 40)
  f.vy += (up - f.vy) * 0.1
  // At the end of the world it slows down and turns round: whoever only held W had stood there for ever.
  if (Math.abs(x) === rim || Math.abs(z) === rim) {
    f.v += (Math.min(f.v, 12) - f.v) * 0.07
    const [a, b] = me.first ? [TOP[0], TOP[2]] : [0, 0]
    if (drive > 0) f.yaw = wrap(f.yaw + clamp(wrap(Math.atan2(z - b, a - x) - f.yaw) * 2, -1.3, 1.3) / 60)
  }
  f.at = [x, f.at[1] + f.vy / 60, z]
  const d = lies(me, s, w)
  // What it points at stays where it is while it strikes.
  const aims = pointed(w, { ...d, at: f.at })
  // There is only one: while he has it nobody tidies the plate (places/plate/tidy.ts).
  Object.assign(c, { here: 1, at: d.at, hand: { size: SIZE, deck: d } })
  const { lean: over_, leanV, danger, trouble } = r
  rides(s, d, d.yaw, Math.min(12, Math.abs(f.v) * 0.5))
  Object.assign(r, { lean: over_, leanV, danger, trouble })
  r.turn += (f.v * 0.5) / 60 / r.radius
  if (me.done || me.phase !== 'flies') return
  hand(me, c, s, w, { ...d, at: f.at }, aims)
  // Down he gets by standing still in the air and keeping S down, or by the same long squeak that has called it.
  const sinks = drive < 0 && Math.abs(f.v) < 1.5
  me.calls = squeak || sinks ? me.calls + 1 : 0
  if (me.calls === CALLS && !me.has) {
    // Down onto the button is what it is there for.
    if (me.on) return hopsOff(me, s)
    if (sinks) me.sat = true
    else me.knows = true
    lands(me, w, s)
  }
}

// ---- off it

/** He hops down onto the button: seconds, and more of them from farther off. */
const HOP = 0.8
export function hopsOff(me: Finale, s: State): void {
  me.first = me.lain = undefined
  me.way = { from: s.ride.at, to: TOP, long: Math.max(HOP, flat(s.ride.at, TOP) / 36) }
  me.shut ||= s.tick
  s.act = null
  to(me, s, 'hops')
  say(s, 'jump', 1, s.ride.at, 1)
}
/** True when he stands on it. */
export function stepHops(me: Finale, c: Cursor, s: State): boolean {
  const t = secs(s, me.tick), { from, to: end, long } = me.way!, u = clamp(t / long), r = s.ride as Wheel
  const high = 3 + Math.max(0, end[1] - from[1])
  Object.assign(r, { at: [lerp(from[0], end[0], u), lerp(from[1], end[1], u) + 4 * high * u * (1 - u), lerp(from[2], end[2], u)], air: 20, up: [0, 1, 0], v: 0, lean: 0, leanV: 0, yaw: r.yaw + wrap(Math.PI - r.yaw) * u })
  // It draws back out of his way, its tail first, and looks on from there.
  const d = c.hand?.deck
  if (d) c.hand!.deck = { ...d, at: add(d.at, [-Math.cos(d.yaw) * 0.13, 0.015, Math.sin(d.yaw) * 0.13]), roll: d.roll * 0.9, pitch: d.pitch * 0.97 }
  return u >= 1
}
function falls(me: Finale, c: Cursor, s: State, w: World): void {
  const [x, y, z] = s.ride.at, ground = Math.max(0, w.solid.under(x, y, z)?.y ?? 0)
  lets(me, c, s, w)
  Object.assign(s.ride, { danger: 0, trouble: 0 })
  s.held = null
  fallIn(s, x, z, y, Math.max(1.6, (y - ground) / 17))
  goes(me, c, s)
}
/** And away it is. */
export function goes(me: Finale, c: Cursor, s: State): void {
  to(me, s, null)
  Object.assign(c, { here: 0, at: AWAY, hand: null, move: null, holds: false })
  me.calls = 0
}

// ---- later, wherever he is: he squeaks for it

/** Ticks of squeaking; so far before him it lies down; so near its middle he is on it; and when it goes again by itself, seconds and metres. */
const CALLS = 42, FORE = 9, ON = 4.4, WAITS = 25, LEAVES = 45
const free = (s: State, w: World): boolean => !s.held && !s.rail && !s.inside && !s.auto && !s.frozen && s.ride.kind === 'wheel' && s.place !== 'under' && !climbOf(s) && w.map.sea !== null

export function stepCalls(me: Finale, c: Cursor, s: State, w: World): void {
  me.calls = s.input.squeak && !s.fall ? me.calls + 1 : 0
  if (me.calls === CALLS && free(s, w)) {
    me.knows = true
    return lays(me, c, s, w, true)
  }
  // Nobody would know of it: the first time it comes by itself, where there is room, and lies down before him.
  const r = s.ride as Wheel
  if (me.shown || s.tick % 30 || s.tick - me.tick < 60 * FIRST || !free(s, w) || s.fall || r.air || r.wet || r.v < 2 || ['heap', 'plate'].includes(s.place ?? '') || busy(c)) return
  if (![0, 5, 10, 15].every((a) => Math.abs((w.solid.under(r.at[0] + Math.cos(r.yaw) * a, r.at[1] + 3, r.at[2] - Math.sin(r.yaw) * a)?.y ?? -99) - r.at[1]) < 1.2)) return
  me.shown = true
  lays(me, c, s, w, true)
}
/** Seconds until it comes by itself; and whether it has something else to do (isle/cursor). */
const FIRST = 7
const busy = (c: Cursor): boolean => !!(c.here || c.chase || c.play || c.glass || c.boxes.length)
/** It lies down before him, its tail to him. */
function lays(me: Finale, c: Cursor, s: State, w: World, comes: boolean): void {
  const { at, yaw, v } = s.ride, fore = FORE + Math.max(0, v) * (COMES + 0.2), o: V3 = [at[0] + Math.cos(yaw) * fore, at[1], at[2] - Math.sin(yaw) * fore]
  // Never lower than his feet: on a slope, or on top of something, it lies on the air.
  const y = Math.max(0, at[1] - 0.8, ...[0, -6, 6].map((a) => w.solid.under(o[0] + Math.cos(yaw) * a, at[1] + 5, o[2] - Math.sin(yaw) * a)?.y ?? 0))
  const spot: V3 = [o[0], y + 0.38 * SIZE, o[2]]
  // Out of the sky, or out from under him.
  me.way = { from: comes ? [spot[0] - Math.cos(yaw) * 30, spot[1] + 46, spot[2] + Math.sin(yaw) * 30] : me.fly.at, to: spot, long: COMES }
  me.fly = { at: spot, yaw, v: 0, vy: 0 }
  me.off = false
  Object.assign(c, { here: 1, play: null, move: null, at: me.fly.at })
  if (comes) say(s, 'arrow', 3, o, 1)
  to(me, s, 'comes')
}
const COMES = 0.4
export function stepLies(me: Finale, c: Cursor, s: State, w: World): void {
  const t = secs(s, me.tick), k = me.phase === 'comes' ? smooth(t / COMES) : 1, { at, yaw } = me.fly, from = me.way?.from ?? at
  c.hand = { size: SIZE, deck: { at: mix3(from, at, k), yaw, pitch: from[1] > at[1] + 20 ? -0.7 * (1 - k) : 0, roll: 0, size: SIZE, press: 0 } }
  if (me.phase === 'comes') {
    if (t < COMES) return
    say(s, 'setdown', 2, at)
    return to(me, s, 'lies')
  }
  const far = flat(s.ride.at, at)
  if (far > 7) me.off = false
  if (!s.fall && !me.off && free(s, w) && far < ON && Math.abs(s.ride.at[1] - at[1]) < 4) return gets(me, s)
  if (t > WAITS || far > LEAVES) {
    say(s, 'arrow', 1, at)
    goes(me, c, s)
  }
}
/** He is on, and up it goes. */
function gets(me: Finale, s: State): void {
  s.fall = s.rail = s.act = null
  s.held = FINALE
  me.calls = 0
  Object.assign(s.ride, { lean: 0, leanV: 0, trouble: 0, danger: 0, help: 60, wet: 0, ring: 0 })
  to(me, s, 'flies')
  say(s, 'lifts', 2, s.ride.at)
}
/** It goes down with him where he is, and then out from under him, and stays lying there. */
const LANDS = 0.75
function lands(me: Finale, w: World, s: State): void {
  const { at } = me.fly, y = Math.max(0, w.solid.under(at[0], at[1] + 1, at[2])?.y ?? 0)
  me.way = { from: at, to: [at[0], y + 0.38 * SIZE, at[2]], long: clamp((at[1] - y) / 26, LANDS, 1.8) }
  me.fly = { ...me.fly, v: 0, vy: 0 }
  to(me, s, 'lands')
}
export function stepLands(me: Finale, c: Cursor, s: State, w: World): void {
  const t = secs(s, me.tick), { from, to: end, long } = me.way!, k = smooth(t / long), { yaw } = me.fly, r = s.ride as Wheel
  const d: Deck = { at: mix3(from, end, k), yaw, pitch: -0.1 * Math.sin(k * Math.PI), roll: r.lean * 0.75 * (1 - k), size: SIZE, press: 0 }
  c.hand = { size: SIZE, deck: d }
  const { lean } = r
  rides(s, d, yaw, 0)
  Object.assign(r, { lean: lean * 0.9, leanV: 0, danger: 0, trouble: 0 })
  if (t < long) return
  me.fly.at = end
  sets(s, [end[0], Math.max(0, end[1] - 0.38 * SIZE), end[2]], yaw, 0)
  say(s, 'setdown', 2, end)
  lays(me, c, s, w, false)
  me.off = true
}
