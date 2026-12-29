import { clamp, wrap } from '../../../roll/math'
import { turnRide } from '../../places/flips/back'
import { box, type BoxState } from '../../places/flips/box'
import { canvas } from '../../places/flips/canvas'
import { CANVAS, DOWN, edge, F, LIP, LOT, RAMP } from '../../places/flips/plan'
import { bestBoard, type BoardState } from '../../places/flips/scenery'
import { heart, speedOf } from '../../ride/cars'
import { diceOf } from '../../ride/dice'
import { say } from '../../ride/moments'
import { throwOut } from '../../ride/thrown'
import type { Car, Input, State, V3, World } from '../../types'
import { pressed, touchDown } from './boing'
import * as go from './go'
import { landing, has, oddities, twisted } from './bugs'
import { lead, sink, verdict } from './lead'
import { letters, shoot, stepLetters } from './letters'
import { juryEye } from './shoulder'
import { flying, getOut, heading, pushes } from './out'
import { EVENING, NAMED, targetOf, type Evening } from './state'
import { byCannon, follow, setUp, TOP } from './toys'
import { onward, started, watch } from './watch'
import { WISHES } from './wish'

// What happens in a tick: before the engine's own, and after it.

export function begin(s: State, w: World, level: number, was: unknown): Evening {
  const { at, yaw } = w.spots['flips.deck']
  // With W for backwards it stands the other way round.
  Object.assign(s.ride, { at: [143.4, at[1], at[2]], yaw: has(s, 'reverseOnly') ? Math.PI : yaw })
  // Everybody is there already while the title hops.
  for (const a of w.actors) s.cast[a.id] ??= a.begin(diceOf(s.seed, a.id))
  // From the sixth time on he wants something he has wanted before.
  const wish = level < 5 ? WISHES[level]! : WISHES[(s.seed + level) % 5]!
  const kept = was && typeof was === 'object' ? (was as Kept) : null
  const r: Evening = {
    level, round: 0, paused: false, phase: 'title', t: 0, age: 0, left: EVENING.long * 60, total: 0, target: targetOf(level, 0), wish, seen: false, go: null, last: null, best: kept?.best ?? null, show: null,
    press: null, pins: [], downed: 0, late: -1, flips: 0, halves: 0, slid: 0, was: { him: null, v: [0, 0, 0], jump: false, key: false, ground: 0, tick: s.tick }, bucket: 0, scoop: 0, letters: letters(), stand: null, waits: 0, told: 0, idle: 0, rests: 0, over: 0, near: 0, out: 0, look: 0,
    turn: null, shot: 0, sat: 0, hangs: { x: 0, y: 0, z: 0, t: 0 }, seat: null, sinks: [], used: { ...kept?.used }, floor: F,
  }
  setUp(r, s)
  // Nobody has jumped here yet.
  Object.assign(s.cast[bestBoard.id] as BoardState, r.best ?? { name: 'JUST UP', points: 210 })
  return r
}
const dialOf = (s: State): number => (s.cast[box.id] as BoxState | undefined)?.dial ?? 12

/** What he has again in the next playtest. */
export type Kept = Pick<Evening, 'best' | 'used'>
export const keep = (r: Evening): Kept => ({ best: r.best, used: r.used })

/** Any key on the title; P for the pause, and whatever one presses then to go on. */
export function press(r: Evening, key: string, s: State): void {
  if (r.phase === 'title') return wake(r, s)
  if (key === 'p' || key === 'P') r.paused = !r.paused
  else if (key === 'Enter' || key === ' ') r.paused = false
}

/** The first key: the letters come down, and the car tips over the edge, W or no W. */
function wake(r: Evening, s: State): void {
  if (r.phase !== 'title' || r.t < 20) return
  Object.assign(r, { phase: 'play', t: 0 })
  shoot(r.letters)
  ;(s.ride as Car).v = has(s, 'reverseOnly') ? -4 : 4
  say(s, 'title', 2, s.ride.at)
}

