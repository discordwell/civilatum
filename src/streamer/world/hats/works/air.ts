import { add, atIn, ball, box as cube, hex, mul, turned } from '../../../deadwatch/ending/mesh'
import { white } from '../../../roll/props/kit'
import { blow, gust, hop } from '../../isle/pocket/hop'
import { ways } from '../../isle/pocket/kind'
import { smoke } from '../../isle/pocket/smoke'
import { refereeOf } from '../../places/heap/way/acts'
import { say } from '../../ride/moments'
import { DT, clamp } from '../../ride/tuning'
import { STUFF, type Frame, type Sink, type V3 } from '../../types'
import { eases, now, type Work } from './work'

/** Space held in the air: it turns, he hangs from it, and goes where he leans. */
export const propeller: Work = {
  id: 'propeller',
  rides(me, s, _w, r, c) {
    const on = r.air > 8 && s.input.jump
    eases(me, on, 0.3, 0.08)
    if (!on) return void (me.n = 0)
    if (me.n++ % 14 === 0) say(s, 'chop', 1, r.at, 0.6)
    c.falls = 1.5
    if (r.vy < 1) c.light = 0.4
    // A or D: over there.
    r.side += (s.input.lean * 5 - r.side) * 1.8 * DT
    if (s.input.drive > 0) r.v += (9.5 - r.v) * clamp(9.5 - r.v) * 0.9 * DT
  },
  draws(sink, me, s, _shot, top) {
    if (me.on < 0.1) return
    // The air it presses down: short strokes round him that fall faster than he does.
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, u = (s.tick / 26 + i * 0.37) % 1, r = 1 + 0.5 * u
      const o = add(top.o, [Math.cos(a) * r, -0.3 - 3.6 * u, Math.sin(a) * r])
      const long = 0.42 * me.on * Math.sin(u * Math.PI)
      ball(sink, { o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0.025, long, 0.025], white, STUFF.flat, 5)
    }
  },
}

/** He is as heavy as it is. */
export const anvil: Work = {
  id: 'anvil',
  rides(me, s, w, r, c) {
    c.wind = 0
    c.firm = true
    c.heavy += 0.25
    // Up as ever, and down like an anvil.
    if (r.air && r.vy < 1) c.light = 2.4
    const land = now(s, 'land')
    const hard = land && !land.what ? land.power * 12 : 0
    eases(me, hard > 3, 1, 0.06)
    if (hard < 3) return
    me.tick = s.tick
    me.n = clamp(hard / 10)
    me.at = [[r.at[0], r.at[1] + 0.05, r.at[2]]]
    say(s, 'clang', 3, r.at, me.n)
    hop(w, s, r.at, 12, 7.5 * me.n)
  },
  draws(sink, me, s) {
    if (!me.tick || !me.at?.[0]) return
    // Clods of what he came down on fly up all round him, and cracks stay a while.
    const t = (s.tick - me.tick) / 60, [o] = me.at
    if (t < 1.1) for (let i = 0; i < 26; i++) {
      const r = (k: number): number => { const v = Math.sin(i * 91.7 + k * 47.3 + me.tick) * 43758.5; return v - Math.floor(v) }
      const a = i * 2.4 + r(1), v = (2 + 5 * r(2)) * me.n, up = (4 + 7 * r(3)) * me.n
      const y = up * t - 11 * t * t, k = (0.09 + 0.17 * r(4)) * Math.min(1, (1.1 - t) * 4)
      if (y < -0.3) continue
      const f = turned([o![0] + Math.cos(a) * (0.9 + v * t), o![1] + Math.max(k * 0.5, y), o![2] + Math.sin(a) * (0.9 + v * t)], r(5) * 6 + t * 9, t * 8 * r(6), t * 7)
      cube(sink, f, [k, k * 0.7, k * 0.85], i % 3 ? earth : clod, STUFF.matt)
    }
    if (t > 4) return
    const wide = 0.13 * me.n * Math.min(1, (4 - t) * 1.5)
    for (let i = 0; i < 8; i++) {
      let [a, far] = [i * 0.785 + Math.sin(i * 9.1 + me.tick) * 0.3, 0.2]
      let p: V3 = [o![0] + Math.cos(a) * far, o![1], o![2] + Math.sin(a) * far]
      for (let k = 0; k < 4; k++) {
        a += Math.sin(i * 5.3 + k * 7.7 + me.tick) * 0.45
        far = 0.55 * me.n * Math.min(1, t * 9)
        const q: V3 = [p[0] + Math.cos(a) * far, o![1], p[2] + Math.sin(a) * far]
        const [w0, w1] = [wide * (1 - k / 4), wide * (1 - (k + 1) / 4)], n: V3 = [-Math.sin(a), 0, Math.cos(a)]
        sink.quad(add(p, n, w0), add(q, n, w1), add(q, n, -w1), add(p, n, -w0), [0, 1, 0], crack, STUFF.flat)
        p = q
      }
    }
  },
}
const crack = hex(0x2c2430)
const earth = hex(0x6b4a35), clod = hex(0x8a6446)

