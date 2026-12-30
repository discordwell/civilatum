import { add, atIn, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, wrap } from '../../../roll/math'
import { line } from '../../../roll/props/kit'
import { stuntCar } from '../../cast'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Body, type Site, type State } from '../../types'
import type { BoxState } from './box'
import { givesAt, inCanvas, jolt, TOP, WEST } from './canvas'
import { CANVAS, edge, GATE, LIP } from './plan'
import { C } from './shapes'

// The car that never came down. It has been bouncing since the last evening of the game: every five and a half seconds, sixty
// metres high, empty, one turn in the air, always on its wheels.

export const HOP = { every: 330, sinks: 15, high: 60 }
/** Whoever comes along the road outside sees 12 degrees up and no farther: for him it goes just so high, so many metres and more for each
 * metre he is away. In the lot, and from afar, it goes all the way. */
const SEEN = { least: 15, from: 1, more: 0.2 }
/** Somebody stands right under it: so near, and for so many ticks he lies there as flat as a sticker, on the canvas and on his way up. */
const UNDER = { near: 3.4, lies: 34, flat: 105 }
/** Where it comes down: the east half of the canvas. */
export const SPOT: readonly [number, number] = [CANVAS.x + 6.6, CANVAS.z]
/** Who stands on the canvas when it lands goes up this fast: at 30 on the box so high that he is just over its roof when both are at the top. */
const THROW = { low: 25, most: 43.4 }
const ROOF = 3.3
/** How far over its roof the tip of its aerial is, with something on it. */
export const AERIAL = 3.5

export interface SkyCarState {
  /** Ticks since it touched the canvas last. */
  t: number
  /** How often it has come down since he came. */
  times: number
  /** He stands on its roof: since when, and how far he still is above it. */
  on: number
  over: number
  /** How high it goes this time. */
  high: number
  /** He stood right under it as it came down, and it is not off him yet. */
  under: boolean
  /** How far it has turned with him, so that he sees all of the island from up there: once round a hop. */
  turned: number
}

/** How high its wheels are over the canvas, `t` ticks after it touched. */
export function height({ t, high }: Pick<SkyCarState, 't' | 'high'>): number {
  if (t < HOP.sinks) return -1.7 * Math.sin((Math.PI * t) / HOP.sinks)
  const u = (t - HOP.sinks) / (HOP.every - HOP.sinks)
  return 4 * high * u * (1 - u)
}
const yawAt = (me: SkyCarState): number => 0.35 * Math.sin(me.times * 2.4) + me.turned
const ROUND = (2 * Math.PI) / HOP.every
const frame = (me: SkyCarState) => {
  const u = clamp((me.t - HOP.sinks) / (HOP.every - HOP.sinks))
  // One turn, taken on its way up: at the top it is on its wheels again. With somebody on the roof it does without.
  // It lists a little from side to side under him.
  const list = me.on ? 0.07 * Math.sin(me.t * 0.045) : 0
  const flip = me.on ? 0 : ease((u - 0.04) / 0.36) * Math.PI * 2 * (me.times % 2 ? 1 : -1)
  const f = turned([SPOT[0], TOP + height(me), SPOT[1]], yawAt(me), list, flip)
  // Round its middle, not round its wheels.
  return { ...f, o: add(add(f.o, [0, 1, 0], 1.6), f.y, -1.6) }
}
/** How fast it goes up, m/s. */
const rises = ({ t, high }: SkyCarState): number => (height({ t: Math.min(HOP.every, t + 0.5), high }) - height({ t: Math.max(0, t - 0.5), high })) * 60

