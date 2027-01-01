import type { Fall, State, Tumbler, V3, Wheel, World } from '../types'
import { bodiesNear, type Near } from './bodies'
import { delight } from './body'
import { stepThrown } from './car'
import { roll } from './dice'
import { groundAt, touching } from './ground'
import { stays } from './hang'
import { heaves } from './heave'
import { FACE } from './level'
import { say } from './moments'
import { stopsShowing } from './onward'
import { aside, before, headroom, open, round, walks } from './room'
import { moved, skids, stepSkid } from './skid'
import { lies, rings, splats } from './splat'
import { newWheel } from './state'
import { DRIVE, DT, SEA, clamp, wrap } from './tuning'
import { about, along, between, dot, hubHeight, leaning, mul, spun, times, tipped, toFrame, toQuat, unit, wheelFrame } from './turns'
import { flowAt, waterAt } from './water'
import { caught, flying } from './fling'

// Falling is the show. He and the cheese part: it rolls on alone, leans over in a bend of its own, falls and spins down like
// a coin; he flies, bounces, lies there, sits up, looks at you, runs after it, heaves it up and hops on. A plain fall takes 2.3 seconds, a second one soon after it 1.3, and so does one in which a key is pressed anew.
//
// `him.at` is his middle, 0.6 m above his feet; `thing.at` is the middle of the cheese. `thing.q` has its rolling in it.

/** A tick nobody knows yet. */
export const LATER = 1e9

const T = {
  g: 27,
  /** He falls no faster than this: from very high up there is something to see on the way. */
  most: 27,
  /** However far he fell, he bounces no faster than this. */
  bounce: 7,
  /** The middle of him above his feet, and how thick he is when he tumbles. */
  middle: 0.6,
  /** In the water only his helmet looks out. */
  dips: 0.45,
  round: 0.42,
  /** Seconds he lies there before he sits up, and sits there before he runs: his helmet comes down over his eyes, he pushes it up, and for 0.6 s he looks at you (hero/fall.ts). */
  lies: 0.04,
  sits: 1.04,
  /** Who lets go of the keys and presses one again has seen enough of it: so many ticks, and he is up. */
  hurry: 5,
  /** He runs so fast, or faster, the farther it is: about so many seconds. */
  run: 7.5,
  swim: 4,
  soon: 0.25,
  /** Seconds in which he sets the cheese on its edge, and in which he is on top of it. */
  heave: 0.29,
  hop: 0.22,
  /** The coin: seconds it spins, and how it leans when that begins. */
  coin: 0.78,
  begins: 1.12,
  /** Spinning it slides on the way he flew, and keeps so much of that from one tick to the next: so it is never far from where he comes down. */
  slides: 0.965,
  /** And wanders towards him, so fast at most (m/s), until it is so near: nobody wants to watch him run for long. */
  wanders: 6.5,
  beside: 1.9,
  /** And in which part of that it is out from under a bridge. */
  out: 0.66,
  /** Down a hill it rolls on so many seconds before it leans over. */
  hill: 1.8,
  /** It comes to him by itself when it is this far away, or this much higher or lower. */
  far: 16,
  apart: 3.5,
  /** So far to his right it falls beside him. */
  aside: 2.3,
  /** After so long it is no longer funny: he stops rolling downhill, and the cheese comes to him from wherever it is. */
  late: 3.6,
  /** Nobody waits longer than this. */
  end: 5.3,
}

/** He fell only just now: nobody laughs at the same thing twice in twenty seconds, so this time he is quick about it. */
const AGAIN = { ...T, lies: 0.02, sits: 0.06, coin: 0.36, heave: 0.2, hop: 0.16 }
const SOON = 20
const beat = (f: Fall): typeof T => (f.again ? AGAIN : T)

/** Ticks the cheese spins like a coin before it lies: for whoever makes the noise of it. */
export const spins = (f: Fall): number => Math.round(beat(f).coin / DT)

const at3 = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const turnOf = (yaw: number, lean: number, turn: number): Tumbler['q'] =>
  times(toQuat(leaning(yaw, lean)), about([0, 0, 1], -turn))

