import { add, atIn, box, mul, rod, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { block, Distant, lathe, puff } from '../../../roll/props/kit'
import { PEGS } from '../../cast/figures/peg'
import { diceOf } from '../../land/noise'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type Actor, type Many, type Prop, type Site, type State } from '../../types'
import { edge, F, LIP, LOT, RIM } from './plan'
import { beatOf, hopAt, passes, type Beat } from './quake'
import { C, strut } from './shapes'
import { height, SPOT, type SkyCarState } from './sky-car'

// They came to see it land. It has not come down yet, so nobody has gone home. Two hundred clothes pegs on planks behind the rim, where the sun goes down: they all look at the car, so all of
// them lean back as it goes up and forward as it comes down, and with every landing the wave goes through them. When he does something they look at him.

interface Seat { at: V3; yaw: number; kind: number; late: number; light: number; seed: number }
interface Bench { a: V3; b: V3; n: readonly [number, number] }
const KINDS = 6, ROWS = 3, DEEP = 1.5, STEP = 0.95, FOOT = F + RIM.high + 0.15
/** Where stands are: along the north, round the corner behind which the sun goes down, and on both sides of the board. */
const line = ((): { x: number; z: number; n: readonly [number, number] }[][] => {
  const { x, z, half: [hx, hz], round: r } = LOT, north = z - hz, east = x + hx
  const straight = (from: number, to: number) => Array.from({ length: 9 }, (_, i) => ({ x: from + ((to - from) * i) / 8, z: north, n: [0, -1] as const }))
  const corner = Array.from({ length: 8 }, (_, i) => { const a = -1.5 + i * 0.185; return { x: east - r + Math.cos(a) * r, z: north + r + Math.sin(a) * r, n: [Math.cos(a), Math.sin(a)] as const } })
  const side = (from: number, to: number) => Array.from({ length: 3 }, (_, i) => ({ x: east, z: from + ((to - from) * i) / 2, n: [1, 0] as const }))
  return [straight(166, 220), corner, side(-137, -124)]
})()
const at = (p: { x: number; z: number; n: readonly [number, number] }, out: number, y: number): V3 => [p.x + p.n[0] * (LIP + 0.9 + out), y, p.z + p.n[1] * (LIP + 0.9 + out)]
const benches: readonly Bench[] = line.flatMap((all) => all.slice(1).flatMap((q, i) => Array.from({ length: ROWS }, (_, k): Bench => {
  const p = all[i]!, out = 0.5 + k * DEEP, y = FOOT + k * STEP
  return { a: at(p, out, y), b: at(q, out, y), n: [(p.n[0] + q.n[0]) / 2, (p.n[1] + q.n[1]) / 2] }
})))
const seats = (): readonly Seat[] => {
  const roll = diceOf('crowd'), all: Seat[] = []
  for (const { a, b, n } of benches) {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), many = Math.floor(long / 1.18)
    for (let i = 0; i < many; i++) {
      if (roll() < 0.26) continue
      const u = (i + 0.5 + (roll() - 0.5) * 0.45) / many
      all.push({ at: [a[0] + (b[0] - a[0]) * u, a[1] + 0.07, a[2] + (b[2] - a[2]) * u], yaw: Math.atan2(n[1], -n[0]), kind: Math.floor(roll() * KINDS), late: roll() * 0.12, light: 0.7 + 0.7 * roll(), seed: roll() * 60 })
    }
  }
  return all
}
let sit: readonly Seat[] | null = null
const all = (): readonly Seat[] => (sit ??= seats())

/** One of them from where nobody comes near him: dipped in paint, two dots for a face, and most have something on. */
const viewer = (kind: number): Prop => ({
  id: `viewer-${kind}`, seen: 330, plain: 24,
  draw(s: Sink) {
    const c = PEGS[kind]!, far = s instanceof Distant, n = far ? 6 : 12, f = turned([0, 0, 0], 0), wood: RGB = [0.95, 0.74, 0.54]
    if (far) lathe(s, f, [[0, 0.2], [0.6, 0.17], [0.84, 0.35], [1.07, 0.04]], c, n, STUFF.gloss, 'none')
    else {
      for (const z of [-1, 1]) lathe(s, turned([0, 0, z * 0.13], 0, z * -0.12), [[0, 0.1], [0.16, 0.12, wood], [0.17, 0.12], [0.5, 0.15]], c, 8, STUFF.gloss)
      lathe(s, f, [[0.42, 0.25], [0.6, 0.2], [0.66, 0.22], [0.76, 0.32], [0.88, 0.335], [1, 0.26], [1.07, 0.12], [1.08, 0.01]], c, n, STUFF.gloss)
      for (const z of [-1, 1]) puff(s, turned([0.31, 0.87, z * 0.13], 0), [0.03, 0.065, 0.045], C.ink, 6)
    }
    const hat: RGB = PEGS[(kind + 3) % PEGS.length]!
    if (kind === 0) lathe(s, turned([0, 1.02, 0], 0, 0, 0.1), far ? [[-0.06, 0.36], [0.27, 0.05]] : [[-0.06, 0.34], [0.12, 0.33], [0.24, 0.2], [0.28, 0.02]], hat, n, STUFF.cloth)
    if (kind === 1) lathe(s, turned([0, 1.03, 0], 0, 0, 0.12), [[0, 0.24], [0.56, 0.02]], [1, 0.95, 0.85], n, STUFF.paper)
    if (kind === 4) lathe(s, turned([0, 1, 0], 0, 0, 0.05), far ? [[0, 0.52], [0.05, 0.26], [0.27, 0.2]] : [[0, 0.52], [0.04, 0.52], [0.05, 0.27], [0.26, 0.24], [0.27, 0.01]], hat, n, STUFF.cloth)
    // One in six has a hand of foam: it points up, where else.
    if (kind === 3 && far) box(s, turned([0.08, 1.35, 0.4], 0, 0.16), [0.07, 0.42, 0.13], C.orange, STUFF.cloth)
    else if (kind === 3) block(s, turned([0.08, 1.2, 0.42], 0, 0.16), [0.07, 0.28, 0.17], C.orange, 0.05, STUFF.cloth), block(s, turned([0.08, 1.6, 0.36], 0, 0.16), [0.06, 0.2, 0.055], C.orange, 0.04, STUFF.cloth)
  },
})
const VIEWERS = Array.from({ length: KINDS }, (_, i) => viewer(i))

