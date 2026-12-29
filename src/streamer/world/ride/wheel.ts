import type { Input, State, V3, Wheel, World } from '../types'
import { windAt } from './air'
import { struck } from './bodies'
import type { Near } from './bodies'
import { roll } from './dice'
import { beginFall } from './fall'
import { groundAt } from './ground'
import { say } from './moments'
import { mount } from './rails'
import { rest, upOf } from './rest'
import type { Rest } from './rest'
import { DRIVE, DT, FEEL, FLOOR, G, JUMP, LAND, LEAN, TURN, WALL, WHEEL, byV, clamp, wrap } from './tuning'
import { outOf } from './walls'
import { DRAFT, flowAt, swim, waterAt } from './water'

// The cheese under him. It leans the way his weight goes and turns the way it leans; speed holds it up. Everything that
// happens to him begins here: with a key, or with the ground.

type Key = Required<Input>
const feel = (s: State): typeof FEEL => s.feel ?? FEEL

/** The lean past which it goes over by itself, at this speed. */
export const edgeOf = (s: State, r: Wheel): number => (byV(LEAN.edge, r.v) * (1 - 0.18 * r.wet)) / Math.sqrt(feel(s).wobble)
/** Seconds from the thunk, before it (below 0) or after it. */
export const fromThunk = (r: Wheel): number => (wrap(r.turn) * r.radius) / Math.max(1, Math.abs(r.v))

/** Something shoves him: sideways to the right, in radians a second of lean, and slows him to so much of his speed. */
export function knock(s: State, r: Wheel, side: number, keep = 1): void {
  r.leanV += side
  r.v *= keep
  r.help = Math.max(r.help, 8)
  if (s.fall) return
}

export function stepWheel(w: World, s: State, r: Wheel, key: Key, near: readonly Near[]): void {
  r.shift += (key.lean - r.shift) * (1 - Math.exp(-DT / (LEAN.shift * feel(s).weight)))
  if (r.help > 0) r.help--
  const here = r.air ? null : rest(w, near, r.at[0], r.at[1], r.at[2], r.yaw)
  if (here) onGround(w, s, r, key, here)
  else inAir(w, s, r, key)
  if (s.fall) return
  jump(s, r, key, here)
  const before = r.at
  travel(w, s, r, here)
  against(w, s, r, near)
  if (s.fall) return
  if (r.air) fly(w, s, r, near, before[1])
  else follow(w, s, r, near, here)
  if (s.fall) return
  mount(w, s, r)
  unstick(s, r, key, before)
}

// ---- rolling

function onGround(w: World, s: State, r: Wheel, key: Key, on: Rest): void {
  const f = feel(s)
  const floor = FLOOR[on.floor]
  drive(s, r, key, on, floor.drag)
  if (balance(w, s, r, key, on, floor.shake)) {
    beginFall(w, s, r.wet > 0.5 ? 'splash' : 'tip')
    return
  }
  // It turns the way it leans, the tighter the slower it goes; a key turns the nose a little at once.
  const lean = clamp(r.lean, -edgeOf(s, r), edgeOf(s, r))
  const pace = Math.hypot(r.v, TURN.slow)
  const back = r.v < -0.8 ? -1 : 1
  let turn = ((G * TURN.gain * Math.tan(lean)) / pace) * back
    + r.shift * TURN.nose * Math.max(0, 1 - (r.lean * r.shift) / 0.3)
  turn = clamp(turn, -TURN.most, TURN.most) * f.turn
  if (Math.abs(key.lean) < 0.1) turn += settle(r, on)
  heading(r, turn, floor.grip)
  r.side = (r.side - G * on.cross * (1 - floor.grip) * DT) * Math.exp(-floor.grip * 12 * DT)
  r.floor = on.floor
  const up = upOf(on, r.yaw)
  r.up = [r.up[0] + (up[0] - r.up[0]) * 0.25, r.up[1] + (up[1] - r.up[1]) * 0.25, r.up[2] + (up[2] - r.up[2]) * 0.25]
  r.lip = on.lip
}