export const skyCar: Actor<SkyCarState> = {
  id: 'flips.car', at: [SPOT[0], TOP, SPOT[1]], wakes: 1200, seen: 1200,
  begin: () => ({ t: 0, times: 0, on: 0, over: 0, high: HOP.high, under: false, turned: 0 }),
  body(me): readonly Body[] {
    const f = frame(me)
    const v: V3 = [0, rises(me), 0]
    const roof: Body = { shape: 'box', f: { ...f, o: atIn(f, [0, ROOF - 0.25, 0]) }, half: [2.5, 0.25, 1.5], floor: 'metal', v }
    // High up it is only there for whoever stands on it: nobody shall be knocked aside who is on his way to its roof. And whoever is under it
    // it does not push aside, it flattens him.
    if (height(me) > 8 || me.under) return [me.on ? roof : { ...roof, half: [0.05, 0.05, 0.05] }]
    return [roof, { shape: 'box', f: { ...f, o: atIn(f, [0, 1.7, 0]) }, half: [2.4, 1, 1.4], floor: 'metal', v }]
  },
  step(me, s) {
    me.t += hurries(me, s)
    if (me.t >= HOP.every) {
      me.t = 0
      me.times++
      const [x, , z] = s.ride.at
      me.high = edge(x, z) < LIP ? HOP.high : clamp(SEEN.from + SEEN.more * Math.hypot(x - SPOT[0], z - SPOT[1]), SEEN.least, HOP.high)
      const box = s.cast['flips.box'] as BoxState | undefined
      const up = THROW.low + ((givesAt(box?.dial ?? 12).canvas - 1.1) / 0.31) * (THROW.most - THROW.low)
      const him = jolt(s, SPOT[0], SPOT[1], 30, me.under ? up * 0.86 : up, WEST, me.under ? UNDER.lies : 0)
      say(s, 'trampoline', him ? 3 : 1, [SPOT[0], TOP, SPOT[1]], 1, skyCar.id)
      if (him && me.under) {
        s.act = { kind: 'sticker', tick: s.tick, what: String(UNDER.flat) }
        say(s, 'flat', 4, s.ride.at, 1, skyCar.id)
      }
    }
    const falls = me.t > HOP.every / 2
    if (falls ? height(me) < 20 : me.t > 60) me.under = falls && stands(s)
    if (s.act?.kind === 'sticker' && s.act.what === String(UNDER.flat) && s.tick - s.act.tick >= UNDER.flat) s.act = null
    ride(me, s)
  },
  draw(me, sink, s, shot) {
    const f = frame(me)
    const far = Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2])
    const press = me.t < HOP.sinks ? 0.4 + 0.6 * Math.sin((Math.PI * me.t) / HOP.sinks) : 0.12
    stuntCar(sink, f, { far: far > 95 ? 1 : 0, fl: press, fr: press, bl: press, br: press, turn: s.tick * 0.09, honk: 0 })
    if (far < 200) {
      const bend = clamp(rises(me) * -0.012, -0.5, 0.5)
      line(sink, f, [-1.2, ROOF - 0.4, 0], [-1.2 + bend * 0.4, ROOF + AERIAL * 0.5, 0], 0.07, C.ink, 5)
      line(sink, f, [-1.2 + bend * 0.4, ROOF + AERIAL * 0.5, 0], [-1.2, ROOF + AERIAL - 0.25, 0], 0.05, C.ink, 5)
    }
    if (Math.hypot(SPOT[0] - shot.at[0], SPOT[1] - shot.at[2]) < 160) shadow(sink, me)
  },
}

/** Whoever comes along to the gate shall see it land, and all that comes of it, as soon as he is in: so many ticks after he has come through. */
const LANDS = 125
/** Ticks that go by for it in this one: 1; and while he is on his way to the gate it hangs in the air a little longer or falls a little sooner, which nobody can tell. */
function hurries(me: SkyCarState, s: State): number {
  const [x, , z] = s.ride.at, to = [GATE.x + 2 - x, GATE.z - 2 - z] as const, far = Math.hypot(...to), r = s.ride
  const goes = (Math.cos(r.yaw) * to[0] - Math.sin(r.yaw) * to[1]) * r.v / (far || 1)
  if (me.on || s.fall || far > 100 || far < 3 || goes < 2 || edge(x, z) < LIP) return 1
  const off = (((HOP.every - LANDS - (far / goes) * 60 - me.t) % HOP.every) + HOP.every * 1.5) % HOP.every - HOP.every / 2
  if (Math.abs(off) < 3 || s.tick % 3 === 0) return 1
  // Two at once, but never past one at which somebody waits for it (jury.ts).
  return off < 0 ? 0 : [0, 159, HOP.every - 1].includes(me.t) ? 1 : 2
}

