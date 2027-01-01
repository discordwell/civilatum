import { dot, mix3, sub, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { mix, rise } from '../../../land/noise'
import { throwHim } from '../../../ride/fling'
import { say } from '../../../ride/moments'
import { board, lineOf } from '../../../ride/rails'
import { DT, G as DOWN, clamp, wrap } from '../../../ride/tuning'
import type { Actor, Many, Prop, Rail, Site, State } from '../../../types'
import { bell } from '../../bells'
import { poleAt, POLES } from './beds'
import { CROWS, HIP, NECK, WING } from './crow'
import { AHEAD, CAN, CROW, dir, from, ground, put, RUN } from './lay'
import { parasol, stalk } from './leaves'
import { armAt, BRIM, FOOT, hatAt, him } from './scarecrow'
import { inCan, THROUGH } from './tools'

// What there is to do in the garden: a leaf throws him up onto the string, along that he balances to the scarecrow's arm, where a crow makes room for him, one step at a time; and on top of the hat hangs the bell.

/** The twelve numbers of a frame that is turned by `yaw`, nodded and rolled, and squeezed along its height. */
export function frame(o: V3, yaw: number, nod = 0, roll = 0, size = 1, squeeze = 1): number[] {
  const [cy, sy, cn, sn, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(nod), Math.sin(nod), Math.cos(roll), Math.sin(roll)]
  // x ahead, y up, z to the right: nodding turns ahead down, rolling turns up to the right.
  const ahead: V3 = [cy * cn, -sn, -sy * cn], right: V3 = [sy, 0, cy], up: V3 = [cy * sn, cn, -sy * sn]
  const y: V3 = [up[0] * cr + right[0] * sr, up[1] * cr, up[2] * cr + right[2] * sr], z: V3 = [right[0] * cr - up[0] * sr, -up[1] * sr, right[2] * cr - up[2] * sr]
  return [...o, ...ahead.map((v) => v * size), ...y.map((v) => v * size * squeeze), ...z.map((v) => v * size)]
}
export const copy = (prop: Prop, numbers: readonly number[][]): Many => ({ prop, at: Float32Array.from(numbers.flat()), n: numbers.length })

// ---- the string

const Y = 10.2, SAG = 0.42, BESIDE = 0.8
/** From pole to pole on the right side of the nave, and from the last one up to the end of his arm. It runs along their outer side: there they lean away from whoever goes on it, and inside they would go through him. */
const KNOTS: readonly V3[] = [...POLES.s.map((s, i): V3 => { const u = (Y - 0.4 + i * 0.6) / POLES.high, p = poleAt(s, 1, u), d = dir(0, 0, BESIDE); return [p[0] + d[0], p[1] + 0.2, p[2] + d[2]] }), him(CROW.reach + 0.7, armAt(CROW.reach) - 0.05, -0.5)]
/** Where he goes along it: between two poles it gives under him. */
/** And how it goes on along his arm: whoever comes off the string looks the way the arm goes. */
const ONTO: readonly V3[] = [[10.9, 0.05], [9.6, 0], [8.2, 0]].map(([t, b]) => him(t!, armAt(t!) + 0.04, b))
const WAY: V3[] = [...KNOTS.flatMap((a, i) => { const b = KNOTS[i + 1]; return b ? Array.from({ length: 7 }, (_, k): V3 => { const u = k / 7, m = mix3(a, b, u); return [m[0], m[1] - 4 * SAG * u * (1 - u), m[2]] }) : [a] }), ...ONTO]
export const STRING: Rail = { id: 'garden.string', kind: 'wire', points: WAY, reach: 2, speed: 0.8, keen: 0.42, both: true, floor: 'cloth' }
const TWINE = [0.6, 0.5, 0.33] as const
/** One length of it, a metre from x = 0 to 1. */
const CORD: Prop = { id: 'garden.cord', seen: 260, draw: (s) => stalk(s, [[0, 0, 0], [0.5, 0, 0], [1, 0, 0]], () => 0.14, TWINE, { round: 6, bits: 1, kind: 'husk' }) }
const KNOT: Prop = { id: 'garden.knot', seen: 160, draw: (s) => { for (let k = 0; k < 4; k++) stalk(s, Array.from({ length: 11 }, (_, i): V3 => { const a = (i / 10) * Math.PI * 2; return [Math.cos(a) * 0.44, k * 0.21 + 0.05 * Math.sin(a * 2), Math.sin(a) * 0.44] }), () => 0.12, TWINE, { round: 5, bits: 1, kind: 'husk' }); stalk(s, [[0.4, 0.3, 0], [0.7, -0.2, 0.1], [0.62, -0.9, 0.2]], () => 0.1, TWINE, { round: 5, bits: 2, kind: 'husk', sway: (u) => 0.2 * u }) } }
interface StringMe { dip: number; v: number; at: number }
const string: Actor<StringMe> = {
  id: 'garden.twang', at: KNOTS[2]!, wakes: 90, seen: 260,
  begin: () => ({ dip: 0, v: 0, at: 1.5 }),
  step(me, s) {
    const mine = s.rail?.id === STRING.id ? s.rail : null
    if (mine) {
      // Between which two poles he is, and how far: the last length of it is twice as long as the others.
      const onward = mine.along > lineOf(STRING).long - 4.2
      let [far, f] = [Infinity, KNOTS.length]
      for (let i = 1; !onward && i < KNOTS.length; i++) { const [a, b] = [KNOTS[i - 1]!, KNOTS[i]!], [x, z] = [b[0] - a[0], b[2] - a[2]], u = clamp(((s.ride.at[0] - a[0]) * x + (s.ride.at[2] - a[2]) * z) / (x * x + z * z)), d = Math.hypot(a[0] + x * u - s.ride.at[0], a[2] + z * u - s.ride.at[2]); if (d < far) [far, f] = [d, i - 1 + u] }
      if (Math.floor(f) !== Math.floor(me.at) && s.tick - mine.since > 10) say(s, 'creak', 1, s.ride.at, 0.35)
      me.at = clamp(f, 0.01, KNOTS.length - 1.01)
      me.dip = f > KNOTS.length - 1 ? 0 : 1
      me.v = 0
      return
    }
    // Let go it swings, and comes to rest.
    me.v += (-me.dip * 160 - me.v * 2.6) * DT
    me.dip += me.v * DT
  },
  draw() {},
  copies(me) {
    const out: number[][] = [], piece = (a: V3, b: V3): void => { const d = sub(b, a), l = Math.hypot(...d), x = unit(d), z = unit([-d[2], 0, d[0]]), y: V3 = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]]; out.push([...a, x[0] * l, x[1] * l, x[2] * l, ...y, ...z]) }
    for (let i = 0; i + 1 < KNOTS.length; i++) {
      const [a, b] = [KNOTS[i]!, KNOTS[i + 1]!], own = Math.floor(me.at) === i, u = own ? me.at - i : 0.5
      // Where he stands it has a corner; where he is not it hangs a hand's breadth.
      const deep = own ? 4 * SAG * u * (1 - u) * me.dip + 0.2 * (1 - Math.abs(me.dip)) : 0.2, m = mix3(a, b, u), mid: V3 = [m[0], m[1] - deep - 0.13, m[2]]
      const low = (p: V3): V3 => [p[0], p[1] - 0.13, p[2]]
      for (const [p, q] of [[low(a), mid], [mid, low(b)]] as const) { const h = mix3(p, q, 0.5), bend = own && me.dip > 0.8 ? 0.02 : 0.05, c: V3 = [h[0], h[1] - bend, h[2]]; piece(p, c); piece(c, q) }
    }
    return [copy(CORD, out)]
  },
}

