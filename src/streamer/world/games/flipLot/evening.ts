import { dice, unit } from '../../../deadwatch/ending/mesh'
import type { Car, Input, State, V3, World } from '../../types'
import { TAU, wrap } from '../../../roll/math'
import { givesAt, canvas, type CanvasState } from '../../places/flips/canvas'
import { turnRide } from '../../places/flips/back'
import { DOWN, edge, F, LOT, PINS, RAMP } from '../../places/flips/plan'
import { BIGPIN, standPins } from '../../places/flips/toys'
import { diceOf } from '../../ride/dice'
import { frameOf, heart, speedOf } from '../../ride/cars'
import { say } from '../../ride/moments'
import { throwOut } from '../../ride/thrown'
import { downSide, pressed, touchDown, type Press } from './boing'
import * as go from './go'
import type { Did, Go } from './go'
import { clear, juryOf, type Jury } from './jury'
import { letters, shoot, stepLetters, type Letter } from './letters'
import { arms, backIn, flying, getOut, heading, pushes, waits } from './out'
import { BACK } from './sun'
import { granted, WISHES, type Wish } from './wish'

// An evening: from the first tip over the edge until the sun is on the sea. Then the jury comes down to his nose. Three tens,
// and it is won: the first always gives 10, the second when the evening's points have reached what he asks for, the third
// when he has seen what he wants to see.

const DT = 1 / 60
export const EVENING = {
  /** Seconds of it; and how much is left at most once everything the jury wants has happened. */
  long: 120, rest: 12,
  /** What the second wants, by level, and then so much more each. After an evening that is not enough he asks for less. */
  points: [10000, 14000, 18000, 22000, 26000], more: 4000, most: 42000, less: 0.75,
  /** Points for each of the second's marks for one go. */
  mark: 500,
}
/** Ticks of the show of three paddles: until the first, from one to the next, and how long they stay. */
export const SHOW = { first: 24, next: 9, up: 96 }

export interface Marks {
  tick: number
  marks: [number, number, number]
  /** The go had what the third wishes for: he shows nothing and writes something down. */
  got: boolean
}
export interface Last { name: string; points: number; times: number; tick: number; got: boolean }
export interface Evening {
  level: number
  /** Evenings in this playtest that were not enough. */
  round: number
  phase: 'title' | 'play' | 'verdict' | 'won' | 'back'
  /** Ticks in this phase, and all of them. */
  t: number
  age: number
  /** Ticks until the sun is on the sea. */
  left: number
  total: number
  target: number
  wish: Wish
  seen: boolean
  go: Go | null
  last: Last | null
  best: { name: string; points: number } | null
  show: Marks | null
  /** The number of the BOUNCE box. */
  dial: number
  press: Press | null
  /** Which pins lie there, by their number in the map, how many of them fell in this go, and when the last one did. */
  pins: number[]
  downed: number
  fell: number
  /** Whole turns and half spins of this flight that have been counted. */
  flips: number
  halves: number
  /** Metres on his belly, and where he was a tick ago. */
  slid: number
  was: { him: V3 | null; v: V3; jump: boolean; key: boolean; ground: number; tick: number }
  bucket: number | null
  letters: Letter[]
  /** The eye has gone over to the jury: 0 to 1. */
  near: number
  /** The eye has gone after him alone: 0 to 1, and which way it looks. */
  out: number
  look: number
  /** The car hops round: ticks left, and how far in each. */
  turn: { left: number; by: number } | null
  /** Until this tick no pin throws him out: he has only just sat down. */
  sat: number
  /** Pins that go down into the floor. */
  sinks: number[]
  /** Where the car stood when everybody began to bounce. */
  floor: number
}

const spin = (list: readonly number[], n: number): number => list[Math.min(n, list.length - 1)]!
export const targetOf = (level: number, round: number): number => {
  const whole = Math.min(EVENING.most, spin(EVENING.points, level) + Math.max(0, level - 4) * EVENING.more)
  return Math.round((whole * EVENING.less ** round) / 100) * 100
}