export function beginFall(w: World, s: State, kind: Fall['kind']): void {
  const r = s.ride
  if (s.fall || r.kind !== 'wheel') return
  if (s.hang) s.hang = s.held = null
  stopsShowing(s)
  if (s.carry?.saves && !s.carry.saved && (kind === 'tip' || kind === 'bonk')) {
    // The box has it: he is upright again, a little way up.
    s.carry.saved = true
    Object.assign(r, { lean: r.lean * 0.85, leanV: r.lean * -5, v: kind === 'bonk' ? -r.v * 0.35 : r.v * 0.8, side: 0, vy: 6, air: 14, help: 50, trouble: 0, danger: 0, crouch: 0, wait: null })
    return
  }
  const f = wheelFrame(s, r)
  const ahead = along(r.yaw)
  const right: V3 = [Math.sin(r.yaw), 0, Math.cos(r.yaw)]
  const near = bodiesNear(w, s)
  const side = Math.sign(r.lean) || (roll(s) < 0.5 ? -1 : 1)
  const v = r.v
  const go = (f1: number, up: number, r1: number): V3 =>
    [ahead[0] * f1 + right[0] * r1, up, ahead[2] * f1 + right[2] * r1]
  // Its middle as it stands upright has room; where it leans to, and he with it, there may be a wall.
  const stands: V3 = [r.at[0], r.at[1] + r.radius, r.at[2]]
  const top = before(w, near, stands, [r.at[0], r.at[1] + 2 * r.radius + T.middle, r.at[2]])
  const seat = before(w, near, top, at3(f.o, f.y, r.radius + T.middle))
  let him: Tumbler
  let mine = { v: v * 0.8, lean: r.lean, vy: Math.max(r.vy, 0) }
  if (kind === 'bonk') {
    // The cheese stops, he does not; what stopped it stops him too, a moment later.
    him = tumbler(seat, r.yaw, go(v * 0.75, 4.2, side * 0.6), mul(right, -9 * Math.sign(v || 1)))
    mine = { v: -v * 0.4, lean: side * 0.12, vy: 1.5 }
  } else if (kind === 'drop') {
    him = tumbler(seat, r.yaw, go(v * 0.7, 1.5, side * 0.5), mul(right, -2.5))
    mine = { v, lean: r.lean, vy: r.vy }
  } else if (kind === 'squash') {
    him = tumbler(seat, r.yaw, go(v * 0.4, 5.5, side * 1.2), mul(right, -11))
    mine = { v: v * 0.6, lean: r.lean, vy: 4 }
  } else {
    // Over to the side it leans, and on the way he was going.
    him = tumbler(seat, r.yaw, go(v * 0.62, 3.4 + Math.abs(v) * 0.12, side * (1.6 + Math.abs(r.leanV) * 1.1)),
      at3(mul(right, -5 - Math.abs(v) * 0.6), ahead, side * 4))
  }
  const fall: Fall = {
    kind, tick: s.tick, him,
    thing: { at: before(w, near, stands, f.o), q: turnOf(r.yaw, r.lean, r.turn), v: [ahead[0] * mine.v, mine.vy, ahead[2] * mine.v], w: [0, 0, 0] },
    still: LATER, up: LATER, heave: LATER, on: LATER,
    alone: { yaw: r.yaw, lean: mine.lean || side * 0.05, turn: r.turn, v: mine.v, coin: LATER },
    from: { at: r.at, yaw: r.yaw }, wet: false,
    ...(r.fell !== undefined && s.tick - r.fell < SOON / DT ? { again: true } : null),
  }
  s.fall = fall
  // One has seen it stand right under him, however far it leaned (hero/wheel.ts), and there it begins to slide.
  if (kind === 'tip') skids(s, fall, r, before(w, near, stands, [r.at[0], f.o[1], r.at[2]]), [ahead[0] * v + right[0] * r.side, 0, ahead[2] * v + right[2] * r.side])
  if (r.body) Object.assign(r.body, { dent: 0, dentV: 0, flat: 0, back: 0, backV: 0, snaps: 0 })
  Object.assign(r, { v: 0, side: 0, vy: 0, crouch: 0, wait: null, trouble: 0, danger: 0, air: 0, lean: 0, leanV: 0, help: 0, fell: s.tick, flow: undefined, twirl: undefined, twirls: undefined, deep: undefined, stood: undefined })
  say(s, 'fall', kind === 'tip' ? 2 : 3, f.o, clamp(Math.abs(v) / 10), kind)
}