// ---- the leaf that throws him

/** Its middle, and where it throws him: onto the beginning of the string. */
const LEAP = { s: -31.6, t: 6.9, r: 2.4 } as const
const LEAPS = put(LEAP.s, LEAP.t)
const SPRUNG: Prop = { id: 'garden.sprung', seen: 200, draw: (s) => parasol(s, 0, 2, 1.5) }
interface LeapMe { hit: number; from: V3; go: readonly [number, number]; up: number; time: number; dip: number; v: number }
const leaper: Actor<LeapMe> = {
  id: 'garden.leaf', at: LEAPS, wakes: 60, seen: 200,
  begin: () => ({ hit: 0, from: [0, 0, 0], go: [0, 0], up: 0, time: 0, dip: 0, v: 0 }),
  step(me, s, w) {
    const r = s.ride, to = WAY[0]!
    if (r.kind !== 'wheel') return
    if (me.time) {
      const t = (s.tick - me.hit) * DT
      if (s.fall || s.rail) me.time = 0
      else if (t >= me.time) { me.time = 0; Object.assign(r, { at: to, yaw: AHEAD, lean: 0, leanV: 0, side: 0 }); board(w, s, STRING.id, 4.2); return }
      else {
        // No wind and no key takes him from his way.
        r.at = [me.from[0] + me.go[0] * t, me.from[1] + me.up * t - (DOWN * t * t) / 2, me.from[2] + me.go[1] * t]
        r.yaw = wrap(r.yaw + clamp(wrap(AHEAD - r.yaw), -0.07, 0.07))
        Object.assign(r, { v: Math.hypot(...me.go), side: 0, vy: me.up - DOWN * t, lean: r.lean * 0.9, leanV: r.leanV * 0.7, air: 14 })
      }
    }
    me.v += (-me.dip * 210 - me.v * 5) * DT
    me.dip += me.v * DT
    if (me.time || s.fall || s.held || s.rail || r.air || Math.hypot(r.at[0] - LEAPS[0], r.at[2] - LEAPS[2]) > LEAP.r - 0.7 || r.at[1] > LEAPS[1] + 1.6 || Math.abs(r.v) < 1) return
    const top = to[1] + 1.5, up = Math.sqrt(2 * DOWN * (top - r.at[1])), time = up / DOWN + Math.sqrt((2 * (top - to[1])) / DOWN)
    Object.assign(me, { hit: s.tick, from: r.at, go: [(to[0] - r.at[0]) / time, (to[2] - r.at[2]) / time] as const, up, time, dip: 1, v: -4 })
    throwHim(s, [me.go[0], up, me.go[1]], true)
    say(s, 'leafThrows', 3, r.at, 1)
  },
  draw() {},
  copies: (me) => [copy(SPRUNG, [frame([LEAPS[0], LEAPS[1] - 0.25, LEAPS[2]], AHEAD + 2.4, 0.16 * me.dip, 0, 1.06, clamp(1 - 0.72 * me.dip, 0.2, 1.5))])],
}