export function begin(s: State, w: World, level: number, kept: unknown): Evening {
  const { at, yaw } = w.spots['flips.deck']
  Object.assign(s.ride, { at: [143.4, at[1], at[2]], yaw })
  // Everybody is there already while the title hops.
  for (const a of w.actors) s.cast[a.id] ??= a.begin(diceOf(s.seed, a.id))
  // From the sixth time on he wants something he has wanted before.
  const wish = level < 5 ? WISHES[level]! : WISHES[(s.seed + level) % 5]!
  const best = kept && typeof kept === 'object' && 'points' in kept ? (kept as Evening['best']) : null
  return {
    level, round: 0, phase: 'title', t: 0, age: 0, left: EVENING.long * 60, total: 0, target: targetOf(level, 0), wish, seen: false, go: null, last: null, best, show: null,
    dial: level === 3 ? 20 : 12, press: null, pins: [], downed: 0, fell: 0, flips: 0, halves: 0, slid: 0, was: { him: null, v: [0, 0, 0], jump: false, key: false, ground: 0, tick: s.tick }, bucket: level === 0 ? null : 0, letters: letters(), near: 0, out: 0, look: 0, turn: null, sat: 0, sinks: [], floor: F,
  }
}

/** The first key: the letters go, and the car tips over the edge, W or no W. */
export function wake(r: Evening, s: State): void {
  if (r.phase !== 'title' || r.t < 20) return
  Object.assign(r, { phase: 'play', t: 0 })
  shoot(r.letters)
  ;(s.ride as Car).v = 4
  say(s, 'title', 2, s.ride.at)
}

/** Before the engine's tick: what his keys mean, and whether the floor takes the car. */
export function keys(r: Evening, s: State, w: World, key: Input): Input {
  const c = s.ride as Car
  if (r.phase !== 'play') return { drive: !s.fall && Math.abs(c.v) > 0.6 && !c.air ? -Math.sign(c.v) : 0 }
  // The first second it goes by itself.
  if (r.phase === 'play' && !r.round && r.t < 50 && !key.drive) key = { ...key, drive: 1 }
  if (s.fall || s.rail || s.held) return key
  // Whoever still holds W in the air means it.
  if (c.air) c.held = [0, 0]
  if (key.jump && !r.was.jump && c.air > 8) {
    // Just before it touches, Space is for the bounce and not for the door.
    const low = w.solid.under(c.at[0], c.at[1], c.at[2])
    const room = c.at[1] - (low?.y ?? -50) - 1
    if (room > Math.max(1, -c.vy * 0.16)) {
      getOut(s, c)
      started(r, s)
      go.did(r.go!, 'out', s.tick)
      return key
    }
  }
  r.press = touchDown(w, s, c, r.dial)
  if (!r.press) return key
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
  r.age++
  r.t++
  const lit = s.cast[canvas.id] as CanvasState | undefined
  // When the evening is over it lets go of him in the end.
  if (lit) lit.gives = givesAt(r.dial).canvas * (r.left ? 1 : 0.7)
  stepLetters(r.letters, s, r.age, r.t, r.phase === 'play' && !r.round)
  if (r.phase === 'title') return lead(r, s)
  const c = s.ride as Car
  if (r.press) {
    if (pressed(r.press, c)) {
      say(s, 'boing', 2, c.at, r.press.up / 38, 'flips.floor')
      r.press = null
      s.held = null
    }
  }
  if (!s.fall && !s.held) arrows(c)
  round(r, s, c)
  watch(r, s, w, key)
  if (r.phase === 'play') {
    if (r.left > 0) r.left--
    if (r.total >= r.target && r.seen) r.left = Math.min(r.left, EVENING.rest * 60)
    if (!r.left && !r.go && !r.show && !s.fall) Object.assign(r, { phase: 'verdict', t: 0 })
  } else verdict(r, s, w)
  if (r.sinks.length) sink(r, s)
  else pinsUp(r, s, w)
  lead(r, s)
  const looks = r.phase === 'verdict' || r.phase === 'back' ? r.t > 10 && !(r.phase === 'back' && r.t > BACK - 20) : r.phase === 'won' || (!!r.show && !!s.fall && s.tick - r.show.tick > 8)
  r.near += Math.max(-1 / 26, Math.min(1 / 30, Number(looks) - r.near))
  const alone = flying(s)
  if (alone) {
    const [x, , z] = heading(alone), to = Math.atan2(-z, x)
    // Once he has touched the ground it stays as it is: a bounce off the rim turns him round and not us.
    if (!r.out) r.look = to
    else if (alone.him.at[1] > F + 2.6 && Math.abs(wrap(to - r.look)) < 1.6) r.look = wrap(r.look + wrap(to - r.look) * 0.06)
  }
  r.out += Math.max(-1 / 24, Math.min(1 / 26, Number(!!alone || (!!s.fall && s.tick < s.fall.up)) - r.out))
  r.was = { him: s.fall ? s.fall.him.at : null, v: speedOf(c), jump: !!key.jump, key: pushes(key), ground: r.was.ground, tick: s.tick }
}

