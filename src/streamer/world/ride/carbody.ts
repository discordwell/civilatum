import { add, atIn, cross, dirIn, dot, len, mul, sub, unit, type Frame } from '../../deadwatch/ending/mesh'
import { clamp, mix, TAU } from '../../roll/math'
import type { Car, Contact, Floor, Ground, Input, V3 } from '../types'
import type { Near } from './bodies'
import { flop, fly, LONG } from './carair'
import { angles, frameOf, G, REST, specOf, speedOf, type CarSpec } from './cars'
import { oxHull } from './ox'

// A car on four springs. The springs carry it, lean it and throw it about, as real ones do. What it does along the
// ground does not come out of them but straight from the keys: so it may wobble as it likes and still goes where one steers.

export const DT = 1 / 60
export const DRIFT = {
  /** It has to go this fast, m/s. */
  from: 8,
  /** After so many seconds of sliding the tyres throw orange sparks, then white ones: what straightening gives then, m/s, and in how many seconds. */
  pays: [{ after: 0.7, gains: 4, lasts: 0.7 }, { after: 1.5, gains: 7, lasts: 1.1 }],
}
/** How far a slide has got: 0 smoke, 1 orange, 2 white. */
export const slideOf = (c: Car) => DRIFT.pays.filter((p) => Math.abs(c.drift) >= p.after).length

/** What a trampoline makes of a car, m/s: of one that rolls onto it, at most, and how much its own springs add. */
const TRAMPOLINE = { least: 7.5, most: 21, own: 1.5 }
/** On water: its wheels hardly hold it, and paddle it on at this much of its speed. */
const AFLOAT = { grip: 0.22, fast: 0.36 }

/** So much faster than it goes its back wheels turn when they only spin, m/s. */
const SPINS = 15
/** Up something steeper than this (the way up of the ground) it does not get, and slower than so many m/s its nose falls away to the side, at so
 * many radians a second: it turns as a board does in a half pipe, and is off down again. */
const PIPE = { steep: 0.755, slow: 5, turns: 2.7 }

/** What it drives on: the ground under a point, and what a ball sinks into. The rest is for its bugs. */
export interface Road {
  /** `wet`: it is no ground but water, as deep as it lies in it. */
  under(x: number, from: number, z: number): (Ground & { who?: Near; wet?: boolean }) | null
  touch(at: V3, r: number): readonly (Contact & { who?: Near })[]
  /** Left out, something very fast can be through a wall before it touches it. */
  ray?(a: V3, b: V3): Contact | null
  /** Its tyres hold this much of what they should, and it gets this much of its speed. */
  grip?: number
  fast?: number
  /** On ice they spin, and still get it this much of its pull; of its brakes a third of that. */
  claws?: number
  g?: number
  /** It is on its way out of the water: however steep the bank is, its wheels find a hold. */
  hauls?: boolean
  /** Its fastest backwards, and how much lower it sits. */
  back?: number
  low?: number
}
export interface Knock { at: V3; n: V3; hard: number; floor: Floor; who?: Near }
/** What it felt in a tick. */
export interface Felt {
  /** Came down at so many m/s, 0 if it did not; and how long it had been up, in ticks. */
  landed: number
  up: number
  /** How high it hops. */
  hopped: number
  /** What it has just got out of a slide: 1 after orange sparks, 2 after white ones. */
  pushed: number
  slid: boolean
  flopped: boolean
  /** The hardest it was thrown up by what it came down on. */
  thrown: number
  /** How much of it stands on water: 1 is afloat. */
  wet: number
  /** How squarely it stands against something that does not give: 1 with its nose, -1 with its boot. */
  against: number
  knocks: Knock[]
}
/** Its body while a tick lasts: how it stands, where its middle is, how it moves, and how it turns, about its own axes. */
export interface Going { f: Frame; mid: V3; vel: V3; w: [number, number, number] }