// ---- the crow

/** `t`: where on the arms she stands, metres to the right; `steps`: how far she has gone sideways; `flies`: since which tick, from where, to where, `u` how far; `eye`: 1 she looks with the one on his side, -1 with both; `said`: when she has last cawed. */
interface CrowMe { t: number; steps: number; flies: number; from: number; to: number; u: number; down: number; eye: 1 | -1; since: number; turn: number; nod: number; said: number; age: number }
const HOME = 6.4, FLIGHT = 1.2
/** Nearer to his neck she does not go, nor farther out than that; and so much room she wants. */
const WALK = { in: 3.9, out: 10, room: 4.4 } as const
const caw = (me: CrowMe, s: State): void => { me.said = s.tick; say(s, 'caw', 2, him(me.t, CROW.arm + 5), 1) }
const crow: Actor<CrowMe> = {
  id: 'garden.crow', at: him(0, CROW.arm), wakes: 140, seen: 420,
  begin: () => ({ t: HOME, steps: 0, flies: 0, from: 0, to: 0, u: 0, down: 0, eye: 1, since: 0, turn: 0, nod: 0, said: -999, age: 999 }),
  step(me, s) {
    me.age = s.tick - me.said
    const r = s.ride, rel = sub(r.at, FOOT), his = dot(rel, dir(0, 0, 1)), at = him(me.t, CROW.arm + 5), near = Math.hypot(...sub(r.at, at)) < 46
    // She looks at him with the eye on his side, thinks about it, and then with both, down her beak. A bird's head does not turn, it is somewhere else.
    if (s.tick - me.since > 100 + 70 * Math.abs(Math.sin(s.tick * 0.013))) { me.eye = me.eye > 0 ? -1 : 1; me.since = s.tick }
    const there = wrap(Math.atan2(at[2] - r.at[2], r.at[0] - at[0]) - (AHEAD + Math.PI)), to = near ? (me.eye > 0 ? there - 1.05 * Math.sign(there) : there) : 0.7 * Math.sin(s.tick * 0.011) + 0.5 * me.eye
    me.turn += clamp(clamp(to, -1.95, 1.95) - me.turn, -0.28, 0.28)
    me.nod += ((me.age < 46 ? -0.3 - 0.25 * Math.sin(me.age * 0.27) : clamp((at[1] - r.at[1] - 2.5) / 30, -0.4, 0.55)) - me.nod) * 0.25
    if (me.flies) {
      me.u = clamp(((s.tick - me.flies) * DT) / FLIGHT)
      if (me.u >= 1) Object.assign(me, { t: me.to, flies: 0, down: s.tick })
      return
    }
    // Not before he is on his arm: as long as he comes along the string she only looks.
    if (rel[1] < CROW.arm - 3 || Math.abs(his) > CROW.reach + 2 || Math.abs(dot(rel, dir(1, 0, 0))) > 4) {
      if (me.t < 0 && Math.hypot(rel[0], rel[2]) > 30) Object.assign(me, { flies: s.tick, from: me.t, to: HOME, u: 0 })
      return
    }
    const side = me.t < 0 ? -1 : 1, out = Math.abs(me.t), he = his * side
    // Comes he from outside, she steps in; stands he inside, she steps out: the faster the faster he comes.
    const want = clamp(he > out ? Math.min(out, he - WALK.room) : he > out - WALK.room ? Math.max(out, he + WALK.room) : out, WALK.in, WALK.out), gap = want - out
    if (Math.abs(gap) > 0.02) {
      const go = Math.sign(gap) * Math.min(clamp(Math.abs(gap) * 4, 1.2, 7) * DT, Math.abs(gap)), before = Math.floor(me.steps / 0.8)
      me.t += go * side
      me.steps += Math.abs(go)
      if (Math.floor(me.steps / 0.8) !== before) say(s, 'tack', 1, him(me.t, CROW.arm), 0.4)
    }
    // And where there is no more room there is another arm.
    if (Math.abs(he - Math.abs(me.t)) < 2.7 && s.tick - me.down > 90) {
      Object.assign(me, { flies: s.tick, from: me.t, to: -side * HOME, u: 0 })
      say(s, 'flutter', 2, him(me.t, CROW.arm + 3), 0.8)
      if (me.age > 240) caw(me, s)
    }
  },
  // Whoever squeaks at her is answered.
  heard(me, s) { if (me.age > 60) caw(me, s) },
  where: (me) => him(me.t, CROW.arm),
  hears: 22,
  draw() {},
  copies: (me) => pose(me),
}
/** Where the pieces of her are. */
function pose(me: CrowMe): Many[] {
  const { u } = me, flies = me.flies > 0, t = flies ? mix(me.from, me.to, rise(0, 1, u)) : me.t, over = flies ? 4.6 * Math.sin(Math.PI * u) : 0, step = Math.sin((me.steps / 0.8) * Math.PI) * 0.35, foot = armAt(t) + 0.02, yaw = AHEAD + Math.PI, beat = Math.sin(u * 30)
  // She goes round behind the hat, and not over his head.
  const o = him(t, foot + over + Math.abs(step) * 0.35 - (flies ? 0.3 * beat : 0), flies ? 5 * Math.sin(Math.PI * u) : 0), lean = flies ? 0.35 * Math.sin(Math.PI * u) : 0, body = frame(o, yaw, lean, step * 0.2)
  const at = (p: V3): V3 => [0, 1, 2].map((k) => body[k]! + body[3 + k]! * p[0] + body[6 + k]! * p[1] + body[9 + k]! * p[2]) as unknown as V3
  const feet = [1, -1].map((side) => frame(at([HIP[0], flies ? 0.5 : side * step > 0 ? Math.abs(step) : 0, side * HIP[2]]), yaw + 0.1 * side, flies ? 0.9 : 0))
  // Two calls, one after the other, with her beak wide open.
  const calls = me.age < 15 || (me.age > 22 && me.age < 42)
  const wings = [1, -1].map((side) => { const f = frame(at([WING[0], WING[1], side * WING[2]]), yaw, lean, -side * (0.25 + 0.95 * beat)); return side > 0 ? f : f.map((v, i) => (i > 8 ? -v : v)) })
  return [copy(flies ? CROWS.air : CROWS.body, [body]), copy(calls ? CROWS.caws : CROWS.head, [frame(at(NECK), yaw + me.turn, me.nod + 0.05 * Math.sin(me.steps * 4), 0.24 * me.eye * (flies ? 0 : 1))]), copy(CROWS.foot, feet), ...(flies ? [copy(CROWS.wing, wings)] : [])]
}