/** With W the canvas sends one on, fast enough for the pins. */
function onward(c: Car): void {
  const fast = Math.hypot(c.v, c.side)
  if (fast < 2 || fast > ON) return
  c.v *= ON / fast
  c.side *= ON / fast
}
const ON = 12.4

/** He is in his seat again. With the rim before its nose the car hops round once, to where one can go. */
function round(r: Evening, s: State, c: Car): void {
  const n = r.turn
  if (n && !s.fall && n.left > 0) {
    n.left--
    turnRide(c, n.by)
    if (!n.left) r.turn = null
    return
  }
  if (!s.moments.some((m) => m.tick === s.tick && m.kind === 'fetched')) return
  r.sat = s.tick + 110
  const e = edge(c.at[0], c.at[2])
  if (e < -30) return
  const [dx, dz] = [LOT.x - 6 - c.at[0], LOT.z - 6 - c.at[2]]
  const to = Math.atan2(-dz, dx), by = wrap(to - c.yaw)
  if (Math.abs(by) < 0.9 && e < -10) return
  // The nearer the rim, the further in it hops.
  const fast = 5 + Math.max(0, e + 14) * 0.75
  Object.assign(c, { v: fast * Math.cos(by), side: -fast * Math.sin(by), vy: 5.6, air: 1 })
  r.turn = { left: 34, by: by / 34 }
}

/** The white arrows on the big ramp mean it: whoever comes up it leaves it fast enough for the canvas, W or no W. */
const LEAVES = 15.6
function arrows(c: Car): void {
  const [x, , z] = c.at
  if (c.air > 3 || c.v < 2 || c.v > LEAVES || x < DOWN.x1 - 2 || x > RAMP.x1 || Math.abs(z - RAMP.z) > RAMP.half || Math.cos(c.yaw) < 0.8) return
  c.v += (LEAVES - c.v) * 0.1
}

function started(r: Evening, s: State): void {
  if (r.go) return
  r.go = go.begin(s.tick)
  Object.assign(r, { flips: 0, halves: 0, slid: 0, downed: 0, show: null })
  s.moments.push({ tick: s.tick, kind: 'go', weight: 1, at: s.ride.at, power: 0 })
}

/** Everything that happens in a go becomes a word and points. */
function watch(r: Evening, s: State, w: World, key: Input): void {
  const c = s.ride as Car
  const fall = flying(s)
  if (!r.go && r.phase === 'play' && (s.fall ? fall : c.air > 14 || s.rail || s.held)) started(r, s)
  const g = r.go
  if (g) {
    const did = (what: Did) => go.did(g, what, s.tick)
    for (const m of s.moments) if (m.tick === s.tick) {
      if (m.kind === 'boing' && m.what === canvas.id && key.drive && key.drive > 0) onward(c)
      if (m.kind === 'trampoline' && m.what === canvas.id) {
        const down = downSide(frameOf(c), [0, 1, 0])
        if (down !== 'wheels' && down !== 'side') did(down)
        did('boing')
      } else if (m.kind === 'trampoline' && m.what === 'him') did('boing')
      else if (m.kind === 'bang') did('cannon')
      else if (m.kind === 'off' && m.what === 'flips.loop') did('loop')
    }
    turns(r, g, c, s)
    // A pin is down when it lies.
    for (const l of s.loose) if (w.loose[l.i].kind === BIGPIN && !r.pins.includes(l.i) && 1 - 2 * (l.q[0] ** 2 + l.q[2] ** 2) < 0.75) {
      r.pins.push(l.i)
      r.fell = s.tick
      did('pin')
      if (++r.downed === 10) did('strike')
    }
    if (!s.fall) crash(r, s, w, c, did)
    const at = s.fall ? s.fall.him.at : heart(c)
    g.high = Math.max(g.high, at[1] - F - 1.4)
    if (!g.words.length && c.air > 90) did('up')
  }
  if (s.fall) {
    if (fall) {
      arms(w, s, fall, key)
      if (g) alone(r, s, g, fall)
      backOver(s, fall)
      if (g && backIn(s, fall, c)) go.did(g, 'car', s.tick)
    } else if (s.tick < s.fall.up || s.fall.still === s.tick) {
      s.act = null
      // The first time one has to see them.
      waits(s, s.fall, key, r.was.key, !r.total && !r.round)
    }
  }
  const rolls = !s.fall && !s.held && !s.rail && c.air < 4
  r.was.ground = rolls ? r.was.ground + 1 : 0
  if (g && ((s.fall && s.fall.still <= s.tick) || r.was.ground > 60)) over(r, s, g)
}

