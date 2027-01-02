import type { State, V3, Wheel, World } from '../types'
import { struck } from './bodies'
import type { Near } from './bodies'
import { blink, delight, dtOf, press, stretch } from './body'
import { roll } from './dice'
import { beginFall } from './fall'
import { flow } from './flow'
import { groundAt } from './ground'
import { reaches } from './hang'
import { say } from './moments'
import { rest } from './rest'
import type { Rest } from './rest'
import { goes } from './room'
import { kicks, twirled, twirls } from './twirl'
import { BLINK, DRIVE, DT, G, JUMP, LAND, PUMP, TURN, TWIRL, clamp, jumpWeighs } from './tuning'
import { carries, edgeOf, feel, gravity, heading, wind } from './wheel'
import type { Key } from './wheel'
import { DRAFT_AT, waterAt } from './water'

// Off the ground and back on it. Space is held to crouch and let go to jump; on the thunk he flies.

/** Whether anything comes round once a turn on which he can jump: the gap, or the tab of a whole one. */
export const beats = (r: Wheel): boolean => !r.whole || !!r.tab
/** Seconds from the thunk, before it (below 0) or after it. */
export const fromThunk = (r: Wheel): number => (Math.atan2(Math.sin(r.turn), Math.cos(r.turn)) * r.radius) / Math.max(1, Math.abs(r.v))
/** How long before the thunk and after it Space may be let go, in seconds, for somebody who had crouched so far. */
export function nearThunk(r: Wheel, crouch = 1): { early: number; late: number } {
  const k = Math.min(1, (JUMP.round * 2 * Math.PI * r.radius) / Math.max(1, Math.abs(r.v)) / (JUMP.early + JUMP.late))
  return { early: Math.min(JUMP.early * k, crouch < 0.3 ? JUMP.tapped : 1), late: JUMP.late * k }
}
/** How fast he has to leave the ground to get so high, as heavy as he is on the way there. */
function upTo(high: number): number {
  const top = JUMP.near ** 2 / (2 * G * JUMP.light)
  return high < top ? Math.sqrt(2 * G * JUMP.light * high) : Math.sqrt(JUMP.near ** 2 + 2 * G * JUMP.rise * (high - top))
}
const heightOf = (crouch: number): number => JUMP.tap + (JUMP.held - JUMP.tap) * crouch * (2 - crouch)

export function jump(w: World, s: State, r: Wheel, key: Key, on: Rest | null): void {
  const may = !r.air || r.air <= JUMP.grace / DT
  if (r.wait) {
    r.wait.left -= dtOf(r)
    if (fromThunk(r) >= 0 || r.wait.left <= 0) leave(s, r, r.wait.crouch, true, on)
    return
  }
  if (key.jump) {
    if (!may && !r.crouch) kicks(w, s, r, false)
    const was = r.crouch
    r.crouch = Math.min(1, was + DT / JUMP.charge)
    // No deeper than this: one hears it, and it glints on his helmet (hero/glint.ts).
    if (was < 1 && r.crouch >= 1 && !r.air) say(s, 'cocked', 1, r.at)
    // Here the bright strip on the ground begins (fx/).
    const to = fromThunk(r) + nearThunk(r).early
    if (r.crouch > 0.3 && !r.air && beats(r) && !r.wet && r.v > 1.5 && to >= 0 && to < dtOf(r)) say(s, 'now', 1, r.at)
    return
  }
  if (!r.crouch) return
  if (!may) {
    if (r.crouch < 0.4) kicks(w, s, r, true)
    r.late = { tick: s.tick, crouch: r.crouch }
    r.crouch = 0
  }
  else if (on && pump(s, r, on)) return
  else {
    const off = fromThunk(r)
    const thunks = r.v > 1.5 && !r.wet && beats(r)
    const { early, late } = nearThunk(r, r.crouch)
    if (thunks && off < 0 && off > -early) r.wait = { left: -off + DT, crouch: r.crouch }
    else leave(s, r, r.crouch, thunks && off >= 0 && off < late, on)
  }
}

/** In the hollow of a pipe he does not jump off it: he pushes himself on, up its side. */
function pump(s: State, r: Wheel, on: Rest): boolean {
  if (on.hollow < PUMP.hollow || on.slope * Math.sign(r.v) < 0.12 || Math.abs(r.v) < 2) return false
  r.v += Math.sign(r.v) * PUMP.by * r.crouch
  say(s, 'pump', 2, r.at, r.crouch)
  flow(s, r)
  r.crouch = 0
  return true
}

/** How fast what he is on goes up by itself: a lift. */
export const rises = (on: Rest): number => on.who?.body.v?.[1] ?? 0