/** Ticks without a key after which the canvas sends him on; but not if he has to get up to the moon on it. */
const IDLE = 14 * 60
export const sentOn = (r: Evening): boolean => r.idle > IDLE && (r.wish !== 'moon' || r.seen)
/** The longest it may take until the car stands, in ticks: on ice, or with the wheels off. */
const ROLLS = 8 * 60
/** The car stops by itself. On a slope it rolls: down to where it is flat. */
function brakes(s: State, w: World, c: Car): number {
  if (s.fall || c.air || Math.abs(c.v) < 0.6 || (w.solid.under(c.at[0], c.at[1] + 1, c.at[2])?.n[1] ?? 0) < 0.97) return 0
  return -Math.sign(c.v) * (has(s, 'reverseOnly') ? -1 : 1)
}

/** One does not write on what is written on: as long as the name of a go is in the picture the board has its blind down, and then one sees what is new on it. */
function blind(r: Evening, s: State): void {
  const b = s.cast[bestBoard.id] as BoardState
  const down = r.phase === 'play' && ((!!r.go && go.counts(r.go)) || (!!r.last && s.tick - r.last.tick < NAMED))
  if (!down && b.shut === 1 && r.last && b.lit >= r.last.tick) b.lit = s.tick
  b.shut = clamp((b.shut ?? 0) + (down ? 1 / 12 : -1 / 16))
}

/** Before the engine's tick: what his keys mean, and whether the floor takes the car. */
export function keys(r: Evening, s: State, w: World, key: Input): Input {
  const c = s.ride as Car
  if (r.phase === 'title') return key
  r.idle = pushes(key) ? 0 : r.idle + 1
  key = twisted(s, key)
  if (r.phase !== 'play' || r.over) return { drive: brakes(s, w, c) }
  // The first second it goes by itself.
  if (r.phase === 'play' && !r.round && r.t < 50 && !key.drive) key = { ...key, drive: 1 }
  // Whoever only watches is sent on by the canvas in the end, or he sees nothing else.
  if (sentOn(r) && s.held === canvas.id) return { ...key, drive: 1 }
  if (s.fall || s.rail || s.held) return key
  // Whoever still holds W in the air means it; but not while the car hops round with him, just after it has fetched him.
  if (c.air && s.tick > r.sat - 50) c.held = [0, 0]
  if (key.jump && !r.was.jump && c.air > 8) {
    // Just before it touches, Space is for the bounce and not for the door.
    const low = w.solid.under(c.at[0], c.at[1], c.at[2])
    const room = c.at[1] - (low?.y ?? -50) - 1
    if (room > Math.max(1, -c.vy * 0.16)) {
      getOut(s, c)
      started(r, s)
      go.did(r.go!, 'out', s.tick)
      r.used.out = true
      return key
    }
  }
  // Shot up onto the deck it lands there as if somebody had set it down, its nose to the edge.
  if (r.shot && s.tick - r.shot > 40 && c.vy < 0 && c.at[1] < TOP[1] + 1.2 && Math.abs(c.at[0] - TOP[0]) < 3) {
    r.shot = 0
    const by = wrap((has(s, 'reverseOnly') ? Math.PI : 0) - c.yaw)
    Object.assign(c, { at: [c.at[0], TOP[1] + 0.3, c.at[2]], v: 0, side: 0, vy: 6.5, air: 1, pitch: 0, roll: 0, spin: [0, 0, 0], trick: [0, 0] })
    r.turn = { left: 44, by: by / 44, to: [TOP[0] + 1.6, TOP[2]] }
    say(s, 'trampoline', 3, c.at, 0.7, 'flips.floor')
    return { ...key, drive: 0 }
  }
  r.press = c.bug.hole ? null : touchDown(w, s, c, dialOf(s))
  if (!r.press) return key
  r.press.up = landing(s, c, r.press.hard, r.press.up, r.flips + r.halves > 0)
  const p = r.press
  started(r, s)
  if (p.down !== 'wheels' && p.down !== 'side') go.did(r.go!, p.down, s.tick)
  say(s, 'trampoline', p.hard > 14 ? 3 : 2, c.at, Math.min(1, p.hard / 26), 'flips.floor')
  if ((p.down === 'nose' || p.down === 'roof') && p.hard > 9) {
    r.press = null
    throwOut(s, c, speedOf(c), { at: c.at, n: p.n, hard: p.hard, floor: 'road' })
  } else s.held = 'flips.floor'
  return key
}