/** Flips and spins, as soon as they are round. */
function turns(r: Evening, g: Go, c: Car, s: State): void {
  if (s.fall) return
  const [flip, twirl] = c.trick
  const [n, h] = [Math.floor((Math.abs(flip) + 0.7) / TAU), Math.floor((Math.abs(twirl) + 0.5) / (TAU / 2))]
  if (n > r.flips) go.did(g, flip > 0 ? 'back' : 'front', s.tick)
  if (h > r.halves) go.did(g, h > 1 ? 'around' : 'behind', s.tick)
  r.flips = n
  r.halves = h
}

/** Into the pins at speed: they fly, and he flies out. */
function crash(r: Evening, s: State, w: World, c: Car, did: (what: Did) => void): void {
  const fast = Math.hypot(...r.was.v)
  // Who has only just sat down stays in his seat.
  if (fast < 9.5 || s.held || s.tick < r.sat) return
  const h = heart(c)
  const hit = s.loose.some((l) => w.loose[l.i].kind === BIGPIN && !r.pins.includes(l.i) && l.quiet === 0 && Math.hypot(l.at[0] - h[0], l.at[2] - h[2]) < 5.5 && Math.abs(l.at[1] - h[1]) < 5)
  if (!hit) return
  throwOut(s, c, r.was.v, { at: c.at, n: [-1, 0, 0], hard: 9, floor: 'road' })
  did('without')
  burst(s, w, h, r.was.v)
}

