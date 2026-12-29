import { wrap } from '../../../roll/math'
import { newCar } from '../../ride/car'
import { say } from '../../ride/moments'
import type { Car, Input, Moment, Spot, State, V3, World } from '../../types'
import { blastOf, fly, type Blast } from './blast'
import { FLATS, lies, stands, sway, topple, type Flats } from './flats'
import { faint, GREENS, stepGreen, type Greens } from './green'
import { LANE, laneAt, LANES, onPlate, PLATE, turnOf } from './lanes'
import { mouth, mumble, quiet, utter, type Mouth } from './mouth'
import { planOf, type Plan } from './plan'
import { TALL } from './rooms'
import { SUN, type Prey, type SunNow } from './sun'
import { overBridge } from './water'

// The rules of CAR GAME (1): he believes what it says on things. Three lanes, a green thing at the end of each. Nothing he
// does wrong costs more than a second and a half.

const DT = 1 / 60

/** What is going on. In all but the first two nobody is at the wheel. */
export type Scene = 'ready' | 'drive' | 'house' | 'hole' | 'off' | 'flat' | 'dusk' | 'won'
export interface Rules {
  round: number
  /** The tick of the first key. */
  began: number | null
  /** Ticks he has been driving, until he has won. */
  time: number
  scene: Scene
  since: number
  /** How many green things have fainted, and when the last one did. */
  greens: number
  tada: number
  /** Boxes that no longer stand where they stood. */
  boxes: number
  /** Ticks of the page for which the world goes at a quarter of its speed, and when it last did. */
  slow: number
  burst: number
  /** The wall that is just going off. */
  blast: Blast | null
  /** The last tick the rules have seen: they are asked while the world stands still too. */
  seen: number
  /** How fast he went a tick ago. */
  fast: number
  /** Seconds he has been in the water, and out of it again. The shark writes the tick of its last bite. */
  wet: number
  dry: number
  bitten: number
  bites: number
  /** The hole he is in, or was in last. */
  hole: number
  mouth: Mouth
  /** Where he comes down when he has driven off the edge. */
  spot: Spot
  /** The tick at which the SUN went over the edge. */
  dark: number | null
  /** Clouds of dust on sticks. */
  dust: { at: V3; tick: number; size: number }[]
  /** Seconds, for each round he has won. */
  best: Record<string, number>
}
export interface Kept { best: Record<string, number> }

export const begin = (round: number, kept: Kept | undefined): Rules => ({
  round, began: null, time: 0, scene: 'ready', since: 0, greens: 0, tada: -999, boxes: 0, slow: 0, burst: -999, blast: null, seen: -1, fast: 0, wet: 0, dry: 0, bitten: -999, bites: 0,
  hole: -1, mouth: mouth(), spot: { at: LANES[0]!.at(6, 0), yaw: 0 }, dark: null, dust: [], best: { ...kept?.best },
})

const carOf = (s: State): Car => s.ride as Car
const pressed = (i: Input) => !!(i.drive || i.lean || i.jump || i.squeak)

/** Whether everything stands still this tick: three of four, for a moment, when a wall bursts. */
export const holds = (r: Rules): boolean => r.slow > 0 && r.slow % 4 !== 0

/** What his keys do. With both paws up, or over nothing, they do nothing. */
export function steered(r: Rules, s: State, input: Input): Input {
  if (r.scene === 'ready' || r.scene === 'drive') {
    // Until he has been through his title he finds the middle of the lane by himself.
    const c = carOf(s)
    if (input.drive === 1 && !input.lean && !r.greens && c.at[0] < -30) {
      const to = Math.atan2(-(LANES[0]!.at(0, 0)[2] - c.at[2]), 9)
      return { ...input, lean: Math.max(-0.7, Math.min(0.7, -wrap(to - c.yaw) * 2)) }
    }
    if (s.tick - r.tada > 26) return input
    // Nobody is at the wheel. It is only half a second.
    return { drive: carOf(s).v > 9 ? -0.6 : 0, lean: (input.lean ?? 0) * 0.35 }
  }
  return {}
}

