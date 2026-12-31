import { add, atIn, clamp, hex, smooth, turned, within, Sink, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { bearing } from '../../cast/craft/alive'
import { EYES, giantOf, HINGE } from '../../cast/figures/giant'
import { mix, rise } from '../../land/noise'
import { hatOf } from '../../hero/hats'
import { sticker, type FindHow } from '../../isle/finds'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Body, type Rail, type State, type Wheel } from '../../types'
import { throwHim } from '../../ride'
import { G as GRAVITY, wrap } from '../../ride/tuning'
import { clack, flockOf, type Bird } from './flock'
import { LEGS, TAPE, TONGUE } from './giantbody'
import { ALONG, FOOT, GETS_ON, LIES, bodiesOf, floats } from './lying'
import { DOCK, ROCK } from './plan'
import { MANY } from './row'

// The lighthouse. It is a flamingo like all the others, only somebody knocked. Tock: its head stops going round. It bends
// down, lays its open beak on the planks and looks at him. Whoever rolls in is lifted up, tossed and caught on its nose,
// and from there it goes down its neck, over its back and off its tail into the sea.

export const GIANT = 'coast.giant'
/** Its own frame: it looks south, over the pier. */
const G: Frame = turned(FOOT, -Math.PI / 2)
/** Where that is now: the fourth time it falls over, to the north, slowly, into the sea. */
const base = (me: Giant): Frame => (me.mode === 'topple' || me.mode === 'floats' || me.mode === 'getsup' ? turned(FOOT, -Math.PI / 2, 0, toppled(me)) : G)
type P2 = readonly [number, number]
interface Pose { neck: readonly P2[]; pitch: number; jaw: number }

const UP: Pose = { neck: [[5.2, 14.3], [5.9, 16.3], [5.5, 18.4], [4.5, 20.4], [4.1, 22.4], [4.6, 24.3], [5.9, 25.3]], pitch: 0, jaw: 0 }
// In a wide bow: it is nearly two metres thick, and in a tighter one its skin went through itself and stood out over the hat like a torn flap.
const DOWN: Pose = { neck: [[5.2, 14.3], [8.3, 14.9], [10.3, 12.4], [8.7, 9.5], [5.2, 8.0], [2.2, 5.4], [2.7, 2.6]], pitch: 0.47, jaw: 1.02 }
const HIGH: Pose = { neck: [[5.2, 14.3], [6.6, 16.2], [8, 18.2], [9.3, 20.2], [10.6, 22.2], [12, 24], [13.6, 25.4]], pitch: 0.73, jaw: 0 }
/** On its back in the sea it lifts its head and looks at you, past its belly and over its toes. */
const PEEKS: Pose = { neck: [[5.2, 14.3], [6.2, 16.4], [6.9, 18.7], [7.9, 20.8], [9.3, 22.1], [10.6, 22.1], [11.2, 21.2]], pitch: -1.36, jaw: 0 }
const blend = (a: Pose, b: Pose, u: number): Pose => ({
  neck: a.neck.map((p, i): P2 => [mix(p[0], b.neck[i]![0], u), mix(p[1], b.neck[i]![1], u)]), pitch: mix(a.pitch, b.pitch, u), jaw: mix(a.jaw, b.jaw, u) })

/** Seconds: it holds its breath, bends, takes him in, lifts him, tosses him, and goes back up. */
const T = { hush: 1.1, bend: 2.5, hop: 0.95, scoop: 0.6, lift: 3.3, toss: 0.8, look: 2.4, rise: 3.2, sways: 2.4, topple: 6.2, gets: 5 }
/** Once round. */
const ROUND = 9
/** Where he stands on its nose, in the frame of its head. */
const NOSE: V3 = [8.55, 1.5, 0]