/** Hands off he finds the middle of a narrow way, and on a steep slope the way down. */
function settle(r: Wheel, on: Rest): number {
  const steep = Math.hypot(on.slope, on.cross)
  let turn = on.lip * -TURN.middle * clamp(Math.abs(r.v) / 3)
  if (steep > 0.6 && Math.abs(r.v) < 2.5) turn += Math.atan2(on.cross, -on.slope) * -1.6
  return turn
}

/** Turns it to the right, `turn` radians a second. What does not hold goes on the way it went. */
function heading(r: Wheel, turn: number, grip: number): void {
  const a = turn * DT
  r.yaw = wrap(r.yaw - a)
  const slip = 1 - grip
  if (slip < 0.01) return
  const v = r.v
  r.v = v + r.side * a * slip
  r.side -= v * a * slip
}

function drive(s: State, r: Wheel, key: Key, on: Rest, drag: number): void {
  const f = feel(s)
  const m = on.slope
  const grade = m / Math.sqrt(1 + m * m)
  const heading = Math.sign(r.v) || 1
  const pull = -G * grade * (grade * heading > 0 ? DRIVE.up : DRIVE.down)
  const top = DRIVE.top * f.speed * (1 - drag) * (1 - 0.6 * r.wet)
  const push = (r.crouch > 0.05 ? DRIVE.crouched : 1) / f.weight
  let a = pull
  if (key.drive > 0) a += r.v < 0 ? DRIVE.brake + 2 : DRIVE.push * f.speed * push * Math.max(0, 1 - r.v / top)
  else if (key.drive < 0) a -= r.v > 0.1 ? DRIVE.brake / f.weight : DRIVE.push * 0.7 * push * Math.max(0, 1 + r.v / DRIVE.back)
  else {
    // Hands off: he trots to a stop, and stands.
    const brake = (DRIVE.coast + 1.2 * clamp(1 - Math.abs(r.v) / 2)) / f.weight
    const hold = Math.abs(m) < DRIVE.holds ? Math.abs(pull) + brake : brake
    if (Math.abs(r.v) <= hold * DT * 1.5 && Math.abs(m) < DRIVE.holds) [a, r.v] = [0, 0]
    else a -= heading * hold
  }
  // Faster than he trots, or on something soft.
  const over = Math.max(0, Math.abs(r.v) - top)
  a -= heading * (over * (DRIVE.drag + drag * 2) + 0.05 * Math.abs(r.v) * drag)
  r.v = clamp(r.v + a * DT, -6, DRIVE.max * f.speed)
}

/** Its lean for one tick on the ground. True when it lies on its side. */
function balance(w: World, s: State, r: Wheel, key: Key, on: Rest, shake: number): boolean {
  const f = feel(s)
  const edge = edgeOf(s, r)
  const out = Math.sign(r.lean) || 1
  const far = Math.abs(r.lean)
  const alone = Math.abs(key.lean) < 0.1
  if (far > edge && r.help === 0) {
    // It goes over. The other key brings it back; letting go does, if it has only just begun.
    const against = -r.shift * out
    const u = (far - edge) / (LEAN.down - edge)
    const want = against > 0.25 ? -LEAN.rescue * against : alone && far < edge * LEAN.alone ? -0.7 : LEAN.slow + LEAN.fast * u
    r.leanV += (want * out - r.leanV) * LEAN.tip * DT
  } else {
    const right = byV(LEAN.right, r.v) / f.weight
    const most = 0.385 * right * edge
    let push = -right * r.lean * (1 - Math.min(1, (far / edge) ** 2))
    push += r.shift * most * byV(LEAN.pull, r.v) * (r.shift * r.lean < 0 ? 1.7 : 1) * Math.sqrt(f.wobble)
    if (alone) push -= 2.5 * r.lean
    if (r.help) push -= 7 * r.lean
    push -= LEAN.cross * on.cross
    // Standing he pedals to stay on, and one sees it.
    const t = s.tick * DT + (s.seed % 89)
    push += byV(LEAN.unrest, r.v) * f.wobble * (Math.sin(t * 2.6) * 0.6 + Math.sin(t * 4.3 + 1) * 0.4)
    push += shake * clamp(Math.abs(r.v) / 8, 0, 1.4) * f.wobble * (roll(s) * 2 - 1) * 3
    push += onLip(on)
    r.leanV += (push - (LEAN.damp / f.weight) * r.leanV) * DT
  }
  wind(w, s, r)
  r.lean += r.leanV * DT
  trouble(s, r, edge)
  return Math.abs(r.lean) > LEAN.down
}
const onLip = (on: Rest): number => on.lip * 0.7