interface Crowd {
  beat: Beat | null
  /** Seconds; how high the car is; where he is, and how much they look at him: 0 to 1. */
  now: number
  car: number
  him: V3
  look: number
  /** Ticks for which they go on looking at him; how much they hold their breath; and when he last did something that had them on their feet, and where. */
  more: number
  tense: number
  joy: { t: number; at: V3 } | null
  ooh: number
}
const frames = new Map<number, Float32Array>()
export const crowd: Actor<Crowd> = {
  id: 'flips.crowd', at: [226, F, -190], wakes: 260,
  begin: () => ({ beat: null, now: 0, car: 0, him: [160, F, -130], look: 0, more: 0, tense: 0, joy: null, ooh: -999 }),
  step(me, s: State) {
    const car = s.cast['flips.car'] as SkyCarState | undefined, r = s.ride
    me.beat = beatOf(s)
    me.now = s.tick / 60
    me.car = car ? height(car) : 0
    me.him = s.fall?.him.at ?? r.at
    const near = edge(me.him[0], me.him[2]) < 2, wobbles = near && r.kind === 'wheel' && !s.fall ? r.danger : 0
    // Something has happened to him: all heads round.
    for (const m of s.moments) {
      if (m.tick !== s.tick || m.weight < 2 || !near || Math.hypot(m.at[0] - me.him[0], m.at[2] - me.him[2]) > 14) continue
      me.more = Math.max(me.more, 150)
      if (m.weight >= 3 && !/^(fall|loaded|tip|splash)$/.test(m.kind) && !(me.joy && me.joy.t < 1.5)) {
        me.joy = { t: 0, at: me.him }
        say(s, 'yay', 1, [226, F + 5, -190], 0.5, 'crowd')
      }
    }
    if (s.fall && near && s.fall.tick === s.tick) {
      me.more = 200
      me.ooh = me.now
      say(s, 'gasp', 1, [226, F + 5, -190], 0.6, 'crowd')
    }
    if (wobbles > 0.45) me.more = Math.max(me.more, 40)
    if (me.joy && (me.joy.t += 1 / 60) > 4) me.joy = null
    me.more = Math.max(0, me.more - 1)
    me.look += clamp((me.more || (near && me.him[1] > F + 6) ? 1 : 0) - me.look, -0.02, 0.07)
    me.tense += clamp(wobbles - me.tense, -0.03, 0.1)
    // The wave gets to them, and they are glad: it has not come down for good.
    if (near && car && car.times % 3 === 1 && passes(me.beat, 224, -204)) say(s, 'cheer', 1, [224, F + 5, -204], 0.3, 'crowd')
  },
  draw() {},
  copies(me): readonly Many[] {
    const n = VIEWERS.map(() => 0)
    for (const p of all()) {
      let out = frames.get(p.kind)
      if (!out) frames.set(p.kind, (out = new Float32Array(all().filter((q) => q.kind === p.kind).length * 12)))
      const [x, y, z] = p.at, slow = 1 - me.tense
      // The car or he; and from a little away nobody sees that they have no necks.
      const to: V3 = [SPOT[0] + (me.him[0] - SPOT[0]) * me.look, F + 2 + me.car + (me.him[1] + 2 - F - 2 - me.car) * me.look, SPOT[1] + (me.him[2] - SPOT[1]) * me.look]
      const [dx, dy, dz] = [to[0] - x, to[1] - y - 1, to[2] - z], far = Math.hypot(dx, dz), up = Math.atan2(dy, far)
      const wave = hopAt(me.beat, x, z, 1.25 * p.light, p.late)
      let high = wave.up, lands = wave.lands
      if (me.joy) {
        const t = me.joy.t - Math.hypot(x - me.joy.at[0], z - me.joy.at[2]) / 60 - p.late * 2
        if (t > 0 && t < 2.1) (high += Math.abs(Math.sin(t * 4.5)) * 0.8 * p.light * (1 - t / 2.1))
      }
      // They sway, and stop that when he does.
      const sway = 0.05 * Math.sin(me.now * (1.6 + (p.seed % 1)) + p.seed) * slow, duck = clamp(1 - (me.now - me.ooh) / 0.9) * (me.now >= me.ooh ? 0.35 : 0)
      const f = turned([x, y + high, z], Math.atan2(-dz, dx) + sway, sway, clamp(up * 0.62, -0.22, 0.62) - duck)
      const k = 1 - 0.28 * lands - duck * 0.3, w = 1 + 0.12 * lands, o = n[p.kind]!++ * 12
      for (let a = 0; a < 3; a++) {
        out[o + a] = f.o[a]!
        out[o + 3 + a] = f.x[a]! * w
        out[o + 6 + a] = f.y[a]! * k
        out[o + 9 + a] = f.z[a]! * w
      }
    }
    return VIEWERS.map((prop, i) => ({ prop, at: frames.get(i) ?? new Float32Array(12), n: n[i]! }))
  },
}