const STILL: V3 = [0, 0, 0]
const longer = (held: number, key: number) => (key && Math.sign(held) === Math.sign(key) ? held : 0) + Math.sign(key)

/** Turned by `w`, in its own axes, for one tick. */
function turnedBy(f: Frame, w: V3): Frame {
  const o = mul(dirIn(f, w), DT)
  const a = len(o)
  if (a < 1e-9) return f
  const k = mul(o, 1 / a), s = Math.sin(a), c = Math.cos(a)
  const go = (v: V3) => add(add(mul(v, c), cross(k, v), s), k, dot(k, v) * (1 - c))
  const y = unit(go(f.y)), x = go(f.x)
  const x1 = unit(add(x, y, -dot(x, y)))
  return { o: f.o, x: x1, y, z: cross(x1, y) }
}

/** The metres it turns within at this speed. */
export const bendAt = (k: CarSpec, v: number) => k.bend[0] + (k.bend[1] - k.bend[0]) * (v / 20) ** 2

export function move(c: Car, input: Input, road: Road): Felt {
  const k = specOf(c)
  const felt: Felt = { landed: 0, up: c.air, hopped: 0, pushed: 0, slid: false, flopped: false, thrown: 0, wet: 0, against: 0, knocks: [] }
  const drive = clamp(input.drive ?? 0, -1, 1), lean = clamp(input.lean ?? 0, -1, 1)
  // What its legs are made for, and what pulls at it now: nothing, or it pulls up (carbugs.ts gravityQuits).
  const weight = G * (c.feel?.weight ?? 1), g = road.g ?? weight
  const f = frameOf(c)
  const b: Going = { f, mid: atIn(f, [0, k.heavy, 0]), vel: add(speedOf(c), [0, 1, 0], -g * DT), w: [...c.spin] }

  c.steer += (lean - c.steer) * (1 - Math.exp(-DT * k.hands * (Math.abs(lean) < Math.abs(c.steer) ? 1.4 : 1)))
  if (input.jump) c.crouch = Math.min(1, c.crouch + DT / 0.4)

  const stand = springs(b, c, k, road, felt)
  if (stand) {
    ground(b, c, k, stand, drive, lean, road, felt)
    b.mid = add(b.mid, stand.n, Math.max(0, stand.sunk))
    c.air = felt.thrown > 2 ? 1 : 0
    c.over = 0
    c.held = [longer(c.held[0], drive), longer(c.held[1], lean)]
    if (!felt.landed) c.trick = [0, 0]
  } else {
    c.air++
    // A slide lives through a small jump.
    if (c.air > 22) c.drift = 0
    fly(b, c, k, road, drive, lean, g)
    c.trick = [c.trick[0] + b.w[2] * DT, c.trick[1] + b.w[1] * DT]
    // One can push a little in the air.
    const away: V3 = [Math.cos(c.yaw), 0, -Math.sin(c.yaw)]
    b.vel = add(add(b.vel, away, drive * 2 * DT), [-away[2], 0, away[0]], lean * 4 * DT)
  }
  if (!input.jump && c.crouch) {
    // Just over an edge still counts.
    if (c.air < 9) {
      felt.hopped = mix(k.hop[0], k.hop[1], clamp((c.crouch - 0.2) / 0.8))
      b.vel = [b.vel[0], Math.max(0, b.vel[1]) + Math.sqrt(2 * weight * felt.hopped), b.vel[2]]
      c.air = Math.max(c.air, 1)
    }
    c.crouch = 0
  }
  c.push = Math.max(0, c.push - DT)

  b.f = turnedBy(b.f, b.w)
  const to = add(b.mid, b.vel, DT)
  // So fast that it could be through something before it touches it.
  const wall = road.ray && len(b.vel) > 24 ? road.ray(b.mid, to) : null
  b.mid = wall ? add(wall.at, wall.n, 0.3) : to
  const lying = strike(b, c, k, road, !!stand, felt)
  if (!stand && (lying || (len(b.vel) < 1 && c.air > 30))) flop(b, c, g, drive, lean, felt)
  else c.over = Math.max(0, c.over - 3)
  c.dent *= 0.965

  Object.assign(c, angles(b.f, stand ? null : c))
  c.at = add(b.mid, b.f.y, -k.heavy)
  c.spin = b.w
  const cy = Math.cos(c.yaw), sy = Math.sin(c.yaw)
  c.v = b.vel[0] * cy - b.vel[2] * sy
  c.side = b.vel[0] * sy + b.vel[2] * cy
  c.vy = b.vel[1]
  c.wheels.forEach((wheel, i) => {
    wheel.turn = (wheel.turn + (((stand ? c.v : c.v + drive * 6) + (i > 1 ? (c.slip ?? 0) * drive * SPINS : 0)) / k.wheels[i][1]) * DT) % TAU
  })
  return felt
}