const tumbler = (at: V3, yaw: number, v: V3, w: V3): Tumbler => ({ at, q: toQuat(leaning(yaw, 0)), v, w })

export function stepFall(w: World, s: State, near: readonly Near[]): void {
  const f = s.fall!
  const r = s.ride
  if (r.kind === 'car') return stepThrown(w, s, r, s.input, near)
  // Where the eye waits for him (level.ts) he stands in the air for a moment, his face to it, and only then tumbles on: for him no time goes by. His wheel does not wait.
  const waits = !!w.map.level && (f.kind === 'tip' || f.kind === 'bonk') && !f.again && !f.hit && !f.wet && f.still === LATER && (f.face ?? 0) < FACE.stays && s.tick - f.tick >= FACE.from
  if (waits) f.face = (f.face ?? 0) + 1
  const t = (s.tick - f.tick) * DT
  moved(s, f)
  hurries(s, f)
  if (f.shot) return flying(s, r, f)
  if (f.caught && s.tick < f.up) return caught(s, r, f)
  // Off a cliff he hangs there first, and looks at you. By his paws he has done that already.
  const hangs = f.kind === 'drop' && t < 0.3 && !f.slipped
  if (s.tick < f.up) {
    if (waits) f.him = { ...f.him, at: before(w, near, f.him.at, at3(f.him.at, f.him.v, DT * FACE.drifts)) }
    else if (!hangs) tumble(w, s, near, f)
  } else run(w, s, near, f)
  rings(s, f)
  if (t > 0.35 && s.tick < f.up && !f.wet) beside(w, near, f)
  if (f.wet && s.tick >= f.up) under(f)
  else if (s.tick >= f.heave) heaves(w, s, near, r, f, beat(f))
  else if (!f.slipped || !stays(s, f, r.radius)) rollAlone(w, s, near, r, f)
  // Those that roll on alone first go down like that too, from where they are.
  if (!f.show && !f.wet && !f.came && f.alone.coin === s.tick) skids(s, f, r, f.thing.at, f.thing.v)
  stepSkid(w, s, near, r, f)
  r.at = [f.him.at[0], f.him.at[1] - T.middle, f.him.at[2]]
  if (s.tick >= f.on) return backOn(w, s, near, r, f)
  if (t > T.end && f.on === LATER) f.still = f.up = f.heave = s.tick, (f.on = s.tick + Math.round((beat(f).heave + beat(f).hop) / DT))
}

// ---- he

function tumble(w: World, s: State, near: readonly Near[], f: Fall): void {
  const m = f.him
  if (f.still !== LATER) {
    if (f.hit && f.hit.how !== 'puff') return
    // He lies as he fell, and then sits up, his face to the cheese.
    if (!f.wet && s.tick < f.still + beat(f).lies / DT) return
    const to = f.thing.at
    f.him = { ...m, q: between(m.q, toQuat(leaning(Math.atan2(m.at[2] - to[2], to[0] - m.at[0]), 0)), 0.2), v: [0, 0, 0], w: [0, 0, 0] }
    return
  }
  let v: V3 = [m.v[0], Math.max(m.v[1] - T.g * DT, -T.most), m.v[2]]
  let at = before(w, near, m.at, at3(m.at, v, DT))
  let spin = m.w
  const water = waterAt(w, at[0], at[2], at[1])
  const ground = groundAt(w, near, at[0], m.at[1] + 0.2, at[2])
  if (water !== null && at[1] < water && (!ground || ground.y < water - 0.7)) {
    if (!f.wet) say(s, 'splash', 2, [at[0], water, at[2]], clamp(-v[1] / 14))
    f.wet = true
    const flow = flowAt(w, at[0], at[2])
    v = [v[0] * 0.94 + flow[0] * 0.06, v[1] * 0.86 + (water - T.dips - at[1]) * T.g * 2.6 * DT, v[2] * 0.94 + flow[1] * 0.06]
    spin = mul(spin, 0.9)
    if (Math.abs(v[1]) < 1.2 && Math.abs(at[1] - water + T.dips) < 0.4) rests(s, f)
  }
  for (const c of touching(w, near, at, T.round)) {
    const into = -dot(v, c.n)
    at = before(w, near, at, at3(at, c.n, c.deep))
    if (into <= 0) continue
    const soft = f.kind === 'squash' || f.kind === 'drop' ? 0.42 : 0.29
    if (!f.hit && !f.wet && into > 2.5 && c.n[1] > 0.55 && splats(w, s, f, c, into)) return
    if (into > 2.5) say(s, 'land', into > 12 ? 3 : 1, at, clamp(into / 16), 'him')
    // It throws him back a little, and the ground turns him as he slides.
    v = at3(v, c.n, into + (into > 2 ? Math.min(T.bounce, into * soft) : 0))
    const flat = at3(v, c.n, -dot(v, c.n))
    const late = s.tick - f.tick > T.late / DT
    v = at3(v, flat, late ? -0.5 : -0.28)
    const turn: V3 = [(c.n[1] * flat[2] - c.n[2] * flat[1]) / T.round, (c.n[2] * flat[0] - c.n[0] * flat[2]) / T.round,
      (c.n[0] * flat[1] - c.n[1] * flat[0]) / T.round]
    spin = at3(mul(spin, 0.55), turn, 0.45)
    if (c.n[1] > 0.6 && Math.hypot(...v) < (late || f.again ? 6 : 3.4) && s.tick - f.tick > 20) rests(s, f)
    break
  }
  // On something that gives, a canvas, he lies a little above it and touches nothing.
  if (f.still === LATER && ground && at[1] - ground.y < 0.8 && Math.hypot(...v) < 1.5 && s.tick - f.tick > 30) rests(s, f)
  // A long way down he lies on his back, and one sees his face.
  const turn = lies(w, f, at, v)
  f.him = { at, q: turn ? between(spun(m.q, spin, DT), turn, 0.11) : spun(m.q, spin, DT), v, w: turn ? mul(spin, 0.93) : spin }
}