/** How fast he leaves the ground, up and on, crouched so far, on a slope of `m`. */
function speeds(s: State, r: Wheel, crouch: number, thunk: boolean, m: number): { vy: number; v: number } {
  const high = heightOf(crouch) * (thunk ? JUMP.thunk * (s.carry?.thunk ?? 1) : 1) * feel(s).jump * (1 - 0.45 * r.wet)
  const v = r.v / Math.sqrt(1 + m * m)
  return { vy: upTo(high) + Math.max(0, (r.v * m) / Math.sqrt(1 + m * m)) * 0.7, v: thunk ? v + Math.sign(r.v) * JUMP.kick * crouch * clamp((JUMP.most - Math.abs(v)) / 4) : v }
}

/** Ticks from one point of `wouldLand` to the next, and the most he may be up there; metres under him at which it is no landing any more. */
const POINTS = 5, UP = 170, LOST = 9
/** Where he would come down if he let go of Space this instant: his way through the air, a point every so often, for whoever shows it (fx/gives.ts). Nothing of it is in the rules. */
export function wouldLand(w: World, s: State, r: Wheel): { way: V3[]; down: boolean } {
  const off = fromThunk(r), { early, late } = nearThunk(r, r.crouch), [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const m = -(r.up[0] * c + r.up[2] * n) / Math.max(0.3, r.up[1])
  let { vy, v } = speeds(s, r, r.crouch, off > -early && off < late, m), [x, y, z] = r.at
  const way: V3[] = []
  for (let i = 0; i < UP; i++) {
    const was = y
    vy -= gravity(s) * (s.carry?.light ?? 1) * jumpWeighs(vy) * DT
    if (v < DRIVE.air) v += DRIVE.push * DT
    ;[x, y, z] = [x + c * v * DT, y + vy * DT, z + n * v * DT]
    const under = vy < 0 && i % 2 === 0 ? w.solid.under(x, was + 0.3, z)?.y ?? -Infinity : -Infinity
    if (y <= under + Math.abs(vy) * DT) return { way: [...way, [x, under + 0.03, z]], down: true }
    if (i % POINTS === 0) way.push([x, y, z])
    if (r.at[1] - y > LOST) break
  }
  return { way, down: false }
}

function leave(s: State, r: Wheel, crouch: number, thunk: boolean, on: Rest | null): void {
  const goes = speeds(s, r, crouch, thunk, on ? on.slope : 0)
  r.vy = goes.vy + (on ? Math.min(4, rises(on)) : 0)
  r.v = goes.v
  r.air = Math.max(r.air, Math.round(JUMP.grace / DT)) + 1
  r.crouch = 0
  r.wait = null
  r.late = null
  r.leapt = true
  stretch(r, thunk ? 1.3 : 0.45 + 0.55 * crouch)
  if (thunk) {
    if (crouch > 0.3) flow(s, r)
    delight(r, 0.4 + 0.6 * crouch)
  }
  if (on) r.carried = on.who ? carries(on.who, r.at) : null
  say(s, 'jump', 1, r.at, crouch)
  if (thunk) say(s, 'thunk', 4, r.at, 1)
}

export function inAir(w: World, s: State, r: Wheel, key: Key): void {
  const dt = dtOf(r)
  r.vy -= gravity(s) * (s.carry?.light ?? 1) * (r.leapt ? jumpWeighs(r.vy) : 1) * dt
  if (s.carry && r.vy < -s.carry.falls) r.vy += (-s.carry.falls - r.vy) * 0.18
  // He pulls it upright under him; a key held leans it all the same, and that is how one lands crooked.
  r.leanV += (r.shift * 4 - 9 * r.lean - 3 * r.leanV) * dt
  r.lean += r.leanV * dt
  // Thrown far he turns, but goes on where he was thrown; he can carry himself to one side.
  heading(r, r.shift * TURN.air, r.soft ? 0 : 1)
  if (r.soft) r.side = clamp(r.side + key.lean * 9 * dt, -9, 9)
  if (key.drive > 0 && r.v < DRIVE.air) r.v += DRIVE.push * key.drive * dt
  wind(w, s, r)
  twirls(r)
  r.lip = 0
}

/** One tick in the air has moved it: has it come down? */
export function fly(w: World, s: State, r: Wheel, near: readonly Near[], was: number): void {
  r.air++
  goes(w, r, [r.at[0], r.at[1] + r.vy * dtOf(r), r.at[2]])
  const on = rest(w, near, r.at[0], Math.max(was, r.at[1]), r.at[2], r.yaw, { radius: r.radius, climb: LAND.lip })
  const water = s.carry?.deep ? null : waterAt(w, r.at[0], r.at[2], r.at[1])
  if (water !== null && r.vy <= 0 && r.at[1] < water - 0.5 && (!on || on.y < water - DRAFT_AT)) return plunge(w, s, r)
  if (on && r.at[1] <= on.y && r.vy - rises(on) < r.v * on.slope + 0.5) return land(w, s, r, on)
  if (reaches(w, s, r, near)) return
  if (r.vy > -8 || r.air < 30 || s.odd?.sure || r.soft) return
  const ground = groundAt(w, near, r.at[0], r.at[1], r.at[2])
  const deep = r.at[1] - Math.max(ground?.y ?? -Infinity, water ?? -Infinity)
  if (deep > LAND.deep && deep < 200) beginFall(w, s, 'drop')
}

function plunge(w: World, s: State, r: Wheel): void {
  const hard = -r.vy
  say(s, 'splash', hard > 9 ? 3 : 1, r.at, clamp(hard / 14))
  r.air = 0
  r.soft = r.leapt = r.twirl = r.twirls = undefined
  r.carried = null
  r.wet = 0.6
  r.v *= 0.6
  r.vy *= 0.5
  if (hard > 13 || Math.abs(r.lean) > edgeOf(s, r)) beginFall(w, s, 'splash')
}

function land(w: World, s: State, r: Wheel, on: Rest): void {
  const [c, n] = [1 / Math.sqrt(1 + on.slope ** 2), on.slope / Math.sqrt(1 + on.slope ** 2)]
  const hard = r.v * n - (r.vy - rises(on)) * c
  // Caught by an edge it is lifted over it, not put there.
  goes(w, r, [r.at[0], Math.min(on.y, r.at[1] + 0.1 + Math.max(0, rises(on)) * DT), r.at[2]])
  r.v = r.v * c + r.vy * n
  r.vy = r.v * n
  const long = r.air > 12
  const { soft } = r
  r.air = 0
  r.soft = r.leapt = undefined
  if (r.carried && !on.who) {
    // Off a wagon that drives he goes on the way it went.
    const [x, z] = r.carried
    const [fx, fz] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
    r.v += x * fx + z * fz
    r.side += z * fx - x * fz
  }
  r.carried = null
  const across = twirled(s, r)
  // Space let go just before he touches down is a jump as he does.
  const late = r.late && s.tick - r.late.tick <= LAND.late ? r.late : null
  r.late = null
  if (on.who) {
    // It may throw him, by its `bounce` or by whatever its owner thinks of.
    const { bounce = 0 } = on.who.body
    if (bounce && hard > 0.5) r.vy = hard * bounce * (late ? 1.2 : 1)
    struck(w, s, on.who, hard)
    if (s.fall || s.rail || s.held || s.ride !== r) return
    if (r.vy > Math.max(1.5, r.v * n + 1)) {
      r.air = 14
      r.v *= c
      say(s, 'boing', 3, r.at, clamp(r.vy / 14))
      return
    }
  }
  if (hard > LAND.hard && on.floor !== 'cloud' && !soft && !s.odd?.sure) return beginFall(w, s, 'squash')
  if (hard > 2) say(s, 'land', hard > 9 ? 2 : 1, r.at, clamp(hard / 12))
  if (hard > 1) press(r, clamp(0.25 + hard / 12), hard)
  if (hard > BLINK.from) blink(r, BLINK.least + BLINK.more * clamp((hard - BLINK.from) / 7), BLINK.rate)
  if (late && !across) {
    const off = fromThunk(r)
    return leave(s, r, late.crouch, r.v > 1.5 && beats(r) && Math.abs(off) < nearThunk(r).late, on)
  }
  if (!long) return
  const down = -on.slope * Math.sign(r.v)
  if (hard > 3 && Math.abs(r.v) > 3 && !on.who) {
    // Onto a slope down it carries him on; flat it takes some of it away.
    if (down > LAND.slope) {
      r.v += Math.sign(r.v) * LAND.gives * clamp(down / 0.3) * clamp((DRIVE.max - Math.abs(r.v)) / 5)
      delight(r, 0.5)
      say(s, 'swoop', 2, r.at, clamp(down / 0.4))
      flow(s, r)
    } else if (down > -LAND.slope) r.v *= 1 - LAND.costs * clamp((hard - 3) / 10)
  }
  // It lands as it leans: straight is nothing, crooked is a jolt the same way.
  r.leanV = r.leanV * 0.4 + r.lean * (hard / 10) * LAND.jolt * 2 + (roll(s) * 2 - 1) * 0.03 * hard * feel(s).wobble
  if (Math.abs(r.lean) < 0.3) {
    r.lean *= LAND.calm
    r.help = LAND.help
  }
  if (!across || s.odd?.sure || r.ring) return
  // It stands across the way he goes: it slips, and all but throws him. All but.
  const side = Math.sign(r.lean) || (roll(s) < 0.5 ? -1 : 1)
  Object.assign(r, { v: r.v * (1 - (1 - TWIRL.keeps) * across), lean: side * edgeOf(s, r) * TWIRL.trips, leanV: side * 0.25 * across, help: 0, skid: 1 })
}