export function step(r: Rules, s: State, w: World, input: Input): void {
  if (r.slow > 0) r.slow--
  if (s.tick === r.seen) return
  r.seen = s.tick
  const plan = planOf(r.round)
  const c = carOf(s)
  if (r.scene === 'ready' && pressed(input)) enter(r, s, 'drive')
  if (r.began === null && r.scene === 'drive') r.began = s.tick
  if (r.scene !== 'ready' && r.scene !== 'won') r.time++

  plough(r, s, c)
  boxes(r, s, w, c)
  water(r, s, c, plan)
  brush(s, c, plan)
  greens(r, s, c, plan)
  town(r, s, c, plan)
  switch (r.scene) {
    case 'drive': holes(r, s, c, plan); edge(r, s, c); break
    case 'hole': fallen(r, s, c); break
    case 'off': over(r, s, c); break
    case 'house': house(r, s, c, plan); break
    case 'flat': paper(r, s, c); break
    case 'dusk': dusk(r, s, c); break
    case 'won': cheer(r, s, c, plan); break
  }
  r.fast = c.v
  hear(r, s, plan)
  const runs = r.scene === 'ready' || (r.scene === 'drive' && !s.fall && !r.wet && !c.air)
  mumble(r.mouth, s, c.v / 18, s.input.drive, runs)
  if (r.dust.length && s.tick - r.dust[0]!.tick > 90) r.dust.shift()
  act(r, s)
}

function enter(r: Rules, s: State, scene: Scene): void {
  r.scene = scene
  r.since = s.tick
}

/** What he does with his body, for whoever draws him. */
function act(r: Rules, s: State): void {
  const t = s.tick - r.since
  const kind = r.scene === 'hole' ? 'hole' : r.scene === 'off' ? 'hang' : r.wet ? 'breath'
    : r.scene === 'house' && t > 236 ? 'where' : r.scene === 'won' && t > 40 ? 'sign' : r.scene === 'dusk' ? (r.dark === null ? 'where' : null) : s.tick - r.tada < 60 ? 'tada' : null
  if ((s.act?.kind ?? null) === kind) return
  s.act = kind ? { kind, tick: s.tick, ...(kind === 'sign' ? { what: praise(r) } : null) } : null
}
export const praise = (r: Rules): string => `YOU WIN\n(${r.time * DT < planOf(r.round).good ? 'definitely' : 'probably'})`

// ---- things that fly and fall

/** Cardboard weighs nothing: whatever he drives into, his foot on the pedal is stronger. */
function plough(r: Rules, s: State, c: Car): void {
  if (s.fall || c.air || s.input.drive <= 0 || c.v < -0.5) return
  const nose: V3 = [c.at[0] + Math.cos(c.yaw) * 3, c.at[1], c.at[2] - Math.sin(c.yaw) * 3]
  if (!s.loose.some((l) => l.quiet < 9 && Math.hypot(l.at[0] - nose[0], l.at[2] - nose[2]) < 3.6)) return
  c.v = Math.max(c.v, r.fast + (r.fast < 9 ? 0.07 : -0.05))
}

/** How many have been knocked over since the last tick; a whole wall at once, and time holds its breath. */
function boxes(r: Rules, s: State, w: World, c: Car): void {
  if (r.blast && !fly(w, s, r.blast)) r.blast = null
  if (s.loose.length <= r.boxes) return
  const first = s.loose[r.boxes]!.i
  if (Math.abs(c.v) > 5 && !s.fall && s.tick - r.burst > 50) {
    const all = blastOf(w, s, c, first)
    if (all.who.length > 5) {
      r.blast = all
      r.slow = 40
      r.burst = s.tick
      say(s, 'burst', 4, c.at, Math.min(1, Math.abs(c.v) / 18))
    }
  }
  const more = s.loose.length - r.boxes
  r.boxes = s.loose.length
  utter(r.mouth, s, 'box', Math.min(1, 0.55 + more / 20), more)
}