function rests(s: State, f: Fall): void {
  f.still = s.tick
  if (f.wet) {
    // Nothing but a yellow helmet for a while; then it comes up under him, and blows up its ring.
    f.up = s.tick + Math.round(SEA.under / DT)
    f.heave = f.up
    f.on = f.up + Math.round((beat(f).hop + 0.12) / DT)
    return
  }
  f.up = s.tick + Math.round((beat(f).lies + beat(f).sits) / DT)
}

/** A key, pressed anew while he sits there. */
function hurries(s: State, f: Fall): void {
  if (s.tick >= f.up - T.hurry || f.still > s.tick || f.wet || (f.hit && f.hit.how !== 'puff')) return
  const { drive, lean, jump } = s.input
  if (!drive && !lean && !jump) f.eased = true
  else if (f.eased) f.up = s.tick + T.hurry
}

/** He has his paws on it, as soon as it has nearly spun down. */
function takes(s: State, f: Fall): void {
  f.heave = Math.max(s.tick, f.alone.coin + Math.round((beat(f).coin * 0.7) / DT))
  f.on = f.heave + Math.round((beat(f).heave + beat(f).hop) / DT)
}

/** Near enough to lay his paws on it, and not only above or below it. */
const within = (him: V3, it: V3): boolean => Math.hypot(it[0] - him[0], it[2] - him[2]) < 1.35 && Math.abs(it[1] - him[1]) < 0.9

/** On his feet, to where it lies, or to where it is going to. */
function run(w: World, s: State, near: readonly Near[], f: Fall): void {
  const m = f.him
  const to = f.thing.at
  const [dx, dz] = [to[0] - m.at[0], to[2] - m.at[2]]
  // It may be on its way down to him, right over his head: then he waits for it.
  const far = Math.hypot(dx, dz) || 1
  if (f.heave !== LATER) {
    // Out of the water it comes up under him. On land heave.ts moves the two of them.
    if (f.wet) f.him = { at: [m.at[0], m.at[1] + 2.6 * DT, m.at[2]], q: between(m.q, toQuat(leaning(f.from.yaw, 0)), 0.2), v: [0, 0, 0], w: [0, 0, 0] }
    return
  }
  const lies = f.alone.coin !== LATER && s.tick > f.alone.coin + (beat(f).coin * 0.55) / DT
  if (within(m.at, to)) {
    f.him = { ...m, v: [0, 0, 0], q: toQuat(leaning(Math.atan2(-dz, dx), 0)), w: [0, 0, 0] }
    if (lies) takes(s, f)
    return
  }
  const speed = Math.max(f.wet ? T.swim : T.run, far / T.soon)
  const v: V3 = [(dx / far) * speed, 0, (dz / far) * speed]
  const next = at3(m.at, v, DT)
  const water = waterAt(w, next[0], next[2], next[1])
  const ground = groundAt(w, near, next[0], m.at[1] + 0.4, next[2])
  const floor = Math.max(ground?.y ?? m.at[1] - T.middle, water === null ? -Infinity : water - 0.7)
  // Up a step before he is on it, and down one when he is past it.
  const y = m.at[1] + clamp(floor + T.middle - m.at[1], -9 * DT, 9 * DT)
  const on = round(w, near, m.at, [next[0], Math.max(y, m.at[1]), next[2]])
  const at = y < on[1] ? before(w, near, on, [on[0], y, on[2]]) : on
  f.him = { at, q: toQuat(leaning(Math.atan2(-dz, dx), 0)), v, w: [0, 0, 0] }
}