/** All of them at once, the near ones first and highest; whoever stands at the edge only thinks about it. */
function burst(s: State, w: World, at: V3, v: V3): void {
  const fast = Math.hypot(v[0], v[2]) || 1
  w.loose.forEach(({ kind, at: home, q }, i) => {
    if (kind !== BIGPIN) return
    let l = s.loose.find((o) => o.i === i)
    const [x, , z] = l?.at ?? home
    const [dx, dz] = [x - at[0] + v[0] / fast * 2.5, z - at[2]]
    const far = Math.hypot(dx, dz)
    if (far > 17) return
    if (!l) s.loose.push(l = { i, at: home, q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
    const k = (1 - far / 19) * Math.min(1.25, fast / 14), odd = dice(i * 3.7 + s.tick), odd2 = dice(i * 9.1 + s.tick)
    l.quiet = 0
    l.v = [v[0] * 0.4 * k + (dx / (far || 1)) * 9 * k, (6 + 9 * odd) * k, v[2] * 0.4 * k + (dz / (far || 1)) * (8 + 5 * odd2) * k]
    l.w = [(dz / (far || 1)) * 5 * k + (odd - 0.5) * 6 * k, (odd2 - 0.5) * 8 * k, -(dx / (far || 1)) * 6 * k]
  })
}

/** Without the car: how far, and on his belly. */
function alone(r: Evening, s: State, g: Go, f: NonNullable<State['fall']>): void {
  const { at, v } = f.him, was = r.was.him
  if (!was) return
  const d = Math.hypot(at[0] - was[0], at[2] - was[2])
  if (d < 3) g.far += d
  if (g.far > 8 && !g.n.without) go.did(g, 'without', s.tick)
  if (Math.abs(v[1]) < 1.2 && Math.abs(at[1] - was[1]) < 0.06 && !s.held) r.slid += d
  if (r.slid > 5 && !g.n.brakes) go.did(g, 'brakes', s.tick)
}

/** Nobody lands outside: over the rim it blows from the sea. */
function backOver(s: State, f: NonNullable<State['fall']>): void {
  const { him } = f, [x, y, z] = him.at
  if (edge(x, z) < 1.5 || y < F + 1.5) return
  const [ox, oz] = outward(x, z)
  const out = him.v[0] * ox + him.v[2] * oz, back = Math.min(0, -3 - out) * 0.12
  him.v = [him.v[0] + ox * back, him.v[1], him.v[2] + oz * back]
}

/** It is over: he sits, or it has rolled for a second. The jury has a look at it. */
function over(r: Evening, s: State, g: Go): void {
  if (!s.fall && go.counts(g) && r.phase === 'play') go.did(g, 'wheels', s.tick)
  r.go = null
  if (!go.counts(g)) return
  const points = go.points(g)
  r.total += points
  const got = !r.seen && granted(r.wish, g, r.round)
  r.last = { name: go.name(g), points, times: go.times(g), tick: s.tick, got }
  if (!r.best || points > r.best.points) r.best = { name: r.last.name, points }
  if (got) r.seen = true
  r.show = { tick: s.tick, marks: [10, Math.min(10, Math.floor(points / EVENING.mark)), 0], got }
  if (g.n.bucket && r.bucket !== null) r.bucket++
  say(s, 'trick', points > 6000 ? 5 : points > 2500 ? 4 : 3, s.fall?.him.at ?? s.ride.at, points, r.last.name)
}

/** When nobody is near, they get up again. */
function pinsUp(r: Evening, s: State, w: World): void {
  if (!r.fell || r.go || s.tick - r.fell < 60 * 8 || s.ride.at[0] > PINS.x - 45) return
  standPins(w, s)
  Object.assign(r, { fell: 0, pins: [] })
}

// ---- the jury

export interface Clack { who: number; at: number }

/** Where the three are, what they look at, and what they hold up. */
function lead(r: Evening, s: State): void {
  const me = juryOf(s)
  if (!me) return
  const c = s.ride as Car
  me.want = r.wish
  me.brave = r.level === 4
  const at = s.fall ? s.fall.him.at : heart(c)
  me.face = at
  const { ducks } = me
  const down = () => ducks.forEach((d) => Object.assign(d, { toUp: 0, toTurn: 0, act: 'sit' }))
  if (r.phase !== 'play' && r.phase !== 'title') return
  const v = s.fall ? s.fall.him.v : speedOf(c)
  const fast = Math.hypot(v[0], v[2])
  const show = r.show
  if (show) {
    // They are on their way still: he can wait.
    if (s.fall && s.tick - show.tick < SHOW.first && s.tick - s.fall.still < 80 && Math.hypot(me.at[0] - me.to[0], me.at[2] - me.to[2]) > 2.5) show.tick++
    const t = s.tick - show.tick - SHOW.first
    // He sits; they come to him. He drives; they stay where they are.
    if (s.fall) {
      nose(me, at, 9.4)
      // The car comes through under them.
      if (s.tick >= s.fall.up) me.to = [me.to[0], F + 4.6, me.to[2]]
    }
    ducks.forEach((d, i) => {
      const mine = t - i * SHOW.next
      const writes = i === 2 && show.got
      Object.assign(d, { mark: show.marks[i], toUp: !writes && mine >= 0 && mine < SHOW.up ? 1 : 0, toTurn: 0, act: writes && mine >= 0 && mine < SHOW.up ? 'write' : 'sit' })
      if (mine === 0) say(s, 'clack', 2, me.at, writes ? 0 : 1, String(writes ? 3 : i))
    })
    if (t > SHOW.up + 3 * SHOW.next + 10) {
      r.show = null
      down()
    }
    return
  }
  down()
  // He rolls and slides already: they come to where he will sit.
  if (s.fall && at[1] < F + 2.4 && v[1] < 3) return nose(me, at, 9.4)
  const way = s.fall ? heading(s.fall) : fast > 3 ? ([v[0] / fast, 0, v[2] / fast] as const) : ([Math.cos(c.yaw), 0, -Math.sin(c.yaw)] as const)
  const right: V3 = [-way[2], 0, way[0]]
  const high = at[1] - F
  const up = r.go && (high > 3.5 || s.held)
  // Beside him in the air, a little ahead; on the ground farther off, low, out of his way.
  const [ahead, aside] = up ? [14, 9.5] : [20, 13]
  me.to = [at[0] + way[0] * ahead + right[0] * aside, up ? at[1] - 1.2 + Math.max(-3, Math.min(3, v[1] * 0.25)) : F + 3.2, at[2] + way[2] * ahead + right[2] * aside]
}

/** They come to within `far` metres of a point, low down. Beside the rim they come along it, so that there is room to look at them. */
function nose(me: Jury, at: V3, far: number): void {
  let way = unit([LOT.x - at[0], 0, LOT.z - at[2]])
  if (edge(at[0], at[2]) > -11) {
    const [ox, oz] = outward(at[0], at[2])
    way = unit([-oz * 0.9 - ox * 0.5, 0, ox * 0.9 - oz * 0.5])
  }
  const [x, z] = clear(at[0] + way[0] * far, at[2] + way[2] * far)
  me.to = [x, F + 1.7, z]
}
/** The way out of the lot from a point. */
function outward(x: number, z: number): readonly [number, number] {
  const e = 0.5, [a, b] = [edge(x + e, z) - edge(x - e, z), edge(x, z + e) - edge(x, z - e)], l = Math.hypot(a, b) || 1
  return [a / l, b / l]
}

/** Ticks: the three marks of the evening, how long nobody says anything, and when he turns his round. */
export const VERDICT = { first: 62, second: 88, third: 118, turns: 196, ends: 262, long: 300 }
function verdict(r: Evening, s: State, w: World): void {
  const me = juryOf(s)
  if (!me) return
  const { ducks } = me, at = s.fall?.him.at ?? heart(s.ride as Car)
  const enough = r.total >= r.target
  if (r.phase === 'verdict') {
    nose(me, at, 9)
    const marks = [10, Math.min(10, Math.floor((10 * r.total) / r.target)), 0]
    ;[VERDICT.first, VERDICT.second, VERDICT.third].forEach((t, i) => {
      if (r.t < t) return
      Object.assign(ducks[i]!, { mark: marks[i], toUp: 1, act: 'sit' })
      if (r.t === t) say(s, 'clack', 3, me.at, 1, String(i))
    })
    if (r.t === VERDICT.second + 6) say(s, 'hush', 1, me.at)
    // He looks at his 0. He turns it round.
    if (r.t === 1) clearPins(r, s, w, at)
    if (r.t >= VERDICT.turns && r.seen) {
      me.back = 10
      ducks[2].toTurn = 1
      if (r.t === VERDICT.turns + 14) say(s, 'clack', 4, me.at, 1, 'ten')
    }
    if (r.t < VERDICT.ends) return
    if (enough && r.seen) return void won(r, s)
    if (r.t < VERDICT.long) return
    Object.assign(r, { phase: 'back', t: 0 })
    say(s, 'sun', 3, me.at)
  } else if (r.phase === 'back') {
    if (r.t === 50) for (const d of ducks) Object.assign(d, { toUp: 0, toTurn: 0 })
    if (r.t < BACK) return
    r.round++
    Object.assign(r, { phase: 'play', t: 0, left: EVENING.long * 60, total: 0, target: targetOf(r.level, r.round), last: null })
    standPins(w, s)
    Object.assign(r, { pins: [], fell: 0, sinks: [] })
    me.back = null
  } else if (r.phase === 'won') bounce(r, s, me)
}

/** The beat, in ticks, and how high the car goes on each: the last time it does not come down. */
const BEAT = 27, HOPS = [5, 6.4, 7.6, 9.5, 11.5, 15, 60]
function won(r: Evening, s: State): void {
  Object.assign(r, { phase: 'won', t: 0, floor: s.ride.at[1] })
  say(s, 'won', 5, s.ride.at)
  if (s.fall) return
  // He gets out for this one.
  const c = s.ride as Car, f = frameOf(c)
  throwOut(s, c, [0, 0, 0], { at: c.at, n: [0, 1, 0], hard: 0, floor: c.floor })
  s.moments.pop()
  s.fall!.him.v = [f.z[0] * -4.5, 6.5, f.z[2] * -4.5]
}

/** Everything bounces to the beat, the car highest, and out of the picture. They all look up. It does not come down. */
function bounce(r: Evening, s: State, me: Jury): void {
  const c = s.ride as Car, k = Math.floor(r.t / BEAT), first = r.t % BEAT === 0
  if (s.fall && s.fall.still <= s.tick) s.fall.up = Math.max(s.fall.up, s.tick + 60)
  if (first && k < HOPS.length + 1) {
    me.ducks.forEach((d, i) => Object.assign(d, { hopV: 3.6 + 0.5 * ((k + i) % 3) }))
    for (const l of r.letters) if (l.mode === 'down') l.v = [0, 6 + ((k * 7) % 5), 0]
    say(s, 'beat', 2, c.at, Math.min(1, k / 6))
  }
  // It is on the beat, whatever it weighs: up and down in one, two, then three of them.
  if (r.t === 0) return
  const at = HOPS_AT.findIndex((t) => r.t < t)
  const i = at < 0 ? HOPS.length - 1 : at - 1
  if (i < 0) return
  const t = r.t - HOPS_AT[i]!
  if (t === 0) say(s, 'trampoline', 3, c.at, Math.min(1, (i + 2) / 7), 'flips.floor')
  const last = i === HOPS.length - 1
  const long = last ? Infinity : HOPS_AT[i + 1]! - HOPS_AT[i]!
  const y = last ? t * 0.85 + t * t * 0.004 : 4 * HOPS[i]! * (t / long) * (1 - t / long)
  const floor = r.floor
  Object.assign(c, { at: [c.at[0], floor + y, c.at[2]], v: 0, side: 0, vy: 0, air: 20, spin: [0, 0, 0], roll: 0, pitch: last || i % 2 ? (t / (last ? 40 : long)) * TAU : 0 })
  const up = r.t - GONE
  if (up === 0) {
    say(s, 'lookUp', 2, me.at)
    s.act = { kind: 'lookUp', tick: s.tick }
  }
  if (up > 0) me.gaze = Math.min(1, me.gaze + 0.05) * (up > YANK + 50 ? 0.9 : 1)
  // It does not come down. But he still has his belt on.
  if (up === YANK) say(s, 'yank', 5, s.fall?.him.at ?? me.at)
  if (up >= YANK && s.fall) {
    const { him } = s.fall
    him.v = [0, him.v[1] + 1.6, 0]
    him.at = [him.at[0], him.at[1] + him.v[1] / 60, him.at[2]]
    if (up === YANK) s.act = null
  }
  if (up === YANK + 66) Object.assign(me.ducks[0], { mark: 10, toUp: 0 })
  if (up === YANK + 84) {
    Object.assign(me.ducks[0], { up: 0, toUp: 1 })
    say(s, 'clack', 3, me.at, 1, '0')
  }
}
const HOPS_AT = [0, 1, 2, 4, 6, 9, 12].map((b) => b * BEAT + BEAT)
/** The car is out of the picture; and so many ticks later his belt is at its end. */
export const GONE = HOPS_AT[HOPS_AT.length - 1]! + 74
const YANK = 150
/** Seconds from the third ten until the picture is over. */
export const LINGER = (GONE + YANK + 150) / 60

/** As in an alley: the pins round him sink into the floor, so that there is room for this. They stand again next evening. */
function clearPins(r: Evening, s: State, w: World, at: V3): void {
  w.loose.forEach(({ kind, at: home, q }, i) => {
    if (kind !== BIGPIN) return
    let l = s.loose.find((o) => o.i === i)
    const p = l?.at ?? home
    if (Math.hypot(p[0] - at[0], p[2] - at[2]) > 26) return
    if (!l) s.loose.push(l = { i, at: home, q, v: [0, 0, 0], w: [0, 0, 0], quiet: 99 })
    if (!r.pins.includes(i)) r.pins.push(i)
    r.sinks.push(i)
  })
}
/** They go down. */
function sink(r: Evening, s: State): void {
  for (const l of s.loose) if (r.sinks.includes(l.i) && l.at[1] > F - 12) Object.assign(l, { at: [l.at[0], l.at[1] - 0.16, l.at[2]], v: [0, 0, 0], w: [0, 0, 0], quiet: 99 })
}