function wind(w: World, s: State, r: Wheel): void {
  if (!w.airs.length) return
  const [x, y, z] = windAt(w, s, [r.at[0], r.at[1] + 1.5, r.at[2]])
  if (!x && !y && !z) return
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  r.leanV += (x * n + z * c) * 0.32 * DT
  r.v += (x * c - z * n) * 0.12 * DT
  if (r.air) {
    r.side += (x * n + z * c - r.side) * 0.5 * DT
    r.vy += (y - r.vy) * (y > 0 ? 1.6 : 0.2) * DT
  }
}

/** Says when he gets into trouble and when he is out of it. */
function trouble(s: State, r: Wheel, edge: number): void {
  const far = Math.abs(r.lean)
  const from = edge * LEAN.trouble
  r.danger = clamp((far - from) / (LEAN.down - from))
  if (!r.trouble && far > from) {
    r.trouble = s.tick
    say(s, 'wobble', 1, r.at, 1)
  } else if (r.trouble && far < edge * LEAN.saved) {
    const took = (s.tick - r.trouble) * DT
    r.trouble = 0
    if (took > 0.35) say(s, 'save', 3, r.at, clamp(took / 1.4))
  }
}

// ---- jumping and flying

const heightOf = (crouch: number): number => JUMP.tap + (JUMP.held - JUMP.tap) * crouch * (2 - crouch)

function jump(s: State, r: Wheel, key: Key, on: Rest | null): void {
  const may = !r.air || r.air <= JUMP.grace / DT
  if (r.wait) {
    r.wait.left -= DT
    if (fromThunk(r) >= 0 || r.wait.left <= 0) leave(s, r, r.wait.crouch, true, on)
    return
  }
  if (key.jump) r.crouch = Math.min(1, r.crouch + DT / JUMP.charge)
  else if (r.crouch > 0) {
    if (!may) r.crouch = 0
    else {
      const off = fromThunk(r)
      if (r.v > 1.5 && off < 0 && off > -JUMP.early && !r.wet) r.wait = { left: -off + DT, crouch: r.crouch }
      else leave(s, r, r.crouch, r.v > 1.5 && off >= 0 && off < JUMP.late, on)
    }
  }
}

/** How a body that moves carries a point of it, round its middle too: metres a second along x and z. */
function carries({ body: { v = [0, 0, 0], turn = 0, f: { o } } }: Near, at: V3): [number, number] {
  return [v[0] + turn * (at[2] - o[2]), v[2] - turn * (at[0] - o[0])]
}

function leave(s: State, r: Wheel, crouch: number, thunk: boolean, on: Rest | null): void {
  const high = heightOf(crouch) * (thunk ? JUMP.thunk : 1) * feel(s).jump * (1 - 0.45 * r.wet)
  const m = on ? on.slope : 0
  r.vy = Math.sqrt(2 * G * high) + Math.max(0, (r.v * m) / Math.sqrt(1 + m * m)) * 0.7
  r.v /= Math.sqrt(1 + m * m)
  r.air = Math.max(r.air, Math.round(JUMP.grace / DT)) + 1
  r.crouch = 0
  r.wait = null
  if (on) r.carried = on.who ? carries(on.who, r.at) : null
  say(s, 'jump', 1, r.at, crouch)
  if (thunk) say(s, 'thunk', 4, r.at, 1)
}

