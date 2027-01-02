import { add, clamp, dice, mix3, mul, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { mix, rise } from '../../../land/noise'
import { throwHim } from '../../../ride/fling'
import { say } from '../../../ride/moments'
import { DT } from '../../../ride/tuning'
import type { Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { BARREL, HOIST } from './plan'
import { cap, each, GREY, HONEY, MOSS, moss, once, paler, place, ROCK, SILVER, skin, stone, WARM } from './timber'

// The rain barrel. He falls in out of the air; a wave goes over the rim; he is gone, and comes up again with a leaf on his helmet. Then it sets him down on the grass, before the tray that goes up.

const ID = 'hut.barrel'
/** Seconds: he goes down, is under, comes up like a cork, looks at you, and the water lifts him over the rim. */
const T = { down: 0.32, up: 0.95, there: 1.3, soon: 1.9, lifts: 2.9, over: 0.55 }
/** `since`: the tick he fell in, 0 for not; `goes`: the tick at which it lifts him out; `leaf`: how long he still has it on his head. */
interface Me { since: number; goes: number; leaf: number; hard: number; yaw: number }
const OUT = ((): V3 => unit([HOIST.x - BARREL.x, 0, HOIST.z + 13 - BARREL.z]))(), FACES = Math.PI / 2, LOOKS = -1.35
const age = (me: Me, s: State): number => (me.since ? (s.tick - me.since) * DT : -1)

/** How high the water stands there now, over its level. */
function wave(me: Me, s: State, r: number, a: number): number {
  const t = age(me, s), still = 0.05 * Math.sin(r * 2.6 - s.tick * 0.06) * (1 - r / BARREL.r)
  if (t < 0 || t > 6) return still
  const dies = Math.exp(-t * 1.05), ring = Math.sin(r * 1.5 - t * 8.5) * dies * 0.9, crown = Math.exp(-((r - t * 13) ** 2) / 3) * 1.6 * Math.exp(-t * 2)
  const pops = t > T.up - 0.1 ? Math.exp(-(t - T.up) * 3.5) * Math.sin(r * 2 - (t - T.up) * 11) * 0.7 : 0
  const lifts = me.goes && s.tick > me.goes - 24 ? rise(me.goes - 24, me.goes + 20, s.tick) * (1 - rise(me.goes + 30, me.goes + 60, s.tick)) * 1.5 * clamp(0.4 + 0.6 * Math.cos(a - Math.atan2(OUT[2], OUT[0]))) : 0
  return still + ring + crown + pops + lifts
}
const level = (me: Me, s: State): number => { const t = age(me, s); return BARREL.water - (t > 0.2 && t < 6 ? 0.9 * rise(0.2, 0.7, t) * (1 - rise(4, 6, t)) : 0) }

export function barrel(site: Site): void {
  site.actor<Me>({
    id: ID, at: [BARREL.x, BARREL.water, BARREL.z], wakes: 170, seen: 130, sudden: true,
    begin: () => ({ since: 0, goes: 0, leaf: 0, hard: 0, yaw: 0 }),
    step(me, s) {
      const r = s.ride, [x, y, z] = r.at, far = Math.hypot(x - BARREL.x, z - BARREL.z)
      if (me.leaf && (--me.leaf <= 0 || s.fall)) me.leaf = 0
      if (r.kind !== 'wheel') return
      if (s.held !== ID) {
        if (me.since && s.tick - me.since > 400) me.since = 0
        if (s.held || s.rail || far > BARREL.r - 0.4 || y > BARREL.water + 0.4 || y < BARREL.foot || (r.vy > 0 && me.since)) return
        // He falls in.
        s.fall = null
        s.held = ID
        s.act = null
        Object.assign(me, { since: s.tick, goes: 0, leaf: 0, hard: clamp(-r.vy / 24, 0.4, 1), yaw: r.yaw })
        say(s, 'splash', 4, [BARREL.x, BARREL.water, BARREL.z], 1, 'barrel')
        return
      }
      const t = age(me, s), top = level(me, s)
      const at = (dy: number, out = 0): V3 => [mix(x, BARREL.x + OUT[0] * out, 0.16), top + dy, mix(z, BARREL.z + OUT[2] * out, 0.16)]
      Object.assign(r, { v: 0, side: 0, vy: 0, lean: 0.08 * Math.sin(s.tick * 0.07), leanV: 0, air: 0, crouch: 0, wait: null, wet: 0, up: [0, 1, 0] as V3, danger: 0, trouble: 0, shift: 0, help: 60, soft: undefined, carried: null })
      if (t < T.up) r.at = at(-5.4 * rise(0, T.down, t))
      else if (!me.goes) {
        // Up like a cork, down again, and he bobs.
        const u = t - T.up
        if (u < DT * 1.5) { me.leaf = 480; say(s, 'up', 3, r.at, 1); say(s, 'splash', 2, r.at, 0.5) }
        r.at = at(-0.45 + 2.1 * Math.exp(-u * 3.6) * Math.cos(u * 8.5) - 4.2 * Math.exp(-u * 16) + 0.12 * Math.sin(s.tick * 0.09))
        if (u > 0.12 && !s.act) s.act = { kind: 'look', tick: s.tick }
        if (t > T.lifts || (t > T.soon && s.input.drive > 0)) { me.goes = s.tick + 14; s.act = null; say(s, 'rises', 2, r.at, 1) }
      } else {
        // The water takes him to the rim and over it.
        const u = clamp((s.tick - me.goes + 14) / (T.over * 60))
        r.at = at(mix(-0.45, 2.3, rise(0, 1, u)), (BARREL.r - 0.2) * u ** 1.5)
        if (u >= 1) {
          s.held = null
          throwHim(s, [OUT[0] * 2.3, 2.6, OUT[2] * 2.3], true)
          say(s, 'splash', 2, r.at, 0.6)
          return
        }
      }
      // He comes up as he went down, his face to whoever looks; and turns to where it goes on as it lifts him.
      const to = me.goes ? FACES : LOOKS, turn = Math.atan2(Math.sin(to - r.yaw), Math.cos(to - r.yaw))
      if (t > T.down) r.yaw += clamp(turn, -0.13, 0.13)
    },
    draw(me, sink, s) {
      water(sink, me, s)
      splashes(me, s)
      const r = s.ride
      if (me.leaf && r.kind === 'wheel' && !s.fall && !(s.hats.length > 0)) {
        // Wet, it sticks to the helmet; when he gets faster the wind takes it.
const goes = clamp(1 - me.leaf / 90), up = r.up, fore = s.held === ID ? -0.12 : 0.3, tip: V3 = [r.at[0] + up[0] * 3.74 + Math.cos(r.yaw) * fore, r.at[1] + up[1] * 3.74, r.at[2] + up[2] * 3.74 - Math.sin(r.yaw) * fore], yaw = r.yaw + 0.7 + goes * 5
        leaf(sink, { ...turned(add(tip, [-Math.cos(r.yaw) * goes * 5, goes * 2.4 - goes * goes * 1.5, Math.sin(r.yaw) * goes * 5]), yaw, 0.12, -0.1 + goes * 3) }, 1.55, [0.5, 0.6, 0.16])
      }
    },
  })
}
const WATER: RGB = [0.2, 0.27, 0.22]
function water(sink: Sink, me: Me, s: State): void {
  const y = level(me, s), rows: V3[][] = [0, 0.22, 0.45, 0.68, 0.86, 1].map((u) => Array.from({ length: 22 }, (_, j): V3 => { const a = (j / 22) * Math.PI * 2, r = u * (BARREL.r - 0.35); return [BARREL.x + Math.cos(a) * r, Math.max(y + wave(me, s, r, a), BARREL.foot + 3), BARREL.z + Math.sin(a) * r] }))
  skin(sink, rows, WATER, ALP.dew)
  for (let i = 0; i < 4; i++) {
    const a = i * 2.2 + s.tick * 0.0016 * (i % 2 ? 1 : -0.7), r = 1.6 + 0.8 * i
    if (i === 0 && me.leaf) continue
    leaf(sink, turned([BARREL.x + Math.cos(a) * r, y + wave(me, s, r, a) + 0.06, BARREL.z + Math.sin(a) * r], a * 2, 0.05, 0.04), 1.1 + 0.25 * i, i % 2 ? [0.5, 0.52, 0.16] : [0.36, 0.5, 0.15])
  }
}
/** A leaf of the apple tree: folded along its rib. Its middle at the origin, its tip along x. */
export function leaf(s: Sink, f: Frame, long: number, c: RGB): void {
  const half = [[-0.5, 0], [-0.32, 0.2], [0, 0.3], [0.3, 0.2], [0.52, 0]] as const
  for (const k of [1, -1]) for (let i = 1; i < half.length; i++) {
    const [[x0, w0], [x1, w1]] = [half[i - 1]!, half[i]!], at = (x: number, w: number): V3 => place(f, [x * long, w * long * 0.3 - x * x * long * 0.22, w * k * long])
    s.quad(at(x0, 0), at(x1, 0), at(x1, w1), at(x0, w0), unit(add(f.y, f.z, -0.3 * k)), i % 2 ? c : paler(c, 1.1), ALP.leaf)
  }
}
const FOAM: RGB = [0.93, 0.98, 1]
/** What flies when he falls in, when he comes up, and when it lifts him over the rim. */
function splashes(me: Me, s: State): void {
  const t = age(me, s)
  if (t < 0 || t > 5) return
  const burst = (from: number, n: number, out: number, high: number, thick: number, only = false, large = 0.6): void => {
    const u = t - from
    if (u < 0 || u > 1.7) return
    for (let i = 0; i < n; i++) {
      const a = only ? Math.atan2(OUT[2], OUT[0]) + (dice(i * 3 + from) - 0.5) * 1.5 : i * 2.4, v = out * (0.45 + 0.75 * dice(i * 5 + from)), vy = high * (0.4 + 0.8 * dice(i * 7 + from)), r = 1 + v * u, y = BARREL.water + 0.6 + vy * u - 7.25 * u * u
      if (y < BARREL.foot || (r < BARREL.r + 0.3 && y < BARREL.water)) continue
      const go: V3 = [Math.cos(a) * v, vy - 14.5 * u, Math.sin(a) * v], k = 0.09
      soft({ at: [BARREL.x + Math.cos(a) * r, y, BARREL.z + Math.sin(a) * r], size: large * (0.55 + 0.6 * dice(i)) * (0.7 + 0.5 * u), tint: FOAM, thick: thick * (1 - u / 1.7), odd: dice(i * 11), way: mul(go, k), kind: 'water' })
    }
  }
  // First a crown of sheets, then a rain of drops that hang in the light, and a pillar in the middle where he went in.
  burst(0.02, 22, 6.2 * me.hard, 11 * me.hard, 1, false, 1.15)
  burst(0.05, 70, 6.8 * me.hard, 17 * me.hard, 1, false, 0.3)
  burst(0.12, 26, 0.8, 20 * me.hard, 1, false, 0.55)
  burst(T.up, 16, 4, 6.5, 0.9, false, 0.7)
  burst(T.up + 0.03, 34, 4.8, 9, 1, false, 0.26)
  if (me.goes) burst((me.goes - me.since) * DT + 0.1, 26, 6.4, 4, 1, true)
}

/** Its staves, four hoops of hazel, and the flat stones it stands on. */
export function* staves(site: Site): Generator<void, void, void> {
  const { x, z, foot, rim, r } = BARREL, high = rim - foot, o: V3 = [x, (foot + rim) / 2, z], N = 21
  const wide = (u: number): number => r * (0.9 + 0.17 * Math.sin(Math.PI * (0.12 + 0.76 * u)))
  /** The damp climbs in them from below, in each one to another height, and fades out: all to one height it had been a band of glass round the foot of the barrel (two art directors, 2027-01-02). */
  const shape = (s: Sink, sides: number, steps: number): void => {
    for (let i = 0; i < sides; i++) {
      const [a, b] = [i + 0.02, i + 0.98].map((v) => (v / sides) * Math.PI * 2), /* Cooped level, and worn since: as unlike as pickets its rim had teeth (an art director, 2027-01-02). */ up = 0.09 * (dice(i) - 0.5), c = each(mix3(SILVER, [0.3, 0.28, 0.2], 0.35), i, 0.2)
      const damp = 0.1 + 0.15 * dice(i + 90), us = [0, 0.3, 0.55, 0.78, 1].map((k) => k * damp).concat(Array.from({ length: steps - 1 }, (_, k) => 0.34 + (0.66 * (k + 1)) / (steps - 1))), wet = mix3(c, MOSS, 0.4)
      const rows = us.map((u): V3[] => { const w = wide(u), y = foot + (high + up) * u, p = (ang: number, q: number): V3 => [x + Math.cos(ang) * q, y, z + Math.sin(ang) * q]; return [p(b!, w - 0.02), p((a! + b!) / 2, w + 0.06), p(a!, w - 0.02), p(a!, w - 0.62), p(b!, w - 0.62)] })
      skin(s, rows, (k) => (k < 4 ? mix3(c, [wet[0] * 0.7, wet[1] * 0.7, wet[2] * 0.7], [1, 0.72, 0.4, 0.14][k]!) : c), ALP.beam)
      cap(s, rows.at(-1)!, [0, 1, 0], mix3(c, HONEY, 0.15), ALP.cut)
    }
  }
  once(site, 'barrel', o, 0, Math.PI / 2, (s) => shape(s, N, 5), { seen: 500 })
  yield
  site.draw((s) => {
    for (const u of [0.08, 0.27, 0.72, 0.93]) {
      const w = wide(u) + 0.08, y = foot + high * u
      const rows = Array.from({ length: 33 }, (_, i): V3[] => { const a = (i / 32) * Math.PI * 2, q = (dy: number, dr: number): V3 => [x + Math.cos(a) * (w + dr), y + dy + 0.05 * Math.sin(a * 3), z + Math.sin(a) * (w + dr)]; return [q(0.42, 0), q(0.3, 0.2), q(-0.3, 0.2), q(-0.42, 0)] })
      skin(s, rows, each([0.4, 0.3, 0.2], u * 100, 0.1), ALP.beam, false)
    }
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; stone(s, turned([x + Math.cos(a) * 4.3, foot - 0.75, z + Math.sin(a) * 4.3], -a, 0, 0.04 * (dice(i) - 0.5)), [2, 0.85, 1.9], each(mix3(ROCK, WARM, dice(i + 4)), i), i + 700, { stuff: ALP.rock, square: 0.14 }) }
    for (let i = 0; i < 12; i++) { const a = i * 2.4; moss(s, turned([x + Math.cos(a) * 5.6, foot - 0.2, z + Math.sin(a) * 5.6], i), 0.7 + 0.5 * dice(i), 0.4, i + 30, each(MOSS, i, 0.2)) }
  }, { seen: 300 })
  // One bumps into it from outside, and falls into it from above.
  site.draw((s) => {
    const rows = [0, 0.5, 1].map((u) => Array.from({ length: 14 }, (_, j): V3 => { const a = -(j / 14) * Math.PI * 2; return [x + Math.cos(a) * wide(u), foot + high * u - (u ? 0 : 1.5), z + Math.sin(a) * wide(u)] }))
    skin(s, rows, GREY, ALP.beam)
  }, { solid: 'only', floor: 'wood' })
}