/** Ticks from one gust to the next, and for which each of them takes along what lies loose. */
const GUSTS = 90, TAKES = 34
/** Whatever wind there is blows from behind him, and a little of it always does. */
export const windsock: Work = {
  id: 'windsock',
  rides(me, s, w, r, c) {
    c.tail = true
    const goes = r.v > 1 && s.input.drive > 0
    eases(me, goes, 0.05, 0.05)
    if (!goes || r.wet) return
    // On the balancing road up the mountain (places/heap/way) it blows no harder than he can pedal.
    const most = refereeOf(s)?.on === s.tick || refereeOf(s)?.on === s.tick - 1 ? 9 : 15
    r.v += 6 * clamp((most - r.v) / 6) * DT
    const { ahead } = ways(r)
    if (me.n % GUSTS === 0) {
      say(s, 'gust', 1, r.at, 0.7)
      // Cones, cartons, leaves: it blows them down the road before him.
      blow(w, s, r.at, ahead, 15, 9)
    }
    if (me.n++ % GUSTS < TAKES) gust(s, r.at, ahead, 17, 13)
  },
  draws(sink, me, s, shot) {
    if (me.on < 0.05) return
    const { ahead, right } = ways(s.ride as Parameters<typeof ways>[0])
    // One sees wind by what it does and by what it takes along: the lawn lies down before it (draw/wind.ts), a whole autumn of leaves overtakes him, and the down of dandelions.
    for (let i = 0; i < 34; i++) {
      const u = (s.tick / (40 + (i % 5) * 6) + i * 0.137) % 1, a = i * 2.4, far = 1.2 + (i % 5) * 1.1, t = s.tick * 0.16 + i
      const o: V3 = add(add(add(s.ride.at, ahead, 24 * u - 9), right, Math.cos(a) * far), [0, 1, 0], 0.4 + Math.abs(Math.sin(a)) * far + 0.5 * Math.sin(t))
      // Not right before the lens.
      const k = me.on * Math.min(1, Math.sin(u * Math.PI) * 2) * clamp((Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2]) - 3) / 3)
      if (k > 0.05) leaf(sink, turned(o, t, t * 1.3, t * 0.7), k * (1 + 0.55 * ((i * 0.618) % 1)), LEAVES[i % LEAVES.length]!)
    }
    for (let i = 0; i < 40; i++) {
      const u = (s.tick / (52 + (i % 7) * 7) + i * 0.271) % 1, a = i * 1.7, far = 1 + ((i * 0.618) % 1) * 5
      const o = add(add(add(s.ride.at, ahead, 26 * u - 9), right, Math.cos(a) * far + 0.4 * Math.sin(s.tick * 0.05 + i)), [0, 1, 0], 0.5 + 1.8 * ((i * 0.381) % 1) + 1.6 * u + 0.25 * Math.sin(s.tick * 0.09 + i * 2))
      smoke(o, 0.045 + 0.02 * (i % 3), DOWN, 0.9 * me.on * Math.min(1, Math.sin(u * Math.PI) * 3), i)
    }
  },
}
const DOWN: V3 = [1, 0.99, 0.95], LEAVES = [hex(0xf2a22c), hex(0xe0602a), hex(0x9cbf3a), hex(0xffd23a), hex(0xc9452b)]
/** Pointed at both ends, folded a little along its middle. */
const EDGE = [[0.36, 0], [0.2, 0.11], [0, 0.155], [-0.18, 0.1], [-0.33, 0]] as const
function leaf(s: Sink, f: Frame, k: number, c: V3): void {
  // The light comes through it: from below it is as bright as from above.
  const up = mul(f.y, f.y[1] < 0 ? -0.94 : 0.94)
  for (const m of [1, -1]) for (let i = 1; i < EDGE.length; i++) {
    const p = ([x, z]: readonly [number, number], out: number): V3 => atIn(f, [x * k, z * out * 0.35 * k, z * out * m * k]), [a, b] = [EDGE[i - 1]!, EDGE[i]!]
    s.quad(p(a, 0), p(a, 1), p(b, 1), p(b, 0), add(up, f.z, -0.34 * m), m > 0 ? c : mul(c, 0.8), STUFF.matt)
  }
}

/** He comes down, and it throws him up once more. */
export const jack: Work = {
  id: 'jack',
  rides(me, s, _w, r) {
    const land = now(s, 'land')
    // Out he shoots, and he stays out until they are down again.
    eases(me, r.air > 0 && me.n > 0, 0.34, 0.09)
    if (land && !land.what && land.power > 0.22 && !me.n && !r.air && !s.fall) {
      me.n = 1
      r.vy = 6.6 + 3.4 * clamp(land.power)
      r.air = 14
      say(s, 'boing', 3, r.at, 0.8, 'jack')
    } else if (!r.air && me.n && !land) me.n = 0
  },
}

/** A cardboard box with him in it: the first knock is for the box. */
const MENDS = 14 * 60
export const box: Work = {
  id: 'box',
  rides(me, s, _w, r, c) {
    if (s.carry?.saved) {
      me.n = me.tick = s.tick
      say(s, 'crumple', 4, r.at, 1)
    }
    c.saves = !me.n || s.tick - me.n > MENDS
    if (c.saves && me.n) {
      me.n = 0
      say(s, 'unfold', 1, r.at)
    }
    eases(me, !c.saves, 1, 0.1)
  },
  draws(sink, me, s, _shot, top) {
    const t = (s.tick - me.tick) / 60
    if (!me.tick || t > 1.1) return
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, v = 3 + (i % 5) * 0.9
      const o = add(top.o, [Math.cos(a) * v * t, 2 * t + (i % 4) * t - 6 * t * t, Math.sin(a) * v * t])
      const k = 0.16 * Math.min(1, (1.1 - t) * 3)
      const [c, n] = [Math.cos(t * 9 + i), Math.sin(t * 9 + i)]
      sink.quad(add(o, [c * k, n * k, 0]), add(o, [0, k * n, k]), add(o, [-c * k, -n * k, 0]), add(o, [0, -k * n, -k]), [0, 1, 0], card, STUFF.card)
    }
  },
}
const card = hex(0xd79a5f)