/** It lies on him, or in him: it shoves him out to the side he is on, if there is room. */
function beside(w: World, near: readonly Near[], f: Fall): void {
  const [him, it] = [f.him.at, f.thing.at]
  const [dx, dz] = [him[0] - it[0], him[2] - it[2]]
  const far = Math.hypot(dx, dz)
  if (far > 1.4 || Math.abs(him[1] - it[1]) > 1.2) return
  const a = f.from.yaw
  const [x, z] = far > 0.05 ? [dx / far, dz / far] : [-Math.cos(a), Math.sin(a)]
  const by = (1.4 - far) * 0.16
  const at: V3 = [him[0] + x * by, him[1], him[2] + z * by]
  if (touching(w, near, at, T.round * 0.8).some((c) => Math.abs(c.n[1]) < 0.5)) f.thing = { ...f.thing, at: before(w, near, it, [it[0] - x * by, it[1], it[2] - z * by]) }
  else f.him = { ...f.him, at }
}

// ---- it

/** In the water it is there at once, right under his feet. */
function under(f: Fall): void {
  const a = f.alone
  const it = f.thing.at
  const to = f.him.at
  a.lean *= 0.8
  a.yaw = f.from.yaw
  f.thing = { at: [it[0] + (to[0] - it[0]) * 0.25, it[1] + (to[1] - 1.6 - it[1]) * 0.25, it[2] + (to[2] - it[2]) * 0.25], q: turnOf(a.yaw, a.lean, a.turn), v: [0, 0, 0], w: [0, 0, 0] }
}

function rollAlone(w: World, s: State, near: readonly Near[], r: Wheel, f: Fall): void {
  const a = f.alone
  const it = f.thing
  if (a.coin === LATER) {
    const vy = Math.max(it.v[1] - T.g * DT, -T.most)
    const ahead = along(a.yaw)
    const low = hubHeight(a.lean) * r.radius
    const [ox, oz] = f.slipped ? [f.slipped.out[0] * f.slipped.by * DT, f.slipped.out[1] * f.slipped.by * DT] : beneath(f, a)
    let at = before(w, near, it.at, [it.at[0] + ahead[0] * a.v * DT + ox, it.at[1] + vy * DT, it.at[2] + ahead[2] * a.v * DT + oz])
    const water = waterAt(w, at[0], at[2], at[1])
    const ground = groundAt(w, near, at[0], it.at[1] - low * 0.5 + 0.1, at[2])
    const floor = Math.max(ground?.y ?? -Infinity, water === null ? -Infinity : water - 0.55)
    let down = false
    let up = vy
    // One that was on the ground stays on it downhill too: else it would hop down in little steps and hardly ever lean.
    const holds = it.v[1] === 0 && at[1] - low - floor < Math.abs(a.v) * DT * 0.7
    if (at[1] - low <= floor || holds) {
      down = true
      at = [at[0], floor + low, at[2]]
      up = vy < -4 ? -vy * 0.32 : 0
      if (vy < -3) say(s, 'land', 1, at, clamp(-vy / 14), 'cheese')
    }
    // Something in its way throws it back.
    const wall = aside(w, near, at, it.q, r.radius)
    at = wall.at
    if (wall.n && (ahead[0] * wall.n[0] + ahead[2] * wall.n[2]) * a.v < 0) a.v *= -0.4
    a.turn += (a.v / r.radius) * DT
    if (down) {
      const slope = ground ? -(ground.n[0] * ahead[0] + ground.n[2] * ahead[2]) / ground.n[1] : 0
      const hill = slope * a.v < 0 && Math.abs(slope) > 0.07 && s.tick - f.tick < T.hill / DT
      a.v -= slope * 9 * DT + Math.sign(a.v) * Math.min(Math.abs(a.v), 2.2 * DT)
      // It leans over in a bend of its own, later when it runs downhill.
      const way = Math.sign(a.lean) || 1
      a.lean += way * (0.5 + 3.4 * Math.abs(a.lean)) * DT * (hill ? 0.25 : 1.25)
      a.yaw = wrap(a.yaw - ((Math.tan(clamp(a.lean, -0.9, 0.9)) * 9) / Math.max(2.5, Math.abs(a.v))) * Math.sign(a.v || 1) * DT)
      if (Math.abs(a.lean) > T.begins) {
        a.coin = s.tick
        a.to = headroom(w, near, at, r.radius)
        say(s, 'coin', 1, at, clamp(Math.abs(a.v) / 6 + 0.4))
      }
    }
    f.thing = { at, q: turnOf(a.yaw, a.lean, a.turn), v: [ahead[0] * a.v, up, ahead[2] * a.v], w: [0, 0, 0] }
  } else coin(w, s, near, r, f)
  comes(w, s, near, r, f)
}