export interface Giant {
  mode: 'idle' | 'hush' | 'bend' | 'wait' | 'hop' | 'scoop' | 'lift' | 'toss' | 'top' | 'slide' | 'rise' | 'topple' | 'floats' | 'getsup'
  since: number
  tick: number
  /** Where the head was in its round when it stopped. */
  turn: number
  him: V3
  /** Where he came in, and where he was when he was tossed. */
  from: V3
  /** The last horn. */
  horn: number
  /** How often it has carried him. */
  times: number
  night: boolean
  /** How far it has lifted its head, lying there: 0 to 1. */
  peek?: number
}
const secs = (me: Giant, tick = me.tick): number => (tick - me.since) / 60
const TAU = Math.PI * 2
/** How far over it is, in radians. */
function toppled(me: Giant): number {
  const t = secs(me)
  if (me.mode === 'getsup') return LIES * (1 - rise(0, T.gets, t))
  if (me.mode === 'floats') return LIES + Math.sin(t * 1.3) * 0.008 + Math.sin(t * 5) * 0.09 * Math.exp(-t * 1.4)
  if (t < T.sways) return Math.sin(t * 3.4) * 0.05 * t
  const u = (t - T.sways) / (T.topple - T.sways)
  return Math.sin(T.sways * 3.4) * 0.05 * T.sways * (1 - u) + LIES * u ** 2.6
}

function poseOf(me: Giant): Pose {
  const t = secs(me)
  switch (me.mode) {
    case 'bend': {
      const u = rise(0, T.bend, t)
      // It opens its beak on the way down.
      return { ...blend(UP, DOWN, u), jaw: DOWN.jaw * rise(T.bend * 0.45, T.bend * 0.95, t) }
    }
    case 'wait': return { ...DOWN, pitch: DOWN.pitch + Math.sin(t * 1.7) * 0.012 }
    case 'hop': case 'scoop': return DOWN
    case 'lift': {
      const u = rise(0, T.lift, t)
      const p = blend(DOWN, HIGH, u)
      return { ...p, pitch: p.pitch - Math.sin(u * Math.PI) * 0.25, jaw: mix(DOWN.jaw, 0.62, u) }
    }
    case 'toss': return { ...HIGH, jaw: 0.62 * Math.max(0, 1 - t / 0.16) - (t > 0.16 ? 0 : 0) }
    case 'top': case 'slide': {
      const sway = me.mode === 'top' ? Math.sin(t * 1.3) * 0.02 : 0
      return { ...HIGH, pitch: HIGH.pitch + sway }
    }
    case 'rise': {
      const u = rise(0, T.rise, t)
      return { ...blend(me.from[1] > 12 ? HIGH : DOWN, UP, u), jaw: (me.from[1] > 12 ? 0 : DOWN.jaw) * (1 - rise(0, 0.8, t)) }
    }
    case 'floats': case 'getsup': return blend(UP, PEEKS, smooth(me.peek ?? 0))
    default: return UP
  }
}
/** How far its head has turned on its neck. */
const turnOf = (me: Giant): number => (me.mode === 'idle' ? (me.turn + (me.tick - me.since) / 60 / ROUND * TAU) % TAU
  : me.mode === 'hush' || me.mode === 'bend' ? short(me.turn) * (1 - rise(0, me.mode === 'hush' ? 0.35 : 0.01, secs(me))) : 0)
const short = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

interface Set { points: V3[]; head: Frame; jaw: Frame; turn: number }
function setOf(me: Giant): Set {
  const p = poseOf(me)
  const a = turnOf(me)
  const [hx] = p.neck[4]!
  const [c, n] = [Math.cos(a), Math.sin(a)]
  // Everything above the turntable goes round.
  const spin = ([x, y]: P2, k: number): V3 => (k <= 4 || !a ? [x, y, 0] : [hx + (x - hx) * c, y, -(x - hx) * n])
  const points = p.neck.map(spin)
  const head = within(base(me), { ...turned(points[6]!, a, 0, p.pitch) })
  const jaw = within(head, turned(HINGE, 0, 0, -p.jaw))
  return { points, head, jaw, turn: a }
}

const along = (line: readonly V3[], u: number): V3 => {
  const f = Math.max(0, Math.min(line.length - 1.001, u * (line.length - 1)))
  const i = Math.floor(f)
  return [0, 1, 2].map((k) => mix(line[i]![k]!, line[i + 1]![k]!, f - i)) as unknown as V3
}