/** What it stands on: which way is up there, how it moves, how many wheels, and how far it has sunk past its springs. */
interface Stand { n: V3; v: V3; on: number; sunk: number }

function springs(b: Going, c: Car, k: CarSpec, road: Road, felt: Felt): Stand | null {
  const swing = TAU * k.swing, rest = REST * k.travel
  const [lx, , lz] = k.lazy.map((r) => r * r)
  const { f, w } = b
  let n: V3 = [0, 0, 0], v = STILL, sunk = 0, throws = 0
  const on: { at: V3; arm: V3; n: V3; v: V3; deep: number; stiff: number }[] = []
  let wet = 0
  // On its side or its roof its wheels are of no use, nor while a hop still carries it up.
  if (f.y[1] > 0.3) k.wheels.forEach((at, i) => {
    const arm = dirIn(f, [at[0], (road.low ?? 0) - rest - k.heavy, at[2]])
    const foot = add(b.mid, arm)
    const here = road.under(foot[0], foot[1] + k.travel + at[1], foot[2])
    const deep = here ? (here.y - foot[1]) * here.n[1] : -1
    if (here && deep > 0 && !(c.air && dot(b.vel, here.n) > 0.8)) {
      on.push({ at, arm, n: here.n, v: here.who?.body.v ?? STILL, deep, stiff: 1 / (1 + at[2] ** 2 / lx + at[0] ** 2 / lz) })
      n = add(n, here.n)
      if (here.wet) wet++
      if (here.who?.body.v) v = here.who.body.v
      throws = Math.max(throws, here.who?.body.bounce ?? 0)
      if (here.who && c.air > 6 && !felt.knocks.length) felt.knocks.push({ at: foot, n: here.n, hard: -dot(b.vel, here.n), floor: here.floor, who: here.who })
      c.floor = here.floor
      c.wheels[i].press = clamp(deep / k.travel)
    } else c.wheels[i].press *= 0.75
  })
  if (!on.length) return null
  felt.wet = wet / on.length
  // How fast a corner comes down. All four are asked before one is pushed: else it would lean to the one asked last.
  const falls = (t: (typeof on)[0]) => -dot(sub(add(b.vel, cross(dirIn(f, w), t.arm)), t.v), t.n)
  const push = (js: number[]) => on.forEach((t, i) => {
    b.vel = add(b.vel, t.n, js[i])
    w[0] -= (t.at[2] * js[i]) / lx
    w[2] += (t.at[0] * js[i]) / lz
  })
  const first = on.map(falls)
  const hit = Math.max(...first)
  // Crouching pulls it down on its springs.
  push(on.map((t, i) => clamp((G + swing * swing * (t.deep - rest * (1 + c.crouch * 0.9)) + 2 * k.calm * swing * first[i]) / 4, 0, 60) * DT))
  // Past its springs it hits hard.
  if (on.some((t) => t.deep > k.travel)) for (let round = 0; round < 4; round++)
    push(on.map((t, i) => (t.deep > k.travel ? 0.5 * Math.max(0, falls(t) + (first[i] > 2 ? first[i] * k.bounce : 0)) * t.stiff : 0)))
  for (const t of on) sunk = Math.max(sunk, t.deep - k.travel)
  n = unit(n)
  if (c.air > 6) {
    felt.landed = Math.max(0.01, hit)
    c.dent = Math.max(c.dent, clamp(hit / 30))
  }
  // A trampoline throws it however it gets onto it, and the more the more spring it has itself; a back only when it comes down on it.
  if (throws > 0.5 || (throws && felt.landed)) {
    felt.thrown = throws > 0.5 ? Math.min(TRAMPOLINE.most, throws * Math.max(hit, TRAMPOLINE.least) * (1 + k.bounce * TRAMPOLINE.own)) : throws * Math.max(hit, 3)
    b.vel = add(b.vel, n, Math.max(0, felt.thrown - dot(b.vel, n)))
  }
  return { n, v, on: on.length, sunk }
}