/** Trees and small signs go over at a touch. */
function brush(s: State, c: Car, plan: Plan): void {
  plan.flats.forEach((f, i) => {
    if (f.hangs || (f.foot !== 'goes' && f.foot !== 'holds')) return
    const [dx, dz] = [c.at[0] - f.at[0], c.at[2] - f.at[2]]
    const ahead = dx * Math.cos(f.yaw) - dz * Math.sin(f.yaw), aside = dx * Math.sin(f.yaw) + dz * Math.cos(f.yaw)
    if (Math.abs(aside) > f.wide / 2 + 1.6 || Math.abs(ahead) > 5) return
    const toward = -Math.sign(ahead) * (c.v * Math.cos(c.yaw - f.yaw))
    if (f.foot === 'goes' && Math.abs(ahead) < 3) topple(s, plan.flats, i, ahead > 0 ? -1 : 1, 0.6 + Math.max(0, toward) * 0.2)
    // The wind of him alone makes a wall shiver.
    else if (Math.abs(ahead) < 2.6 && s.tick % 7 === 0) sway(s, i, (ahead > 0 ? -1 : 1) * Math.abs(c.v) * 0.006)
  })
}

/** It falls over, everything on it hops, and dust comes out from under it. */
function gust(s: State, at: V3, reach: number, hard: number): void {
  for (const l of s.loose) {
    const d = Math.hypot(l.at[0] - at[0], l.at[2] - at[2])
    if (d > reach) continue
    l.quiet = 0
    l.v = [l.v[0] + ((l.at[0] - at[0]) / (d + 1)) * hard, l.v[1] + hard * (1.2 - d / reach), l.v[2] + ((l.at[2] - at[2]) / (d + 1)) * hard]
  }
}

// ---- the green things

function greens(r: Rules, s: State, c: Car, plan: Plan): void {
  const all = (s.cast[GREENS] as Greens | undefined)?.all
  if (!all) return
  all.forEach((g, i) => {
    stepGreen(g, s, PLATE.top)
    if (g.touched !== null || r.scene !== 'drive') return
    const him = s.fall?.him.at ?? c.at
    const [dx, dz] = [g.at[0] - him[0], g.at[2] - him[2]]
    const [cy, sy] = [Math.cos(c.yaw), Math.sin(c.yaw)]
    const ahead = dx * cy - dz * sy, aside = dx * sy + dz * cy
    const soon = !s.fall && c.v > 2 && ahead > 0 && ahead < 3.6 + c.v * 0.34 && Math.abs(aside) < 3.3
    if (!soon && Math.hypot(dx, dz) > (s.fall ? 2 : 3.7)) return
    // Out of his way, to the side it stands on; right before him it goes where he does not turn.
    const over = Math.abs(aside) > 0.9 ? Math.sign(aside) : -turnOf(i)
    faint(s, g, c.yaw - over * (Math.PI / 2))
    r.greens++
    r.tada = s.tick
    say(s, 'green', 4, g.at, 1, `${r.greens}`)
    utter(r.mouth, s, 'tada', 1)
    const gate = plan.gates[i]
    if (gate !== undefined) topple(s, plan.flats, gate, -1, 0.9)
    if (r.greens < plan.greens.length) return
    if (plan.tall?.lane === i) enter(r, s, 'house')
    else done(r, s, plan)
  })
}

// ---- the town

function town(r: Rules, s: State, c: Car, plan: Plan): void {
  const t = plan.town, flats = s.cast[FLATS] as Flats | undefined
  if (!t || !flats) return
  const [u, w] = LANES[t.lane]!.uw(c.at)
  if (Math.abs(w) > LANE.half || u < 1 || u > LANE.long) return
  topple(s, plan.flats, t.first, -1, 0.8)
  if (u > t.from - 9) topple(s, plan.flats, t.first + 1, -1, 0.7)
  // The row falls beside him, a house or two before him, however fast he goes.
  let front = 0
  while (front < t.many && !stands(s, t.first + 1 + front)) front++
  flats.hurry = Math.max(0.45, Math.min(3.4, 1.5 + (u + 11 - (22 + front * 6)) * 0.22))
}