/** The way down, as it is with its head up there: own metres ahead and up. */
const SLIDE: readonly P2[] = [[19.0, 32.4], [17.6, 31.5], [15.9, 30.9], [13.9, 30.5], [12.2, 28.9], [10.9, 26.2], [9.6, 23.4], [8.1, 20.8], [6.0, 18.6], [3.0, 17.2], [-1, 16.85],
  [-5.5, 16.5], [-9.4, 15.9], [-12.2, 16.3], [-13.9, 17.2]]
export const NECK: Rail = { id: 'coast.neck', kind: 'slide', floor: 'rubber', points: SLIDE.map(([x, y]) => atIn(G, [x, y, 0])), reach: 0.01, speed: 90 }

/** The middle of its head, on the map. */
export const crownOf = (me: Giant): V3 => atIn(setOf(me).head, MIDDLE)

/** From here one sees all of it, and its beak comes down before one's nose. */
const STOP = -311.4
/** While it bends down or falls over nobody rolls on: he stops and looks up. And whoever stands where the beak will be takes fright and hops back. */
function awed(s: State, r: Wheel, knocked: boolean): void {
  const [x, y, z] = r.at
  // Hopping back he does not pedal.
  if (r.air && r.carried) r.v = 0
  if (s.fall || s.rail || s.held || r.air || z > STOP + 5 || z < ROCK.z + 2 || Math.abs(x - DOCK.x) > 7 || y < 1.4) return
  const past = STOP - z
  r.stuck = 0
  if (past < 0) {
    if (Math.sin(r.yaw) * r.v > 0) r.v = Math.sign(r.v) * Math.min(Math.abs(r.v), 0.2 - past * 2.2)
    if (past < -0.6) return
  } else if (past > 1.5 && knocked) {
    const up = Math.max(5.5, Math.min(8, past * 0.6 + 2))
    const time = (2 * up) / GRAVITY
    throwHim(s, [0, up, 0], true)
    r.carried = [Math.max(-2, Math.min(2, DOCK.x - x)) / time, past / time]
    say(s, 'jump', 1, r.at)
    return
  } else r.v *= 0.5
  if (Math.cos(r.yaw - Math.PI / 2) < 0.5 && s.input.drive <= 0) return
  r.yaw += wrap(Math.PI / 2 - r.yaw) * 0.06
  if (s.act?.kind !== 'lookUp') s.act = { kind: 'lookUp', tick: s.tick }
}

const go = (me: Giant, mode: Giant['mode']): void => {
  me.mode = mode
  me.since = me.tick
}