/** On its wheels: the keys push it, turn it and slide it along the ground. */
function ground(b: Going, c: Car, k: CarSpec, { n, v: under, on }: Stand, drive: number, lean: number, road: Road, felt: Felt) {
  const grip = mix(road.grip ?? 1, AFLOAT.grip, felt.wet)
  const { f, w } = b
  const vel = sub(b.vel, under)
  const ahead = unit(add(f.x, n, -dot(f.x, n)))
  const right = cross(ahead, n)
  const v0 = dot(vel, ahead), up = dot(vel, n)
  let v = v0, s = dot(vel, right), turn: number
  const holds = Math.min(1, on / 3) * grip
  // Steeper than 38 degrees its wheels only spin.
  const claws = Math.min(1, on / 3) * (road.claws ?? 0), climbs = clamp((n[1] - 0.62) / 0.16)
  const pulls = road.hauls ? 1 : Math.max(holds, claws) * climbs, brakes = Math.max(holds, claws / 3)
  const top = k.top * mix(road.fast ?? 1, AFLOAT.fast, felt.wet)

  if (felt.landed && Math.abs(lean) > 0.3 && v > DRIFT.from && f.y[1] > 0.5 && !c.drift) {
    c.drift = Math.sign(lean) * DT
    felt.slid = true
  }
  const d = Math.sign(c.drift)
  if (d && (c.steer * d < 0.3 || v < DRIFT.from * 0.5)) {
    const got = DRIFT.pays[slideOf(c) - 1]
    if (got && v > 0) {
      c.push = got.lasts
      felt.pushed = slideOf(c)
    }
    c.drift = 0
  }

  // It has no brakes on water, and paddles back.
  const brake = felt.wet > 0.5 ? k.pull : k.brake
  let a = c.push > 0 && v < top + DRIFT.pays[1].gains ? 6.2 : 0
  if (drive > 0) a += drive * (v < -0.5 ? brake : k.pull * Math.max(-1, 1 - (v / top) ** 2))
  // Who pulls back on a ramp wants to go over backwards, and not to stop.
  else if (drive < 0 && ahead[1] > 0.15 && v > 6 && c.held[0] > -LONG) a = 0
  else if (drive < 0) a += drive * (v > 0.5 ? brake : k.pull * 0.8 * Math.max(0, 1 + v / (road.back ?? k.back)))
  else a -= Math.sign(v) * Math.min(Math.abs(v) / DT, 0.8 + 0.16 * Math.abs(v))
  if (v > top && !c.push) a -= (v - top) * 0.7
  // Uphill it pulls as if it were half as steep, and up a bank as if it were flat.
  if (road.hauls ? drive * ahead[1] > 0 : drive > 0 && ahead[1] > 0) a += drive * G * Math.abs(ahead[1]) * (road.hauls ? 1.1 : 0.6)

  if (c.drift) {
    // The way it goes bends in at a rate of its own, and its nose is held further in than that.
    c.drift += d * DT
    const u = Math.hypot(v, s) + a * (a > 0 ? 0.55 * pulls : 0.8 * holds) * DT
    turn = (d * u) / (k.tight * (0.4 + (0.6 * u) / 20) * (drive > 0 ? 1 : 0.82) * (grip < 0.5 ? 2 : 1))
    const off = Math.atan2(s, v)
    v = u * Math.cos(off + turn * DT)
    s = u * Math.sin(off + turn * DT)
    w[1] += (-turn - 7 * (d * k.slide * clamp(Math.abs(c.drift) / 0.25) + off) - w[1]) * 0.35
  } else {
    // Pressed against something its wheels still turn its nose.
    turn = (c.steer * (Math.abs(v) > 2.5 * Math.abs(drive) ? v : 2.5 * drive)) / bendAt(k, v)
    if (n[1] < PIPE.steep && drive > 0 && v < PIPE.slow && ahead[1] > -0.25 && !road.hauls) {
      // `right[1]` below 0: down is to the right. Straight up it is the hand on the wheel that says.
      turn = PIPE.turns * (Math.abs(right[1]) > 0.06 ? -Math.sign(right[1]) : Math.sign(c.steer) || 1) * clamp((PIPE.slow - v) / 2)
    }
    w[1] += (-turn - w[1]) * (1 - Math.exp(-DT * 14 * (0.3 + 0.7 * holds)))
    v += a * (a > 0 || road.hauls ? pulls : brakes) * DT
    const whole = Math.hypot(v, s)
    const most = k.hold * holds * DT
    s += clamp(-s * (1 - Math.exp(-DT * k.grip * holds)), -most, most)
    // What the tyres take from the slide goes into the way it points: a bend costs next to nothing.
    if (Math.abs(v) > Math.abs(s)) v += Math.sign(v) * (Math.sqrt(Math.max(0, whole * whole - s * s)) - Math.abs(v)) * 0.8 * holds
    if (!drive && !c.push && grip > 0.5 && Math.hypot(v, s) < 0.7 && n[1] > 0.86) v = s = 0
  }

  // Out of the bend it leans, and rears and bows: as far as it can without tipping over.
  const swing = (TAU * k.swing) ** 2
  const [lx, , lz] = k.lazy.map((r) => r * r)
  const [front, , left] = k.wheels[0]
  const most = (0.72 * G * -left) / lx, far = (0.7 * G * front) / lz
  w[0] += clamp(-turn * v0 * k.lean * ((swing * left * left) / lx), -most, most) * DT
  w[2] += clamp((a + (c.push > 0 ? 5 : 0)) * k.bow * ((swing * front * front) / lz), -far, far) * DT
  // A hand nobody sees holds it when it would go over on its wheels.
  const tilt = Math.asin(clamp(-dot(f.z, n), -1, 1)), nod = Math.asin(clamp(dot(f.x, n), -1, 1))
  if (Math.abs(tilt) > 0.3) w[0] -= (Math.sign(tilt) * (Math.abs(tilt) - 0.3) * 90 + w[0] * 3) * DT
  if (Math.abs(nod) > 0.4) w[2] -= (Math.sign(nod) * (Math.abs(nod) - 0.4) * 70 + w[2] * 3) * DT
  // What it weighs keeps it on the road over a crest.
  const stuck = c.crouch || felt.landed ? 0 : 5 * clamp(Math.abs(v) / 12) * (on / 4)
  b.vel = add(add(add(add(under, ahead, v), right, s), n, up), [0, 1, 0], -stuck * DT)
}