/** The tall house: a nudge, a creak, and all of it comes down on him. He is in the doorway. */
const HOUSE = { stops: 60, creaks: 74, goes: 104, down: 188, looks: 240, over: 330 }
function house(r: Rules, s: State, c: Car, plan: Plan): void {
  const { lane, flat } = plan.tall!
  const l = LANES[lane]!, t = s.tick - r.since
  const [u, w] = l.uw(c.at)
  // He has both paws up; the car knows by itself where it has to stand.
  const left = TALL.stop - u
  c.v = left > 0 ? Math.min(c.v, Math.sqrt(2 * 13 * left) + 0.4) : c.v * 0.6
  if (left > 0.3 && c.v < 3) c.v = 3
  c.side *= 0.8
  c.yaw = wrap(c.yaw + wrap(l.yaw - c.yaw) * 0.09)
  const now = (s.cast[FLATS] as Flats).now[flat]!
  // It moves over a little, so that he is where its door is.
  if (t > HOUSE.stops - 30 && now[3] === 0) now[2] += (Math.max(-3.4, Math.min(3.4, w)) - now[2]) * 0.07
  if (t === HOUSE.creaks) {
    sway(s, flat, 1.5)
    utter(r.mouth, s, 'creak', 0.6)
  }
  if (t === HOUSE.goes) {
    topple(s, plan.flats, flat, 1, 0.35)
    utter(r.mouth, s, 'whistle', 0.8)
  }
  if (t > HOUSE.goes && lies(s, flat) && t < HOUSE.looks) quiet(r.mouth, s)
  if (t >= HOUSE.over) done(r, s, plan)
}

// ---- WATER

export const poolAt = (plan: Plan, at: V3) => plan.pools.find((p) => {
  const [u, w] = LANES[p.lane]!.uw(at)
  return u > p.from + 1 && u < p.to - 1 && Math.abs(w) < LANE.half
})
function water(r: Rules, s: State, c: Car, plan: Plan): void {
  const p = poolAt(plan, c.at)
  const [u, w] = p ? LANES[p.lane]!.uw(c.at) : [0, 0]
  const inside = !!p && r.scene === 'drive' && !s.fall && !overBridge(p, u, w, -0.4) && (r.wet > 0 || c.at[1] < PLATE.top + 0.25)
  if (!inside) {
    // Over the bridge and in again he does not breathe: it is not worth it.
    r.dry += DT
    if (!r.wet || (r.dry < 0.75 && p && r.scene === 'drive')) return
    if (r.wet > 0.4) {
      utter(r.mouth, s, 'haah', 1)
      say(s, 'breath', 2, c.at)
    }
    r.wet = 0
    return
  }
  r.dry = 0
  if (!r.wet) {
    utter(r.mouth, s, 'hhp', 0.9)
    say(s, 'dive', 3, c.at)
  }
  r.wet += DT
  // Cloth is hard to drive through, and he helps: it is water.
  if (c.v > 6) c.v += (6 - c.v) * 0.12
  if (r.bitten === s.tick) {
    r.bites = Math.min(3, r.bites + 1)
    // Whoever draws his car leaves out what is missing (hero/garage.ts).
    c.bug.bites = r.bites
    c.v = Math.max(c.v, 5) + 9
    c.vy += 2.4
    utter(r.mouth, s, 'nom', 1)
  } else if (s.tick > r.mouth.till && r.mouth.kind !== 'hold') utter(r.mouth, s, 'hold', 0)
}

// ---- HOLE

