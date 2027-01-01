import { mix3, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { mix, rise } from '../../../land/noise'
import { catchHim } from '../../../ride/fling'
import { say } from '../../../ride/moments'
import { DT, clamp, wrap } from '../../../ride/tuning'
import type { Actor, LooseKind, Many, Prop, Site } from '../../../types'
import type { BellMe } from '../../bells'
import { sheet } from '../../grown'
import { faceAt, SOFT, SUNFLOWERS, SUNHEAD } from './beds'
import { berry } from './fruit'
import { AHEAD, ground, on, path, put } from './lay'
import { stalk } from './leaves'
import { copy, frame } from './play'

// Who lives in the earth and on the leaves, and what answers him: a mole, a slug, a worm; strawberries that have come loose; drops that come down when he shakes a leaf; the salad that catches him; the sunflowers.

// ---- soft

/** So far above a leaf it has him, and from so far beside it. */
const HAS = { over: 3.4, beside: 7.5 } as const
interface DewMe { /** Where drops are falling, from how high, and since when. */ falls: { at: V3; tick: number; many: number }[]; last: number; caught: number }
const dew: Actor<DewMe> = {
  id: 'garden.dew', at: put(0, 0), wakes: 130, seen: 130, sudden: true,
  begin: () => ({ falls: [], last: 0, caught: 0 }),
  step(me, s) {
    if (me.falls.length && s.tick - me.falls[0]!.tick > 70) me.falls.shift()
    const f = s.fall
    if (f) {
      const { at, v } = f.him
      // In a salad nobody lies longer than he has to.
      if (f.caught && me.caught === f.tick && f.still <= s.tick && f.up > s.tick + 8) f.up = s.tick + 8
      if (f.caught || v[1] > -5 || me.caught === f.tick) return
      let [best, far]: [(typeof SOFT)[number] | null, number] = [null, HAS.beside]
      for (const p of SOFT) { const d = Math.hypot(p.at[0] - at[0], p.at[2] - at[2]); if (d < far && at[1] > p.at[1] - 1 && at[1] < p.at[1] + HAS.over) [best, far] = [p, d] }
      if (!best) return
      me.caught = f.tick
      catchHim(s, [best.at[0], best.low, best.at[2]])
      me.falls.push({ at: [best.at[0], best.at[1] + 0.4, best.at[2]], tick: s.tick + 8, many: 34 })
      say(s, 'rustle', 2, best.at, 1)
      return
    }
    // He rolls by and shakes it: what the night has left on it comes down on him.
    const r = s.ride, v = Math.abs(r.v)
    if (v < 3.5 || s.tick - me.last < 9 || (s.tick & 1)) return
    for (const { at: p } of SOFT) if (Math.abs(p[0] - r.at[0]) < 3.3 && Math.abs(p[2] - r.at[2]) < 3.3 && p[1] > r.at[1] && !me.falls.some((q) => q.at[0] === p[0] && q.at[2] === p[2])) {
      me.last = s.tick
      me.falls.push({ at: p, tick: s.tick, many: 9 })
      if (me.falls.length > 14) me.falls.shift()
      say(s, 'drips', 1, p, clamp(v / 12))
      return
    }
  },
  draw(me, _sink, s) {
    for (const { at, tick, many } of me.falls) {
      const t = (s.tick - tick) * DT
      if (t < 0 || t > 1.1) continue
      for (let i = 0; i < many; i++) {
        const a = i * 2.4 + tick, q = 0.5 + 1.7 * (((i * 7919 + tick * 31) % 97) / 97), up = many > 20 ? 3.4 + 2.6 * (((i * 104729 + tick) % 89) / 89) : 0.5, late = many > 20 ? 0 : 0.012 * i, u = t - late, y = at[1] + up * u - 7.2 * u * u
        if (u < 0 || y < at[1] - 5.6) continue
        soft({ at: [at[0] + Math.cos(a) * (q + (many > 20 ? u * 2.4 : 0)), y, at[2] + Math.sin(a) * (q + (many > 20 ? u * 2.4 : 0))], size: 0.055 + 0.05 * ((i * 13) % 7) / 7, tint: [0.9, 0.95, 0.94], thick: 0.75, odd: i, kind: 'water' })
      }
    }
  },
}

// ---- the sunflowers

/** Which way each looks, and how fast it turns. */
interface SunMe { yaw: number[]; v: number[]; rang: number }
/** One stands up to the sun, the other is older and heavy with seeds, and no longer turns all the way. */
const RESTS = [{ yaw: AHEAD, nods: -0.08, size: 0.94 }, { yaw: AHEAD - 1.05, nods: -0.85, size: 1.12 }] as const
const sunflowers: Actor<SunMe> = {
  id: 'garden.suns', at: put(45, 0), wakes: 220, seen: 700,
  begin: () => ({ yaw: SUNFLOWERS.map((_, i) => RESTS[i]!.yaw), v: SUNFLOWERS.map(() => 0), rang: 0 }),
  step(me, s) {
    // The first time counts: beside it he rings it again and again, and each time they had begun anew.
    me.rang ||= (s.cast['bell.garden'] as BellMe | undefined)?.rang ?? 0
    for (let i = 0; i < SUNFLOWERS.length; i++) {
      // They look at the sun. When he has rung they look at him, one after the other, and stay with him as long as he is about.
      const at = faceAt(i, me.yaw[i]!), since = me.rang ? (s.tick - me.rang) * DT - 0.7 - 0.45 * i : -1, near = Math.hypot(at[0] - s.ride.at[0], at[2] - s.ride.at[2]) < 90
      const want = since > 0 && near ? Math.atan2(at[2] - s.ride.at[2], s.ride.at[0] - at[0]) : RESTS[i]!.yaw
      me.v[i] = me.v[i]! + (wrap(want - me.yaw[i]!) * 5.5 - me.v[i]! * 4.2) * DT
      me.yaw[i] = wrap(me.yaw[i]! + me.v[i]! * DT)
    }
  },
  draw() {},
  copies: (me) => me.yaw.map((yaw, i) => copy(SUNHEAD[i]!, [frame(faceAt(i, yaw), yaw, me.rang ? 0.26 + 0.05 * i : RESTS[i]!.nods, 0.08 * me.v[i]! + i * 1.1, RESTS[i]!.size)])),
}

// ---- strawberries that have come loose

const ripe = (n: number): LooseKind => ({ id: `strawberry ${n}`, shape: 'ball', half: [0.46 + 0.05 * n, 0.46 + 0.05 * n, 0.46 + 0.05 * n], mass: 0.05, bounce: 0.34, noise: 'sack', back: 25, seen: 130, plain: 16, draw: (s) => berry(s, 0, 0.44 + 0.05 * n, n * 5 + 2, 1), far: (s) => berry(s, 2, 0.44 + 0.05 * n, n * 5 + 2, 1) })
const LOOSE = [0, 1, 2].map(ripe)

// ---- the mole

const LOAM: RGB = [0.25, 0.185, 0.135], VELVET: RGB = [0.13, 0.12, 0.125], PINK: RGB = [0.62, 0.36, 0.31]
/** His hill, a metre high: `size` is how high it stands now. */
const HILL: Prop = { id: 'garden.hill', seen: 110, draw: (s) => {
  sheet(s, (u, v) => { const a = u * Math.PI, r = v * 1.75 * (1 + 0.09 * Math.sin(a * 5) + 0.06 * Math.sin(a * 11 + 2)); return [Math.cos(a) * r, 1.02 * (1 - v ** 1.7) + 0.09 * Math.sin(a * 7 + v * 9) * (1 - v) * v * 4 - 0.12 * v - 1.5 * rise(0.84, 1, v), Math.sin(a) * r] }, { kind: 'earth', net: [26, 12], round: true, c: LOAM, as: (_, v) => [0, 1 - v] })
  for (let i = 0; i < 13; i++) { const a = i * 2.4, q = 0.25 + 1.4 * (i / 13), r = 0.13 + 0.11 * ((i * 7) % 5) / 5, y = 1.02 * (1 - (q / 1.75) ** 1.7) + r * 0.3; sheet(s, (u, v) => { const b = u * Math.PI, t = v * Math.PI, w = r * (1 + 0.22 * Math.sin(b * 3 + i) * Math.sin(t)); return [Math.cos(a) * q + Math.sin(t) * Math.cos(b) * w, y + Math.cos(t) * w * 0.8, Math.sin(a) * q + Math.sin(t) * Math.sin(b) * w] }, { kind: 'earth', net: [7, 5], round: true, c: LOAM, as: (_, v) => [0, 1 - v] }) }
} }
/** What one sees of him: a snout that is never still, two hands like shovels, and no eyes to speak of. He looks along +x. */
const MOLE: Prop = { id: 'garden.mole', seen: 90, draw: (s) => {
  sheet(s, (u, v) => { const a = u * Math.PI, r = 0.86 * Math.sin(Math.min(1, v * 0.62 + 0.03) * Math.PI) ** 0.75; return [0.75 - 1.7 * v, 0.12 + Math.sin(a) * r * 0.9 - 0.35 * v * v, Math.cos(a) * r] }, { kind: 'felt', net: [22, 12], round: true, c: VELVET })
  stalk(s, [[0.5, 0.14, 0], [0.86, 0.2, 0], [1.2, 0.3, 0], [1.34, 0.33, 0]], (u) => mix(0.36, 0.13, u ** 0.7), PINK, { round: 12, bits: 3, kind: 'root', blunt: true })
  for (const side of [1, -1]) {
    stalk(s, [[0.05, -0.1, side * 0.66], [0.42, -0.06, side * 0.92], [0.7, -0.16, side * 0.98]], (u) => 0.24 - 0.04 * u, PINK, { round: 9, bits: 2, kind: 'root', blunt: true })
    for (let i = 0; i < 5; i++) stalk(s, [[0.66, -0.14, side * (0.8 + i * 0.09)], [0.98, -0.08, side * (0.74 + i * 0.13)], [1.22, -0.24, side * (0.72 + i * 0.14)]], (u) => 0.075 - 0.055 * u, mix3(PINK, [0.8, 0.72, 0.62], 0.4), { round: 5, bits: 2, kind: 'root' })
  }
} }
/** The way he digs: between the carrots and the fence. */
const DIGS: readonly (readonly [s: number, t: number])[] = [[-23, 30.4], [-17.5, 29.2], [-12, 27.6], [-7, 26.6], [-1.5, 27.4]]
const dugAt = (d: number): readonly [number, number] => { const f = clamp(d, 0, 0.9999) * (DIGS.length - 1), i = Math.floor(f), u = f - i; return [mix(DIGS[i]![0], DIGS[i + 1]![0], u), mix(DIGS[i]![1], DIGS[i + 1]![1], u)] }
/** `d`: how far along; `up`: how high his hill stands; `out`: how much of him looks out; `was`: where he has been, and how high it lies there still. */
interface MoleMe { d: number; way: 1 | -1; up: number; out: number; yaw: number; hush: number; since: number; was: { d: number; up: number }[]; tick: number; /** So many ticks he still has for whoever has squeaked at him. */ calls: number }
const mole: Actor<MoleMe> = {
  id: 'garden.mole', at: put(-12, 27.6), wakes: 90, seen: 110, hears: 24,
  begin: () => ({ d: 0.3, way: 1, up: 0.8, out: 0, yaw: 0, hush: 0, since: 0, was: [], tick: 0, calls: 0 }),
  step(me, s) {
    me.tick = s.tick
    const [a, b] = dugAt(me.d), [x, y, z] = put(a, b), r = s.ride, far = Math.hypot(r.at[0] - x, r.at[2] - z)
    if (me.hush > 0) me.hush--
    // He feels somebody roll: he stops, thinks, and comes out to smell who it is. Nearer than three metres that is enough for him.
    if (me.calls > 0 && --me.calls === 0) me.hush = 200
    const curious = me.calls > 0 || (!me.hush && far < 15 && far > 3.4)
    if (far < 3.4 && !me.hush && !me.calls) { me.hush = 260; say(s, 'rustle', 2, [x, y, z], 0.8) }
    if (curious) {
      me.since++
      me.out += (rise(30, 60, me.since) - me.out) * 0.2
      me.yaw += clamp(wrap(Math.atan2(z - r.at[2], r.at[0] - x) - me.yaw), -0.09, 0.09)
      me.up += (1 + 0.06 * Math.sin(s.tick * 0.7) * (1 - me.out) - me.up) * 0.1
      return
    }
    me.since = 0
    me.out *= 0.72
    // Push, rest, push.
    const push = Math.max(0, Math.sin(s.tick * 0.06)) * (me.hush ? 2.2 : 1)
    me.d += (me.way * push * 1.5 * DT) / 24
    if (me.d > 0.98 || me.d < 0.02) me.way = me.d > 0.5 ? -1 : 1
    me.up += (0.42 + 0.5 * push - me.up) * 0.12
    const last = me.was.at(-1)
    if (!last || Math.abs(last.d - me.d) > 0.03) { me.was.push({ d: me.d, up: 0.4 }); if (me.was.length > 14) me.was.shift() }
    for (const w of me.was) w.up *= 0.9992
  },
  // Whoever squeaks is somebody: up he comes, at once, and looks where that was.
  heard(me, s) { if (me.calls) return; Object.assign(me, { calls: 130, since: 44, hush: 0 }); const [a, b] = dugAt(me.d); say(s, 'rustle', 2, put(a, b), 1) },
  where: (me) => { const [a, b] = dugAt(me.d); return put(a, b) },
  draw() {},
  copies(me): Many[] {
    const hill = ({ d, up }: { d: number; up: number }, wide: number): number[] => { const [a, b] = dugAt(d); return frame(put(a, b, -0.1), d * 40, 0, 0, wide, Math.max(0.05, up / wide)) }
    const [a, b] = dugAt(me.d), out = me.out, o = put(a, b, me.up * 0.72 - 0.95 * (1 - out)), sniff = 0.1 * Math.sin(me.tick * 0.55) * out
    return [copy(HILL, [hill(me, 1), ...me.was.map((w) => hill(w, 0.62))]), ...(out > 0.03 ? [copy(MOLE, [frame(o, me.yaw + 0.3 * Math.sin(me.tick * 0.05), -0.55 + sniff, 0)])] : [])]
  },
}

// ---- a slug and a worm

const SLUG: Prop = { id: 'garden.slug', seen: 80, draw: (s) => {
  const c: RGB = [0.42, 0.2, 0.09]
  sheet(s, (u, v) => { const a = u * Math.PI, w = Math.sin(Math.min(1, v * 0.97 + 0.02) * Math.PI) ** 0.55, x = 1.05 - 2.1 * v, h = (0.27 + 0.12 * Math.exp(-(((v - 0.38) / 0.17) ** 2))) * w; return [x, Math.max(0, Math.sin(a)) * h * 1.25 + 0.03, Math.cos(a) * 0.3 * w * (Math.sin(a) < 0 ? 1.12 : 1) + 0.12 * Math.sin(v * 5)] }, { kind: 'pod', net: [20, 22], round: true, c: (_, v) => mix3(c, [0.3, 0.13, 0.06], rise(0.2, 0.5, v)) })
  for (const side of [1, -1]) { stalk(s, [[0.86, 0.24, side * 0.1], [1.05, 0.5, side * 0.17], [1.17, 0.72, side * 0.24]], (u) => 0.055 - 0.02 * u + 0.03 * rise(0.86, 1, u), [0.3, 0.14, 0.07], { round: 7, bits: 2, blunt: true, sway: (u) => 0.14 * u }); stalk(s, [[0.98, 0.14, side * 0.09], [1.18, 0.12, side * 0.14]], () => 0.035, [0.3, 0.14, 0.07], { round: 5, blunt: true, sway: 0.05 }) }
} }
const WORM: Prop = { id: 'garden.worm', seen: 60, draw: (s) => stalk(s, [[-1.7, -0.3, 0.2], [-1.3, 0.12, 0.1], [-0.6, 0.13, -0.35], [0.1, 0.12, 0.2], [0.8, 0.13, 0.3], [1.3, 0.2, -0.15], [1.7, 0.34, -0.4]], (u) => 0.1 + 0.035 * Math.exp(-(((u - 0.68) / 0.07) ** 2)) - 0.06 * rise(0.86, 1, u), (u) => mix3([0.55, 0.3, 0.25], [0.66, 0.42, 0.35], Math.exp(-(((u - 0.68) / 0.08) ** 2))), { round: 9, bits: 6, kind: 'root', blunt: true, sway: (u) => 0.22 * rise(0.5, 1, u) }) }

/** Where the snail wants to be; the turf is low there (alp/game.ts). */
export const SNAIL_HOME = on(-49.5, -5.6)
export function small(site: Site): void {
  for (const a of [dew, sunflowers, mole]) site.actor(a as Actor<unknown>)
  // They lie where they have rolled to: on the straw, and three on the path.
  for (const [i, [s, t]] of ([[10, -7.4], [13.2, -7.9], [16.5, -6.9], [19, -8.6], [24.4, -7.2], [29, -8], [34.6, -7.4], [21.6, -0.8], [22.4, -1.9], [23.2, -0.7]] as const).entries()) { const [x, z] = on(s, t), k = LOOSE[i % 3]!, y = Math.max(site.land(x, z), Math.abs(t - path(s)) > 4 ? ground(s, t) : -99); site.loose(k, x, z, { y: y + k.half[0] + 0.02, abs: true, yaw: i * 1.7, tilt: [1.2 + 0.3 * i, 0.4] }) }
  { const [x, y, z] = put(-33.4, -8.2, 2.35); site.put(SLUG, x, z, { y, abs: true, yaw: 2.2, tilt: [0.1, 0.16] }) }
  { const [x, y, z] = put(-30.6, 5.6, 0.02); site.put(WORM, x, z, { y, abs: true, yaw: 0.9 }) }
  // The snail wants to come here (alp/folk): before the best bed of all, by the gate, in the sun. Between the heads one saw nothing but her when she came home, and him behind her or in a salad; here they stand side by side, from wherever he comes (2027-01-01).
  site.spot('snail.home', ...SNAIL_HOME, AHEAD)
}
/** For whoever looks at them one by one. */
export const SHAPES = { HILL, MOLE, SLUG, WORM } as const