/** On the canvas, right where it comes down. */
const stands = (s: State): boolean => !s.fall && !s.held && s.ride.air < 3 && Math.abs(s.ride.at[1] - TOP) < 0.8
  && inCanvas(s.ride.at[0], s.ride.at[2]) && Math.hypot(s.ride.at[0] - SPOT[0], s.ride.at[2] - SPOT[1]) < UNDER.near

/** He has come down on its roof, or jumps off it: as long as he keeps his feet it takes him along. */
function ride(me: SkyCarState, s: State): void {
  const r = s.ride
  const f = frame(me)
  const roof = atIn(f, [0, ROOF, 0])
  const [dx, dz] = [r.at[0] - roof[0], r.at[2] - roof[2]]
  // Along the car, and across it.
  const [u, v] = [dx * f.x[0] + dz * f.x[2], dx * f.z[0] + dz * f.z[2]]
  const over = Math.abs(u) < 2.7 && Math.abs(v) < 1.8
  if (!over || s.fall || s.held || r.kind !== 'wheel') return void (me.on = 0)
  if (me.on) {
    if (r.vy > 3 || r.air > 6) return void (me.on = 0)
    me.over *= 0.82
    me.turned += ROUND
    // Just up there he finds his feet in its middle; after that it is his own business.
    const k = s.tick - me.on < 60 ? 0.95 : 1
    const [c, n] = [Math.cos(ROUND) * k, Math.sin(ROUND) * k]
    const now = atIn(frame(me), [0, ROOF, 0])
    r.at = [now[0] + dx * c + dz * n, now[1] + me.over, now[2] - dx * n + dz * c]
    Object.assign(r, { vy: 0, air: 0, yaw: wrap(r.yaw + ROUND) })
    s.odd = { ...s.odd, sure: false }
    return
  }
  // From above; or at the top, where both of them hang in the air for a moment.
  const off = r.at[1] - roof[1]
  const top = Math.abs(rises(me)) < 9
  if (off > (top ? 3.4 : 1.5) || off < -0.9 || f.y[1] < 0.9 || (!top && r.vy - rises(me) > 1)) return
  me.on = s.tick
  // Never in it, or the roof would push him off to its side.
  me.over = Math.max(0, off)
  Object.assign(r, { vy: 0, air: 0, v: r.v * 0.4, side: 0, help: 30 })
  say(s, 'roof', 5, r.at, 1, skyCar.id)
}

/** It grows on the canvas for a second and a half before it lands. */
function shadow(s: Sink, me: SkyCarState): void {
  const left = HOP.every - me.t
  if (left > 95) return
  const u = 1 - left / 95
  const [n, r] = [18, 0.6 + 2.6 * u]
  const y = TOP + 0.05
  const ring = (k: number, q: number): V3 => [SPOT[0] + Math.cos((k / n) * Math.PI * 2) * q, y, SPOT[1] + Math.sin((k / n) * Math.PI * 2) * q]
  for (let k = 0; k < n; k++) {
    s.room(3)
    for (const p of [[SPOT[0], y, SPOT[1]] as V3, ring(k + 1, r), ring(k, r)]) s.corner(...p, 0, 1, 0, [0.62, 0.2, 0.12], STUFF.flat)
    // Round it a white line that closes in.
    const w = 3.4 + (1 - u) * 2.4
    if (k % 2) s.quad(ring(k, w), ring(k + 1, w), ring(k + 1, w + 0.22), ring(k, w + 0.22), [0, 1, 0], C.white, STUFF.flat)
  }
}

export const setSkyCar = (site: Site): void => site.actor(skyCar)