const HOLE = { goes: 20, falls: 68, over: 92 }
function holes(r: Rules, s: State, c: Car, plan: Plan): void {
  if (s.fall) return
  const in_ = plan.holes.findIndex(({ at, r: wide }) => Math.hypot(at[0] - c.at[0], at[2] - c.at[2]) < wide * 0.78)
  if (in_ < 0) {
    const old = plan.holes[r.hole]
    if (old && Math.hypot(old.at[0] - c.at[0], old.at[2] - c.at[2]) > old.r + 2.5) r.hole = -1
    return
  }
  if (in_ === r.hole || c.at[1] > PLATE.top + 0.35) return
  r.hole = in_
  enter(r, s, 'hole')
  utter(r.mouth, s, 'hush', 0, 1, HOLE.goes)
  say(s, 'hole', 3, c.at)
}
/** Nothing is there. He does it all himself. */
function fallen(r: Rules, s: State, c: Car): void {
  const t = s.tick - r.since
  Object.assign(c, { v: c.v * 0.55, side: c.side * 0.55, drift: 0, push: 0 })
  if (t === HOLE.goes) utter(r.mouth, s, 'hole', 1)
  if (t === HOLE.falls) utter(r.mouth, s, 'pff', 0.7)
  if (t >= HOLE.over) enter(r, s, 'drive')
}

// ---- over the edge

const OFF = { hangs: 38, sky: 60, high: 16 }
function edge(r: Rules, s: State, c: Car): void {
  if (onPlate(c.at, 5) && !c.air && !s.fall && s.tick % 10 === 0) {
    const l = LANES[laneAt(c.at[2])]!
    const [u, w] = l.uw(c.at)
    r.spot = { at: l.at(Math.max(6, Math.min(LANE.long - 14, u)), w * 0.6), yaw: l.yaw }
  }
  if (onPlate(c.at, -0.8) || s.fall) return
  enter(r, s, 'off')
  utter(r.mouth, s, 'hang', 0)
  say(s, 'off', 4, c.at)
}
/** He hangs there until he has seen it. Then he drops, and comes down out of the sky. */
function over(r: Rules, s: State, c: Car): void {
  const t = s.tick - r.since
  if (t < OFF.hangs) {
    c.at = [c.at[0] + c.v * Math.cos(c.yaw) * DT * 0.3, Math.max(c.at[1], PLATE.top) + Math.sin(t * 0.5) * 0.01, c.at[2] - c.v * Math.sin(c.yaw) * DT * 0.3]
    Object.assign(c, { v: c.v * 0.86, side: 0, vy: 0, pitch: c.pitch * 0.8, roll: c.roll * 0.8, spin: [0, 0, 0], air: 1 })
    return
  }
  if (t === OFF.hangs) utter(r.mouth, s, 'fall', 1)
  if (t < OFF.sky) {
    c.vy = Math.min(c.vy, -(t - OFF.hangs) * 1.6)
    return
  }
  const { at, yaw } = r.spot
  s.ride = { ...newCar(c.model, { at: [at[0], at[1] + OFF.high, at[2]], yaw }), vy: -14, air: 30, bug: c.bug }
  s.safe = { at, yaw }
  enter(r, s, 'drive')
}

// ---- the SUN

/** What it has to know of him (sun.ts). */
export function hunted(s: State): Prey {
  const r = s.game as Rules | null, c = carOf(s)
  if (!r) return { open: false, runs: true, busy: false, won: false, off: null }
  return {
    open: r.scene === 'drive' && !s.fall && s.tick - r.since > 40 && s.tick - r.tada > 60,
    runs: s.input.drive > 0 && (c.v > 4 || r.wet > 0),
    busy: r.scene === 'house', won: r.scene === 'dusk' || r.scene === 'won', off: r.began === null ? null : s.tick - r.began,
  }
}
/** It has got him. He is as flat as paper; then he pops up. */
export function flatten(r: Rules, s: State): void {
  enter(r, s, 'flat')
  utter(r.mouth, s, 'splat', 1)
}
const FLAT = 62
function paper(r: Rules, s: State, c: Car): void {
  const t = s.tick - r.since
  Object.assign(c, { v: c.v * 0.6, side: 0 })
  c.bug.flat = t < FLAT ? Math.min(1, t / 4) : 0
  if (t < FLAT) return
  c.vy = 6.5
  c.dent = 1
  utter(r.mouth, s, 'pop', 1)
  enter(r, s, 'drive')
}
/** It rolls past him, slowly, and over the edge. Then it is night, and he makes his own light. */
const LIGHTS = 96
function dusk(r: Rules, s: State, c: Car): void {
  c.v *= 0.93
  if (r.dark === null) return
  s.night = Math.min(1, (s.tick - r.dark) / 50)
  if (s.tick - r.dark === LIGHTS) win(r, s)
}
const done = (r: Rules, s: State, plan: Plan): void => (plan.sun ? enter(r, s, 'dusk') : win(r, s))