/** A long way down it falls beside him and not under him, and they come down near each other. */
function beneath(f: Fall, a: Fall['alone']): [number, number] {
  if (f.kind !== 'drop' || f.him.v[1] > -9 || f.still !== LATER) return [0, 0]
  a.v *= 0.965
  const [x, z] = [Math.sin(f.from.yaw), Math.cos(f.from.yaw)]
  const off = (f.thing.at[0] - f.him.at[0]) * x + (f.thing.at[2] - f.him.at[2]) * z
  const by = clamp((T.aside - off) * 3, 0, 2.4) * DT
  return [x * by, z * by]
}

/** It has fallen: the edge it stands on runs round and round, faster the flatter it lies. */
function coin(w: World, s: State, near: readonly Near[], r: Wheel, f: Fall): void {
  const a = f.alone
  const u = clamp(((s.tick - a.coin) * DT) / beat(f).coin)
  const way = Math.sign(a.lean)
  const flat = (Math.PI / 2 - T.begins) * Math.max(0, 1 - u) ** 0.7
  const round = 7 + 26 * u * u
  a.lean = way * (Math.PI / 2 - flat)
  if (u < 1) {
    a.yaw = wrap(a.yaw - way * round * DT)
    a.turn -= round * Math.cos(flat) * DT * 0.93
  }
  a.v *= T.slides
  const it = f.thing
  // Under something low it dances out from there: he could not stand on it.
  const left = beat(f).coin * T.out - (s.tick - a.coin) * DT
  const [dx, dz] = a.to && left > 0 ? [((a.to[0] - it.at[0]) / left) * DT, ((a.to[2] - it.at[2]) / left) * DT] : [0, 0]
  const ahead = along(f.from.yaw)
  const [hx, hz] = [f.him.at[0] - it.at[0], f.him.at[2] - it.at[2]]
  const off = Math.hypot(hx, hz)
  const near_ = f.wet || off > T.far ? 0 : (T.wanders * clamp((off - T.beside) / 1.5) * Math.sin(Math.PI * clamp(u * 1.1)) * DT) / (off || 1)
  // Flat it needs more room than on its edge.
  const [x, , z] = aside(w, near, before(w, near, it.at, [it.at[0] + ahead[0] * a.v * DT + dx + hx * near_, it.at[1], it.at[2] + ahead[2] * a.v * DT + dz + hz * near_]), it.q, r.radius).at
  const ground = groundAt(w, near, x, it.at[1] + 0.3, z)
  const water = waterAt(w, x, z, it.at[1])
  const afloat = water !== null && (!ground || water - 0.2 > ground.y)
  const floor = afloat ? water - 0.35 + 0.05 * Math.sin(s.tick * 0.09) : (ground?.y ?? it.at[1] - 1)
  const h = hubHeight(a.lean) * r.radius
  const y = it.at[1] + clamp(floor + h - it.at[1], -14 * DT, 14 * DT)
  // Flat on the ground, however that lies.
  const q = turnOf(a.yaw, a.lean, a.turn)
  const lie = ground && !afloat ? times(tipped(unit([ground.n[0] * u, 1 - u + ground.n[1] * u, ground.n[2] * u])), q) : q
  f.thing = { at: [x, y, z], q: lie, v: [0, 0, 0], w: [0, 0, 0] }
}