export const giant: Actor<Giant> = {
  id: GIANT, at: [ROCK.x, 2, ROCK.z], wakes: 1200, seen: 1200,
  begin: () => ({ mode: 'idle', since: 0, tick: 0, turn: 0, him: [0, 0, 0], from: [0, 0, 0], horn: 0, times: 0, night: false }),
  step(me, s) {
    me.tick = s.tick
    me.night = (s.night ?? 0) > 0.5
    const r = s.ride
    me.him = s.fall ? s.fall.him.at : [r.at[0], r.at[1] + 2.4, r.at[2]]
    const f = flockOf(s)
    const t = secs(me)
    const onDock = r.at[2] < DOCK.top && r.at[2] > DOCK.end - 1 && Math.abs(r.at[0] - DOCK.x) < 7 && r.at[1] > 1.5
    const far = Math.hypot(r.at[0] - ROCK.x, r.at[2] - ROCK.z)
    // Not while he rolls over it: then he comes by its eye.
    me.peek = clamp((me.peek ?? 0) + (me.mode === 'floats' && t > 1.4 && s.rail?.id !== ALONG.id ? 1 / 70 : -1 / 50))
    // The last one is on its way down already.
    const falls = !!f && !f.row.tock && !f.row.up && (f.row.runs.at(-1)?.at ?? 0) >= MANY - 1
    const awe = me.mode === 'hush' || me.mode === 'bend' || me.mode === 'topple'
    if ((falls || awe) && r.kind === 'wheel') awed(s, r, awe)
    if (!awe && s.act?.kind === 'lookUp' && far < 60) s.act = null
    switch (me.mode) {
      case 'idle':
        // Knocked just now; or he comes back while they all still lie there.
        if (f?.row.tock && (s.tick - f.row.tock < 30 || (onDock && far < 34 && f.row.kind !== 4))) {
          me.turn = (me.turn + t / ROUND * TAU) % TAU
          go(me, s.tick - f.row.tock < 30 ? 'hush' : 'bend')
        }
        break
      case 'hush':
        if (t < T.hush) break
        me.turn = 0
        if (f?.row.kind === 4 && f.row.tock) {
          go(me, 'topple')
          say(s, 'creak', 5, me.him, 1, 'topple')
          break
        }
        go(me, 'bend')
        say(s, 'creak', 3, me.him)
        break
      case 'topple':
        if (t < T.topple) break
        go(me, 'floats')
        say(s, 'flop', 5, [ROCK.x, 0, ROCK.z - 20])
        if (f) clack(s, f)
        // Whoever was in its way is thrown aside.
        if (Math.abs(r.at[0] - ROCK.x) < 7 && r.at[2] < ROCK.z - 1 && r.at[2] > ROCK.z - 36 && r.at[1] < 9 && !s.fall && !s.rail && !s.held)
          throwHim(s, [r.at[0] < ROCK.x ? -9 : 9, 10, 0], true)
        break
      case 'floats':
        if (t > 0.6 && r.kind === 'wheel' && !s.fall && !s.rail && !s.held && !r.air && r.v > 0.5 && Math.sin(r.yaw) > 0.5
          && Math.abs(r.at[2] - GETS_ON.z) < GETS_ON.reach && Math.abs(r.at[0] - ROCK.x) < 3.6 && r.at[1] > 1.4) {
          const [x, y, z] = ALONG.points[0]!
          s.rail = { id: ALONG.id, along: 0, v: Math.max(4, r.v), back: false, since: s.tick, off: [r.at[0] - x, r.at[1] - y, r.at[2] - z] }
          say(s, 'rail', 3, r.at, 1, ALONG.id)
        }
        if (s.rail?.id === ALONG.id || (!f?.row.up && (t < 50 || onDock))) break
        go(me, 'getsup')
        break
      case 'getsup':
        if (t < T.gets) break
        me.turn = 0
        go(me, 'idle')
        break
      case 'bend':
        if (t < T.bend) break
        go(me, 'wait')
        say(s, 'plonk', 3, atIn(setOf(me).jaw, TONGUE[0]!))
        if (f) clack(s, f)
        break
      case 'wait': {
        const tip = atIn(setOf(me).jaw, TONGUE[1]!)
        const near = Math.hypot(r.at[0] - tip[0], r.at[2] - tip[2])
        if (!s.fall && !s.rail && !s.held && r.kind === 'wheel' && onDock && near < 2.3) {
          me.from = r.at
          s.held = GIANT
          go(me, 'scoop')
          say(s, 'gulp', 2, tip)
        } else if (t > 0.5 && !s.fall && !s.rail && !s.held && r.kind === 'wheel' && !r.air && r.at[1] > 1.4 && r.at[2] < tip[2] - 3 && far < ROCK.r + 1) {
          // He is on the rock, behind it: its other foot sends him round.
          me.from = r.at
          s.held = GIANT
          go(me, 'hop')
          say(s, 'boing', 3, r.at, 0.9)
        } else if (far > 62 || (t > 25 && !onDock)) {
          me.from = [0, 0, 0]
          go(me, 'rise')
        }
        break
      }
      case 'hop': case 'scoop': case 'lift': case 'toss': case 'top':
        if (r.kind === 'wheel') carry(me, s, r, t)
        break
      case 'slide':
        if (s.rail?.id === NECK.id) break
        me.from = [0, 20, 0]
        if (t > 1.5) go(me, 'rise')
        break
      case 'rise':
        if (t < T.rise) break
        me.turn = 0
        go(me, 'idle')
    }
  },
  // Somebody knocks: with a flamingo, or by running into its leg.
  hit(me, _i, hard, s) {
    if (me.mode !== 'idle' || hard < 0.8 || s.fall) return
    me.turn = (me.turn + secs(me, s.tick) / ROUND * TAU) % TAU
    go(me, 'hush')
    say(s, 'tock', 4, s.ride.at)
  },
  heard(me, s) {
    if (s.tick - me.horn < 150) return
    me.horn = s.tick
    say(s, 'shiphorn', 4, atIn(G, [9, 26, 0]))
  },
  body(me) {
    const f = base(me)
    // While somebody rolls over it there is nothing to bump into.
    const leg: Body = { shape: 'post', f: { ...f, o: atIn(f, [0, 6, 0]) }, half: [LEGS + 0.1, 6, LEGS + 0.1], floor: 'rubber' }
    return me.mode === 'floats' ? [leg, ...bodiesOf(f)] : [leg]
  },
  copies: (me) => [{ prop: TAPE, at: twelve([base(me)]), n: 1 }],
  draw(me, sink) {
    const { points, head, jaw, turn } = setOf(me)
    const horn = me.tick - me.horn < 100 && me.horn ? Math.sin(((me.tick - me.horn) / 100) * Math.PI) ** 0.4 * 0.5 : 0
    const far = Math.hypot(me.him[0] - head.o[0], me.him[1] - head.o[1], me.him[2] - head.o[2]), [left, up] = bearing(within(head, turned(MIDDLE, 0)), me.him)
    // On its round it looks ahead; lying there it still goes round, and so do its eyes.
    const round = me.tick / 60 * 1.6, gaze: [number, number] = me.mode === 'idle' ? [0, 0] : me.mode === 'floats' && far > 24 && !((me.peek ?? 0) > 0.6) ? [Math.cos(round), Math.sin(round)] : [clamp(left / 0.7, -1, 1), clamp(up / 0.6, -1.1, 1.1)]
    giantOf(sink, base(me), points, turn, head, horn ? within(jaw, turned([0, 0, 0], 0, 0, -horn)) : jaw, { gaze, lamp: Number(me.night) })
    // It is a lighthouse after all.
    if (me.night) for (const e of EYES) beam(sink, within(head, e))
  },
}
/** The middle of its head, in the frame of it. */
const MIDDLE: V3 = [2.7, 1, 0]
/** What floats in the bay after it. */
export function drifters(s: State, out: Bird[]): void {
  const me = s.cast[GIANT] as Giant | undefined
  if (me?.mode === 'floats') floats(s, secs(me, s.tick) - 0.4, 1, out)
  else if (me?.mode === 'getsup') floats(s, 99, 1 - secs(me, s.tick) / 2, out)
}
const own = new Sink()
/** The sombrero. It was made for this head; he gets it when he has landed on the nose. */
export const SOMBRERO: FindHow = {
  on: GIANT, at: [0, 900, 0], large: 4,
  given(s) {
    const me = s.cast[GIANT] as Giant | undefined
    return me?.mode === 'top' && secs(me, s.tick) > 0.3 ? atIn(setOf(me).head, [2.4, 4.4, 0]) : null
  },
  draws(sink, s, shot) {
    const me = s.cast[GIANT] as Giant | undefined
    if (!me) return
    if (!own.n) hatOf('sombrero').draw(own)
    const f = within(setOf(me).head, turned([2.25, 3.05, 0], 0, 0, 0.1))
    sticker(sink, own, f, 4, shot, Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2]))
  },
}