// ---- the furrow

/** It is a groove, and a wheel stays in a groove: hands off he goes round its bends. Whoever steers goes where he likes. */
const groove: Actor<Record<string, never>> = {
  id: 'garden.groove', at: put(-6, 24), wakes: 70, seen: 1,
  begin: () => ({}),
  step(_me, s) {
    const r = s.ride
    if (r.kind !== 'wheel' || r.air || s.rail || s.fall || s.held || r.v < 3) return
    const [a, b] = from(r.at[0], r.at[2]), ahead = 2.5 + r.v * 0.35
    if (a < RUN[2]![0] || a > RUN.at(-1)![0] || Math.abs(r.at[1] - ground(a, b)) > 1.2) return
    // The nearest point of its middle, and from there the one he will be at in a moment.
    let [far, at, along] = [Infinity, 0, 0]
    for (let i = 1; i < RUN.length; i++) { const [[p, q], [e, f]] = [RUN[i - 1]!, RUN[i]!], [x, y] = [e - p, f - q], u = clamp(((a - p) * x + (b - q) * y) / (x * x + y * y)), d = Math.hypot(p + x * u - a, q + y * u - b); if (d < far) [far, at, along] = [d, i, u] }
    if (far > 5.2) return
    let left = ahead, i = at, u = along
    for (;;) { const [[p, q], [e, f]] = [RUN[i - 1]!, RUN[i]!], l = Math.hypot(e - p, f - q); if (left < l * (1 - u) || i === RUN.length - 1) { u = clamp(u + left / l); break } left -= l * (1 - u); i++; u = 0 }
    const [[p, q], [e, f]] = [RUN[i - 1]!, RUN[i]!], to = put(p + (e - p) * u, q + (f - q) * u), off = wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) - r.yaw)
    if (Math.abs(off) < 1 && Math.abs(s.input.lean ?? 0) < 0.1) r.yaw = wrap(r.yaw + clamp(off * 0.12, -0.026, 0.026))
    // So many have rolled here that it is as smooth as a slide, and goes downhill: nowhere in the garden is he as fast.
    if ((s.input.drive ?? 0) > 0 && far < 3 && r.v > 5) r.v += Math.max(0, 12.6 - r.v) * 0.8 * DT
  },
  draw() {},
}