/** After the engine's tick. */
export function step(r: Evening, s: State, w: World, key: Input): void {
  if (r.paused) return
  r.age++
  r.t++
  // When the evening is over the canvas gives less than it gets, and lets go of him in the end.
  if (!r.left && r.phase === 'play') (s.cast[box.id] as BoxState).dial = -10
  stepLetters(r.letters, s, r.age, r.t, r.phase === 'play' && !r.round)
  if (r.phase === 'title') {
    // Whoever has held W since before there was a title has pressed something.
    if (pushes(key)) wake(r, s)
    return lead(r, s, w)
  }
  const c = s.ride as Car
  if (r.press) {
    if (pressed(r.press, c)) {
      say(s, 'boing', 2, c.at, r.press.up / 38, 'flips.floor')
      r.press = null
      s.held = null
    }
  }
  if (!s.fall && !s.held) arrows(c)
  blind(r, s)
  follow(r, s, w, key)
  byCannon(r, s)
  round(r, s, w, c)
  if (r.phase === 'play') unhook(r, s, c, key)
  r.rests = !s.fall && !s.held && !s.rail && !r.turn && c.air < 4 && Math.hypot(c.v, c.side) < 1 ? r.rests + 1 : 0
  watch(r, s, w, key)
  oddities(r, s, r.press)
  if (r.phase === 'play') {
    if (r.left > 0) r.left--
    if (r.total >= r.target && r.seen) r.left = Math.min(r.left, EVENING.rest * 60)
    // The sun is on the sea and his last go is over: from now on nothing counts, and when the car stands they come. So nobody is behind the rim by then.
    if (r.over || (!r.left && !r.go)) r.over++
    if (r.over && !r.show && !s.fall && (r.rests > 24 || (r.over > ROLLS && !c.air && edge(c.at[0], c.at[2]) < 0))) Object.assign(r, { phase: 'verdict', t: 0, waits: 0 })
  } else verdict(r, s, w)
  if (r.sinks.length) sink(r, s)
  lead(r, s, w)
  if (s.fall && s.fall.still <= s.tick && s.tick <= s.fall.up) s.fall.eye = juryEye(w, s, r.stand)?.at
  // To where they will be, while they are still on their way.
  const looks = r.phase === 'verdict' ? r.t > 10 : r.phase === 'won' || (!!r.show && !!s.fall && s.tick - s.fall.still > 8)
  r.near += Math.max(-1 / 26, Math.min(1 / 30, Number(looks) - r.near))
  const alone = flying(s)
  if (alone) {
    const [x, , z] = heading(alone), to = Math.atan2(-z, x)
    // Once he has touched the ground it stays as it is: a bounce off the rim turns him round and not us.
    if (!r.out) r.look = to
    else if (alone.him.at[1] > F + 2.6 && Math.abs(wrap(to - r.look)) < 1.6) r.look = wrap(r.look + wrap(to - r.look) * 0.06)
  }
  r.out += Math.max(-1 / 24, Math.min(1 / 26, Number(!!alone || (!!s.fall && s.tick < s.fall.up)) - r.out))
  if (key.drive || key.lean) r.used[alone ? 'sail' : 'go'] = true
  r.was = { him: s.fall ? s.fall.him.at : null, v: speedOf(c), jump: !!key.jump, key: pushes(key), ground: r.was.ground, tick: s.tick }
}