const LAMP = hex(0xffe98a)
/** A bundle of rays, each as thin at its end as a needle: between them one sees the sky. */
function beam(s: Sink, f: Frame): void {
  for (let i = 0; i < 6; i++) {
    const [long, wide, off] = i ? [58 + (i % 3) * 17, 0.62, 0.052 + (i % 2) * 0.02] : [112, 1.15, 0]
    const a = (i / 5) * TAU
    const g = within(f, turned([Math.cos(a) * off * 9, Math.sin(a) * off * 9, 0.3], Math.cos(a) * off, -Math.sin(a) * off))
    const p = (k: number, r: number, d: number): V3 => atIn(g, [Math.cos((k / 5) * TAU) * r, Math.sin((k / 5) * TAU) * r, d])
    for (let k = 0; k < 5; k++) {
      s.quad(p(k, wide * 0.55, 0), p(k + 1, wide * 0.55, 0), p(k + 1, wide, long * 0.3), p(k, wide, long * 0.3), f.y, LAMP, STUFF.glow)
      s.quad(p(k, wide, long * 0.3), p(k + 1, wide, long * 0.3), p(k + 1, 0, long), p(k, 0, long), f.y, LAMP, STUFF.glow)
    }
  }
}
const twelve = (f: readonly Frame[]): Float32Array => Float32Array.from(f.flatMap(({ o, x, y, z }) => [...o, ...x, ...y, ...z]))