// ---- the end of a round

function win(r: Rules, s: State): void {
  enter(r, s, 'won')
  const t = r.time * DT, old = r.best[r.round]
  r.best[r.round] = Math.round(Math.min(old ?? Infinity, t) * 100) / 100
  utter(r.mouth, s, 'fanfare', 1)
  say(s, 'won', 5, s.ride.at, t)
}
/** Every flat that still stands falls over, the nearest first. */
function cheer(r: Rules, s: State, c: Car, plan: Plan): void {
  const t = s.tick - r.since
  c.v *= 0.93
  plan.flats.forEach((f, i) => {
    if (f.hangs) return
    const d = Math.hypot(f.at[0] - c.at[0], f.at[2] - c.at[2])
    if (t === Math.round(26 + d * 1.7)) topple(s, plan.flats, i, (i * 7) % 3 ? -1 : 1, 0.7)
  })
}

// ---- what he says to it

function hear(r: Rules, s: State, plan: Plan): void {
  const m = r.mouth
  // What comes after him has no sound of its own either.
  const after = s.cast[SUN] as SunNow | undefined
  if (after && (after.how === 'rolls' || after.how === 'goes') && s.tick % 130 === 0) utter(m, s, 'rumble', 0.7, s.tick / 130)
  const now: Moment[] = []
  for (let i = s.moments.length - 1; i >= 0 && s.moments[i]!.tick === s.tick; i--) now.push(s.moments[i]!)
  for (const { kind, power, what, at } of now) switch (kind) {
    case 'fwap': {
      const tall = plan.tall && plan.flats[plan.tall.flat]!.id === what
      if (!tall) utter(m, s, 'fwap', 0.5 + 0.4 * power)
      else {
        utter(m, s, 'boom', 1)
        for (const [k, w] of [-7.5, 7, -3].entries()) r.dust.push({ at: LANES[plan.tall!.lane]!.at(k === 2 ? 95 : 98 + k * 5, w), tick: s.tick + k * 3, size: 1 - k * 0.18 })
        carOf(s).vy += 3.2
      }
      gust(s, at, tall ? 16 : 6, tall ? 5 : 2)
      break
    }
    case 'bump': utter(m, s, 'bonk', 0.5 + 0.5 * power); break
    case 'hop': utter(m, s, 'whee', 0.6); break
    case 'land': utter(m, s, 'bump', 0.5 + 0.5 * power); break
    case 'slide': utter(m, s, 'erk', 0.8); break
    case 'thrown': utter(m, s, 'fall', 1); break
    case 'oof': utter(m, s, 'oof', 0.5 + 0.5 * power); break
    case 'plop': if (s.tick - r.tada > 50) utter(m, s, 'plop', 0.6); break
    case 'squeak': utter(m, s, 'horn', 0.9); break
    case 'plink': utter(m, s, 'plink', 0.8); break
    case 'thud': utter(m, s, 'boom', 0.6); break
    case 'fwump': utter(m, s, 'rumble', 0.6, Math.floor(s.tick / 40)); break
    case 'nom': if (what === 'sun') utter(m, s, 'nom', 0.8); break
    case 'tsss': utter(m, s, 'tsss', 0.8); break
  }
}