function inAir(w: World, s: State, r: Wheel, key: Key): void {
  r.vy -= G * DT
  // He pulls it upright under him; a key held leans it all the same, and that is how one lands crooked.
  r.leanV += (r.shift * 4 - 9 * r.lean - 3 * r.leanV) * DT
  r.lean += r.leanV * DT
  heading(r, r.shift * TURN.air, 1)
  if (key.drive > 0 && r.v < DRIVE.air) r.v += DRIVE.push * DT
  wind(w, s, r)
  r.lip = 0
}

/** One tick in the air has moved it: has it come down? */
function fly(w: World, s: State, r: Wheel, near: readonly Near[], was: number): void {
  r.air++
  r.at = [r.at[0], r.at[1] + r.vy * DT, r.at[2]]
  const on = rest(w, near, r.at[0], Math.max(was, r.at[1]), r.at[2], r.yaw)
  const water = waterAt(w, r.at[0], r.at[2])
  if (water !== null && r.at[1] < water - 0.5 && (!on || on.y < water - DRAFT)) return plunge(w, s, r)
  if (on && r.at[1] <= on.y && r.vy < r.v * on.slope + 0.5) return land(w, s, r, on)
  if (r.vy > -8 || r.air < 30) return
  const ground = groundAt(w, near, r.at[0], r.at[1], r.at[2])
  if (r.at[1] - Math.max(ground?.y ?? -Infinity, water ?? -Infinity) > LAND.deep) beginFall(w, s, 'drop')
}

function plunge(w: World, s: State, r: Wheel): void {
  const hard = -r.vy
  say(s, 'splash', hard > 9 ? 3 : 1, r.at, clamp(hard / 14))
  r.air = 0
  r.carried = null
  r.wet = 0.6
  r.v *= 0.6
  if (hard > 13 || Math.abs(r.lean) > edgeOf(s, r)) beginFall(w, s, 'splash')
}

function land(w: World, s: State, r: Wheel, on: Rest): void {
  const [c, n] = [1 / Math.sqrt(1 + on.slope ** 2), on.slope / Math.sqrt(1 + on.slope ** 2)]
  const hard = r.v * n - r.vy * c
  r.at = [r.at[0], on.y, r.at[2]]
  r.v = r.v * c + r.vy * n
  r.vy = r.v * n
  const long = r.air > 12
  r.air = 0
  if (r.carried && !on.who) {
    // Off a wagon that drives he goes on the way it went.
    const [x, z] = r.carried, [fx, fz] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
    r.v += x * fx + z * fz
    r.side += z * fx - x * fz
  }
  r.carried = null
  if (on.who) struck(w, s, on.who, hard)
  if (hard > LAND.hard) return beginFall(w, s, 'squash')
  if (hard > 2) say(s, 'land', hard > 9 ? 2 : 1, r.at, clamp(hard / 12))
  if (!long) return
  // It lands as it leans: straight is nothing, crooked is a jolt the same way.
  r.leanV = r.leanV * 0.4 + r.lean * (hard / 10) * LAND.jolt * 2 + (roll(s) * 2 - 1) * 0.03 * hard * feel(s).wobble
  if (Math.abs(r.lean) < 0.3) {
    r.lean *= LAND.calm
    r.help = LAND.help
  }
}

// ---- getting along

function travel(w: World, s: State, r: Wheel, on: Rest | null): void {
  const m = on ? on.slope : 0
  const along = (r.v / Math.sqrt(1 + m * m)) * DT
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  const flow = r.wet > 0.3 ? flowAt(w, r.at[0], r.at[2]) : ([0, 0] as const)
  r.at = [r.at[0] + c * along + n * r.side * DT + flow[0] * DT * r.wet, r.at[1],
    r.at[2] - n * along + c * r.side * DT + flow[1] * DT * r.wet]
  if (r.air && r.carried) r.at = [r.at[0] + r.carried[0] * DT, r.at[1], r.at[2] + r.carried[1] * DT]
  const was = Math.floor(r.turn / (2 * Math.PI))
  r.turn += (r.v / r.radius) * DT
  if (Math.floor(r.turn / (2 * Math.PI)) === was || r.air) return
  say(s, 'thunk', 1, r.at, clamp(Math.abs(r.v) / 10))
  r.leanV += (roll(s) - 0.5) * 0.25 * clamp(Math.abs(r.v) / 8) * feel(s).wobble
}