/** From the planks into its beak, up, over, onto its nose. It moves him; he only holds on. */
function carry(me: Giant, s: State, r: Wheel, t: number): void {
  if (s.held !== GIANT) {
    me.from = [0, 20, 0]
    return go(me, 'rise')
  }
  const { head, jaw } = setOf(me)
  const seat = atIn(jaw, TONGUE.at(-1)!)
  const put = (at: V3, v: number, up: V3): void => {
    r.turn += v / 60
    Object.assign(r, { at, v: 0, side: 0, vy: 0, air: 0, lean: r.lean * 0.9, leanV: 0, yaw: Math.PI / 2, up, crouch: 0, danger: 0, trouble: 0, stuck: 0, wet: 0, floor: 'rubber' })
  }
  if (me.mode === 'hop') {
    const u = Math.min(1, t / T.hop)
    const to = atIn(jaw, TONGUE[1]!)
    const side = Math.sin(u * Math.PI)
    put([mix(me.from[0], to[0], u) + (me.from[0] < DOCK.x ? -5 : 5) * side, mix(me.from[1], to[1], u) + 3.5 * side, mix(me.from[2], to[2] + 0.6, u)], 6, [0, 1, 0])
    r.air = 10
    if (u < 1) return
    me.from = r.at
    go(me, 'scoop')
    say(s, 'gulp', 2, r.at)
  } else if (me.mode === 'scoop') {
    const u = rise(0, T.scoop, t)
    const on = atIn(jaw, along(TONGUE, Math.max(0, u * 1.25 - 0.25)))
    const k = Math.min(1, u * 4)
    put([mix(me.from[0], on[0], k), mix(me.from[1], on[1], k), mix(me.from[2], on[2], k)], 7 * (1 - u * 0.8), k < 1 ? [0, 1, 0] : jaw.y)
    if (t >= T.scoop) go(me, 'lift')
  } else if (me.mode === 'lift') {
    put(seat, 0, upright(jaw.y))
    if (t < T.lift) return
    me.from = seat
    go(me, 'toss')
    say(s, 'toss', 3, seat)
  } else if (me.mode === 'toss') {
    const u = Math.min(1, t / T.toss)
    const to = atIn(head, NOSE)
    put([mix(me.from[0], to[0], u), mix(me.from[1], to[1], u) + Math.sin(u * Math.PI) * 3.4, mix(me.from[2], to[2], u)], 9, [0, 1, 0])
    r.air = 10
    if (u < 1) return
    me.times++
    go(me, 'top')
    say(s, 'plop', 2, to)
    const f = flockOf(s)
    if (f) clack(s, f)
  } else {
    put(atIn(head, NOSE), 0, [0, 1, 0])
    r.lean = Math.sin(t * 2.3) * 0.05
    if (t < T.look || s.input.drive <= 0) return
    s.held = null
    s.rail = { id: NECK.id, along: 0, v: 2.5, back: false, since: s.tick, off: [0, 0, 0] }
    say(s, 'rail', 4, r.at, 1, NECK.id)
    go(me, 'slide')
  }
}
/** Half way to upright: he balances. */
const upright = (y: V3): V3 => {
  const v: V3 = [y[0] * 0.4, y[1] * 0.4 + 0.6, y[2] * 0.4]
  const l = Math.hypot(...v)
  return [v[0] / l, v[1] / l, v[2] / l]
}