/** Its body against everything. True when it lies on it. */
function strike(b: Going, c: Car, k: CarSpec, road: Road, wheels: boolean, felt: Felt): boolean {
  const { f, w } = b
  const lazy = k.lazy.map((r) => r * r)
  // On its wheels a wall turns it aside and does not tip it.
  const tame = wheels ? [0.3, 0.7, 0.3] : [1, 1, 1]
  const twists = (arm: V3, d: V3) => {
    const by = cross(arm, d)
    return [dot(by, f.x), dot(by, f.y), dot(by, f.z)]
  }
  const light = (by: number[]) => 1 / by.reduce((sum, m, i) => sum + (m * m) / lazy[i], 1)
  const push = (d: V3, j: number, by: number[]) => {
    b.vel = add(b.vel, d, j)
    for (const i of [0, 1, 2]) w[i] += (by[i] / lazy[i]) * j * tame[i]
  }
  const touches = ([x, y, z, r]: CarSpec['hull'][number]) => road.touch(add(b.mid, dirIn(f, [x, y - k.heavy, z])), r)
  // The ox walks: only what stands in his way is felt.
  const hits = [...k.hull.flatMap(touches), ...oxHull(c).flatMap(touches).filter((t) => Math.abs(t.n[1]) < 0.6)].map((t) => {
    const arm = sub(t.at, b.mid), by = twists(arm, t.n)
    // Somebody who drives too gives way, the more the lighter he is.
    const other = t.who?.body
    return { ...t, arm, by, light: light(by) * (other?.mass ? other.mass / (other.mass + k.mass) : other?.v ? 0.55 : 1), back: 0, sum: 0 }
  })
  if (!hits.length) return false
  for (const t of hits) if (!t.who && Math.abs(t.n[1]) < 0.5 && Math.abs(dot(t.n, f.x)) > Math.abs(felt.against)) felt.against = -dot(t.n, f.x)
  const slides = (t: (typeof hits)[0]) => sub(add(b.vel, cross(dirIn(f, w), t.arm)), t.who?.body.v ?? STILL)
  let out: V3 = [0, 0, 0], lying = false
  for (const t of hits) {
    const hard = -dot(slides(t), t.n)
    if (hard > 1.5) t.back = hard * (t.n[1] > 0.6 ? k.bounce : k.spring)
    if (t.n[1] > 0.5) lying = true
    // Out of all of them at once: two that say the same thing count once.
    const more = t.deep - 0.01 - dot(out, t.n)
    if (more > 0) out = add(out, t.n, more)
    if (hard > 1 || t.who) felt.knocks.push({ at: t.at, n: t.n, hard, floor: t.floor, who: t.who })
    c.dent = Math.max(c.dent, clamp((hard - 2) / 14))
  }
  b.mid = add(b.mid, out, 0.8)
  // All are asked before one is pushed, a few times over: a wall hit square throws it straight back.
  // The more of them, the less each: else they all answer the same blow, and it is shot away.
  const share = Math.min(0.6, 1.6 / hits.reduce((sum, t) => sum + t.light, 0))
  // And nothing leaves faster than it came or was run into, however deep it is in something.
  const most = 2 + len(b.vel) + Math.max(...hits.map((t) => len(t.who?.body.v ?? STILL))), spun = Math.max(10, ...w.map(Math.abs))
  for (let round = 0; round < 5; round++) {
    const js = hits.map((t) => share * Math.max(-t.sum, (t.back - dot(slides(t), t.n)) * t.light))
    hits.forEach((t, i) => {
      t.sum += js[i]
      push(t.n, js[i], t.by)
    })
  }
  b.vel = mul(b.vel, Math.min(1, most / (len(b.vel) || 1)))
  for (const i of [0, 1, 2]) w[i] = clamp(w[i], -spun, spun)
  for (const t of hits) {
    const v = slides(t), along = add(v, t.n, -dot(v, t.n)), slip = len(along)
    // Two that drive slide along each other and do not stick.
    if (slip < 0.05 || !t.sum || t.who?.body.mass) continue
    const d = mul(along, -1 / slip), rub = twists(t.arm, d)
    push(d, Math.min(t.sum * 0.3, slip * light(rub)), rub)
  }
  return lying
}