/** The way nearest to `yaw` on which no wall stands before the car. A slope is none. */
const AHEAD = 11
function free(w: World, c: Car, yaw: number): number {
  const wall = (to: number): boolean => {
    const [x, z] = [Math.cos(to), -Math.sin(to)]
    return [-1.5, 1.5].some((k) => {
      const from: V3 = [c.at[0] - z * k, c.at[1] + 1.3, c.at[2] + x * k], hit = w.solid.ray(from, [from[0] + x * AHEAD, from[1], from[2] + z * AHEAD])
      return !!hit && hit.n[1] < 0.6
    })
  }
  return yaw + ([0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2, -2, 2.6, -2.6].find((off) => !wall(yaw + off)) ?? Math.PI)
}

/** He is in his seat again. With the rim or a wall before its nose the car hops round once, to where one can go. */
function round(r: Evening, s: State, w: World, c: Car): void {
  const n = r.turn
  if (n && !s.fall && n.left > 0) {
    n.left--
    turnRide(c, n.by)
    if (n.to) {
      c.at = [c.at[0] + (n.to[0] - c.at[0]) * 0.12, c.at[1], c.at[2] + (n.to[1] - c.at[2]) * 0.12]
      Object.assign(c, { v: 0, side: 0, pitch: 0, roll: 0, spin: [0, 0, 0], ...(n.left ? null : { yaw: has(s, 'reverseOnly') ? Math.PI : 0 }) })
    }
    if (!n.left) r.turn = null
    return
  }
  if (!s.moments.some((m) => m.tick === s.tick && m.kind === 'fetched')) return
  r.sat = s.tick + 110
  const e = edge(c.at[0], c.at[2]), middle = Math.atan2(c.at[2] - LOT.z + 6, LOT.x - 6 - c.at[0])
  const in_ = e > -10 || (e > -30 && Math.abs(wrap(middle - c.yaw)) > 0.9)
  const by = wrap(free(w, c, in_ ? middle : c.yaw) - c.yaw)
  if (!in_ && !by) return
  // The nearer the rim, the further in it hops.
  const fast = 5 + Math.max(0, e + 14) * 0.75
  Object.assign(c, { v: fast * Math.cos(by), side: -fast * Math.sin(by), vy: 5.6, air: 1 })
  r.turn = { left: 34, by: by / 34 }
}

/** Four seconds of pushing and not getting away: he comes down out of the sky, onto the canvas. */
function unhook(r: Evening, s: State, c: Car, key: Input): void {
  const h = r.hangs, [x, y, z] = c.at
  // And whoever has come down beyond the rim does not have to push first. Right behind it, only once he is lower than its lip.
  const e = edge(x, z), out = !s.fall && !s.held && e > LIP + 1 && y < F + (e > 9 ? 5 : 3)
  // Straight up and down on the canvas he gets somewhere too.
  if (!out && (Math.hypot(x - h.x, y - h.y, z - h.z) > 3 || s.fall || s.held || s.rail)) return void Object.assign(h, { x, y, z, t: 0 })
  if (key.drive || key.lean) h.t++
  if (h.t < 240 && !out) return
  Object.assign(c, { at: [CANVAS.x - 2, F + 32, CANVAS.z], yaw: 0, v: 0, side: 0, vy: -3, pitch: 0, roll: 0, spin: [0, 0, 0], air: 20, over: 0 })
  h.t = 0
  say(s, 'sky', 3, c.at)
}

/** The white arrows on the big ramp mean it: whoever comes up it leaves it fast enough for the canvas, W or no W, and never too fast. */
const LEAVES = 15.6, FASTEST = 16.8
function arrows(c: Car): void {
  const [x, , z] = c.at
  // Tail first as well.
  const way = Math.cos(c.yaw), fast = c.v * Math.sign(way)
  if (c.air > 3 || fast < 2 || (fast > LEAVES && fast < FASTEST) || x < DOWN.x1 - 2 || x > RAMP.x1 || Math.abs(z - RAMP.z) > RAMP.half || Math.abs(way) < 0.8) return
  c.v += (LEAVES - fast) * 0.1 * Math.sign(way)
}