/** What stands in the way: along it, back from it, or right over it. */
function against(w: World, s: State, r: Wheel, near: readonly Near[]): void {
  const hit = outOf(w, near, r, r.crouch < 0.5)
  if (!hit) return
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  const [ahead, right] = [c * hit.n[0] - n * hit.n[1], n * hit.n[0] + c * hit.n[1]]
  const into = -(ahead * r.v + right * r.side)
  if (into <= 0) return
  if (hit.who) struck(w, s, hit.who, into)
  if (into > 1) say(s, 'bump', into > 5 ? 2 : 1, hit.at, clamp(into / 8))
  const facing = -ahead * Math.sign(r.v || 1)
  // Pushed on against it, he turns along it.
  const turn = Math.sign(right || 1) * Math.sign(r.v || 1)
  if (facing > 0.8 && into > 1.6) {
    if (into > WALL.bonk * Math.sqrt(feel(s).weight)) return beginFall(w, s, 'bonk')
    // Head on: back a little, and it shakes him.
    r.v = -r.v * WALL.back
    r.leanV += (roll(s) < 0.5 ? -1 : 1) * clamp(into / 6) * 0.9
    r.help = 12
    return
  }
  // At an angle: round it goes, and on along the wall.
  r.yaw = wrap(r.yaw - turn * Math.min((facing > 0.8 ? 0.4 : 1) * WALL.along * DT, Math.asin(clamp(facing)) + 0.02))
  r.v -= Math.sign(r.v) * Math.min(Math.abs(r.v), into * facing * 0.35)
  r.side += right * into * 0.2
  if (into > 1.5) r.leanV += Math.sign(right) * clamp(into / 8) * 0.8
}

function follow(w: World, s: State, r: Wheel, near: readonly Near[], here: Rest | null): void {
  const y = r.at[1]
  const on = rest(w, near, r.at[0], y, r.at[2], r.yaw)
  if (swim(w, s, r, on ? on.y : -Infinity)) return
  const free = Math.min(0, r.vy * DT) - G * DT * DT - WHEEL.stick
  if (!on || on.y - y < free || (r.vy > 1 && on.y - y < r.vy * DT - G * DT * DT - WHEEL.stick)) {
    // Nothing under it any more: it goes on the way it was going.
    r.air = 1
    r.carried = here?.who ? carries(here.who, r.at) : null
    r.v /= Math.sqrt(1 + (here?.slope ?? 0) ** 2)
    r.vy = clamp(r.vy, -12, 9)
    r.at = [r.at[0], y + r.vy * DT, r.at[2]]
    return
  }
  const by = Math.min(on.y - y, (WHEEL.lift + Math.abs(r.v) * 1.6) * DT)
  r.at = [r.at[0], y + by, r.at[2]]
  r.vy = by / DT
  if (on.who) {
    // It carries him along, and round with it when it turns.
    const [x, z] = carries(on.who, r.at)
    r.at = [r.at[0] + x * DT, r.at[1], r.at[2] + z * DT]
    r.yaw = wrap(r.yaw + (on.who.body.turn ?? 0) * DT)
  }
}

/** He pushes and pushes and nothing moves: safe.ts takes him out of there. */
function unstick(_s: State, r: Wheel, key: Key, before: readonly [number, number, number]): void {
  const moved = Math.hypot(r.at[0] - before[0], r.at[1] - before[1], r.at[2] - before[2])
  if (key.drive !== 0 && moved < 0.004) r.stuck++
  else r.stuck = Math.max(0, r.stuck - 4)
}