/** What they sit on: planks over old pipes; and what they have hung over the edge. */
function stands(site: Site): void {
  site.draw((s) => {
    for (const [i, { a, b, n }] of benches.entries()) {
      const yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), long = Math.hypot(b[0] - a[0], b[2] - a[2]), f = turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], yaw)
      for (const k of [-0.32, 0.32]) box(s, { ...f, o: atIn(f, [0, 0, k]) }, [long / 2 + 0.12, 0.07, 0.29], (i + (k > 0 ? 1 : 0)) % 3 ? [0.86, 0.6, 0.4] : [0.72, 0.47, 0.33], STUFF.wood)
      if (i % ROWS !== ROWS - 1) continue
      // The poles stand in the grass outside.
      const back: V3 = [a[0] + n[0] * 0.7, a[1], a[2] + n[1] * 0.7]
      strut(s, [back[0], -2, back[2]], [back[0], a[1] + 1.2, back[2]], 0.13, C.steel)
      strut(s, [a[0] - n[0] * ROWS * DEEP * 0.8, FOOT - 0.2, a[2] - n[1] * ROWS * DEEP * 0.8], back, 0.1, C.steel)
      strut(s, [back[0], a[1] + 1.1, back[2]], [b[0] + n[0] * 0.7, b[1] + 1.1, b[2] + n[1] * 0.7], 0.08, C.steel)
    }
  }, { solid: true, floor: 'wood', seen: 420 })
}

/** A cloth between two poles behind the last row, for whoever comes in at the gate. */
function banner(s: Sink, a: V3, b: V3, high: number, text: string, colour: RGB): void {
  const n = 14, long = Math.hypot(b[0] - a[0], b[2] - a[2]), f: Frame = turned([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], Math.atan2(-(b[2] - a[2]), b[0] - a[0]))
  const p = (u: number, v: number, z = 0): V3 => atIn(f, [(u - 0.5) * long, v * high - 0.55 * Math.sin(u * Math.PI) - high, z + 0.22 * Math.sin(u * 9) * (1 - v)])
  for (let i = 0; i < n; i++) for (const k of [-1, 1]) s.quad(p(i / n, 0), p((i + 1) / n, 0), p((i + 1) / n, 1), p(i / n, 1), mul(f.z, k), [1, 0.95, 0.86], STUFF.cloth)
  // So large that both lines are on the cloth also where that hangs through least.
  write(s, { ...f, o: atIn(f, [0, -high / 2 - 0.4, 0.26]) }, text, { high: high * 0.27, wide: long * 0.7, lines: 2, middle: true, fat: 0.74, colour, seed: 5 })
  for (const q of [a, b]) (rod(s, [q[0], -2, q[2]], [q[0], q[1] + 0.8, q[2]], 0.2, C.blue, STUFF.metal), puff(s, turned([q[0], q[1] + 0.95, q[2]], 0), [0.36, 0.36, 0.36], C.orange, 10, STUFF.gloss))
}

export function setCrowd(site: Site): void {
  all()
  stands(site)
  site.actor(crowd)
  site.draw((s) => {
    banner(s, [230, F + 13.6, -214.6], [252, F + 13.6, -202], 3.6, 'COMING DOWN SOON', C.ink)
    // Hung over the rim's edge, down where one rolls.
    for (const [x, text, c] of [[176, 'day 12,408', C.ink], [205, 'it is still up', C.blue]] as const) {
      const f = turned([x, F + RIM.high + 0.5, LOT.z - LOT.half[1] - LIP - 0.2], 0, 0.08)
      block(s, f, [4.2, 0.62, 0.03], [1, 0.95, 0.85], 0.01, STUFF.cloth)
      write(s, { ...f, o: add(f.o, f.z, 0.05) }, text, { high: 0.78, wide: 7.6, lines: 1, middle: true, colour: c, fat: 0.78 })
    }
  }, { seen: 420 })
}