/** Where he cannot get to it, it comes to him: out of the sky, beside him, as soon as he lies still. */
function comes(w: World, s: State, near: readonly Near[], r: Wheel, f: Fall): void {
  if (s.tick < f.still || f.heave !== LATER || f.wet || (s.tick - f.still) % 10) return
  const [him, it] = [f.him.at, f.thing.at]
  if (within(him, it)) return
  const lies = f.alone.coin !== LATER
  const far = Math.hypot(it[0] - him[0], it[2] - him[2])
  // It has come already. If it lies where he does not get to it all the same, he reaches over.
  if (f.came && !(lies && s.tick > f.up + 60)) return
  // Where it lies on something, or under it, he may stand right there and not have it.
  const there = far < (s.tick - f.tick > T.late / DT ? 4 : T.far) && Math.abs(it[1] - him[1]) < T.apart && walks(w, near, him, it, T.middle)
  if (there && (!lies || Math.abs(there[1] - it[1]) < 1)) return
  if (f.came) return takes(s, f)
  f.came = true
  let to: V3 = him
  for (let k = 0; k < 8 && to === him; k++) {
    const a = f.from.yaw - Math.PI / 2 + ((k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI) / 4
    // As high as the ground is there: on a slope that is not where he is.
    to = walks(w, near, him, [him[0] + Math.cos(a) * 2, him[1], him[2] - Math.sin(a) * 2], T.middle) ?? him
  }
  // Under a roof it comes from there.
  f.thing = { ...f.thing, at: before(w, near, [to[0], to[1] + r.radius, to[2]], [to[0], to[1] + 9, to[2]]), v: [0, -6, 0] }
  f.alone = { ...f.alone, v: 0, lean: Math.sign(f.alone.lean) || 1, coin: LATER }
}

function backOn(w: World, s: State, near: readonly Near[], r: Wheel, f: Fall): void {
  const c = f.wet ? f.him.at : f.thing.at
  const ground = groundAt(w, near, c[0], c[1] + 0.5, c[2])
  const water = waterAt(w, c[0], c[2], c[1])
  const deep = water !== null && water - (ground?.y ?? -99) > 0.8
  const y = Math.max(ground?.y ?? c[1] - 1, water === null ? -Infinity : water - 1.05)
  // In the water he faces the cliff he was swimming at: with the ring round him he gets up it, and turned aside he would swim along it for ever.
  Object.assign(r, newWheel({ at: [c[0], y, c[2]], yaw: f.lift?.to ?? (deep ? f.from.yaw : open(w, [c[0], y, c[2]], f.from.yaw)) }),
    { help: 70, turn: f.lift?.turn ?? 1.2, radius: r.radius, whole: r.whole, wet: deep ? 0.8 : 0, ring: deep ? 0.01 : undefined })
  s.fall = null
  // From so high somebody must have seen it.
  if (f.hit && f.hit.how !== 'puff') delight(r, 0.15)
  // Whoever holds W has given it a shove before he jumped on; not towards an edge.
  if (!deep && s.input.drive > 0 && goesOn(w, r)) Object.assign(r, { v: 3 * s.input.drive, eager: DRIVE.soon })
  say(s, 'up', 1, r.at)
  if (deep) say(s, 'ring', 3, r.at)
}

/** Is there ground before him for a while, about as high as he is? */
const goesOn = (w: World, { at, yaw }: State['ride']): boolean => [3, 6, 10, 14].every((d) => {
  const y = w.solid.under(at[0] + Math.cos(yaw) * d, at[1] + 1 + d * 0.3, at[2] - Math.sin(yaw) * d)?.y
  return y !== undefined && y > at[1] - 0.6 - d * 0.3
})

/** For a camera: where he is, whatever has become of him. */
export const heart = (s: State): V3 => (s.fall ? s.fall.him.at : s.ride.kind === 'wheel'
  ? toFrame([0, 0, 0, 1], wheelFrame(s, s.ride).o).o : s.ride.at)