// ---- the can

/** `last`: the tick at which it has thundered; `since`: since when he is in it. */
const drum: Actor<{ last: number; in: boolean }> = {
  id: 'garden.drum', at: inCan(CAN.long / 2), wakes: 40, seen: 40,
  begin: () => ({ last: -99, in: false }),
  step(me, s) {
    const on = s.rail?.id === THROUGH.id
    if (on && s.tick - me.last > 9) { me.last = s.tick; say(s, 'canRoll', 2, s.ride.at, me.in ? 0.8 : 1) }
    if (me.in && !on && !s.fall) say(s, 'canOut', 3, s.ride.at, 1)
    me.in = on
  },
  draw() {},
}

export function play(site: Site): void {
  site.rail(STRING)
  site.actor(string)
  for (const [i, k] of KNOTS.entries()) if (i < KNOTS.length - 1) site.put(KNOT, k[0] - dir(0, 0, BESIDE)[0], k[2] - dir(0, 0, BESIDE)[2], { y: k[1] - 0.5, abs: true, yaw: i * 1.3 })
  site.actor(leaper)
  // Only for whoever goes for it: from the gate the furrow begins as near.
  site.lure({ id: 'garden.leaf', far: 9, at: (s) => (s.rail || s.ride.at[1] > LEAPS[1] + 3 ? null : LEAPS) })
  site.actor(crow)
  site.actor(drum)
  site.actor(groove)
  // Along his arm, up over the shoulder onto the brim, and there he is under the bell.
  const arm = [CROW.reach, 9, 6, 4.4].map((t) => him(t, armAt(t) + 0.05)), brim = [BRIM * 0.92, 2.5].map((t) => him(t, hatAt(t, 0) + 0.05))
  site.spot('hat', him(0.95, 0, -0.3)[0], him(0.95, 0, -0.3)[2], AHEAD + 0.4, him(0, hatAt(0.95, -0.3) + 0.02)[1])
  site.way({ id: 'garden.arm', pull: 2.1, points: [...arm, ...brim] })
  // The furrow leads whoever does not steer, from the gate to the mouth of the can and out at the other end.
  site.way({ id: 'garden.furrow', pull: 6.5, points: [...RUN.map(([s, t]) => put(s, t, 0.05)), inCan(0.5, 0.3 - CAN.r), inCan(CAN.long, 0.3 - CAN.r), inCan(CAN.long + 5, -CAN.r)] })
  const top = him(0, CROW.brim + 4.3)
  // On a nail that somebody has driven in and bent, with a strap; on the sunny side of the stake, for on the other one it hung between him and the eye.
  site.draw((sink) => {
    const q = (back: number, up: number): V3 => { const d = dir(back, 0, 0); return [top[0] + d[0], top[1] + up, top[2] + d[2]] }
    stalk(sink, [q(-0.25, 0.06), q(0.5, 0.1), q(0.98, 0.16), q(1.1, 0.42)], () => 0.085, [0.3, 0.2, 0.15], { round: 8, bits: 3, kind: 'tin', blunt: true })
    for (const k of [1, -1]) stalk(sink, [0, 1, 2, 3, 4].map((i) => { const p = q(0.9, -0.34 + 0.62 * Math.sin((i / 4) * Math.PI)), d = dir(0, 0, k * 0.2 * Math.cos((i / 4) * Math.PI)); return [p[0] + d[0], p[1], p[2] + d[2]] as V3 }), () => 0.07, [0.34, 0.2, 0.12], { round: 6, bits: 2, kind: 'husk' })
  }, { seen: 260 })
  bell(site, { id: 'garden', at: [top[0] + dir(0.9, 0, 0)[0], top[1], top[2] + dir(0.9, 0, 0)[2]], note: 2 })
}
