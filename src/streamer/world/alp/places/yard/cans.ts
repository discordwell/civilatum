import { add, clamp, cross, mul, Sink, stamp, sub, turned, unit, WORLD, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { lineOf, onLine } from '../../../ride/rails'
import type { Actor, Eye, Prop, Rail, Site } from '../../../types'
import { ALP } from '../../stuff'
import { cord, lathe } from './form'
import { thing } from './lay'

// Milk cans. Two stand there and dry, the large one lies, its lid beside it: in at the mouth, up one side, over the top, down the other and out. It is a bell one is inside of.

const TIN: RGB = [0.52, 0.52, 0.51], DULL: RGB = [0.36, 0.36, 0.36]
const beaten = (n: number) => (_u: number, _v: number, p: V3): RGB => mul(TIN, 0.92 + 0.1 * hills(p[0] * 0.6 + n, p[1] * 0.5 + p[2] * 0.6, n) + 0.05 * hills(p[0] * 2.7, p[1] * 2.3 + p[2] * 2.7, n + 1) - 0.25 * rise(1.4, 0, p[1]))
/** One that stands, `k` times 8 m high, its lid on it. */
function can(s: Sink, k: number, n: number, open = false): void {
  const rows = ([[0, 0.02], [0, 2.1], [0.1, 2.3], [0.42, 2.34], [0.5, 2.22], [0.62, 2.2], [2.2, 2.22], [3.8, 2.22], [4.5, 2.2], [4.72, 2.28], [4.9, 2.2], [5.5, 1.95], [6, 1.62], [6.3, 1.5], [6.42, 1.56], [6.55, 1.5], [7.1, 1.5], [7.3, 1.58], [7.44, 1.72], [7.52, 1.72]] as const).map(([y, r]) => [y * k, r * k] as const)
  lathe(s, [0, 0, 0], [0, 1, 0], rows, beaten(n), ALP.tin, { segs: 36, dents: 0.09, n })
  if (open) lathe(s, [0, 0, 0], [0, 1, 0], [[7.52 * k, 1.66 * k], [7.1 * k, 1.42 * k], [6.2 * k, 1.42 * k], [5 * k, 2 * k], [1 * k, 2.1 * k]], DULL, ALP.tin, { segs: 28, inside: true })
  else hood(s, 7.36 * k, k)
  for (const q of [1, -1]) cord(s, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [q * (1.98 + 0.75 * Math.sin(a)) * k, (5.75 - 1.05 * Math.cos(a) * 0.9 - 0.55) * k, (0.25 * Math.sin(a) - 0.1) * k] as V3 }), 0.13 * k, mul(TIN, 0.9), ALP.tin, 7)
}
/** Its lid: a hat with a rim and a grip. */
function hood(s: Sink, y: number, k: number): void {
  lathe(s, [0, y, 0], [0, 1, 0], ([[-0.5, 1.36], [0, 1.4], [0.06, 1.92], [0.2, 1.95], [0.26, 1.86], [0.34, 1.5], [0.62, 1.38], [0.74, 1.2], [0.8, 0.02]] as const).map(([h, r]) => [h * k, r * k] as const), beaten(9), ALP.tin, { segs: 32, dents: 0.04, n: 3 })
  cord(s, Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.85 * k, y + (0.68 + 0.62 * Math.sin(a)) * k, 0] as V3 }), 0.12 * k, mul(TIN, 0.9), ALP.tin, 7)
}

/** The one that lies: x from its mouth to its foot; how wide. */
const LIES = { at: [30.4, 25.62, 60.6] as V3, yaw: 0.16, long: 12.4, belly: 3.42, neck: 2.62 } as const
const PROFILE: readonly (readonly [x: number, r: number])[] = [[0, 2.98], [0.14, 3], [0.3, 2.78], [0.9, LIES.neck], [1.9, LIES.neck], [2.05, LIES.neck + 0.1], [2.3, LIES.neck + 0.04], [3.2, 3], [4, 3.32], [4.3, LIES.belly + 0.12], [4.55, LIES.belly + 0.02], [6, LIES.belly], [8, LIES.belly], [10, LIES.belly], [11.6, LIES.belly], [11.75, LIES.belly + 0.16], [12.2, LIES.belly + 0.14], [LIES.long, LIES.belly - 0.1], [LIES.long - 0.1, 0.02]]
const made = new Sink()
function lying(): Sink {
  if (made.n) return made
  lathe(made, [0, 0, 0], [1, 0, 0], PROFILE, beaten(21), ALP.tin, { segs: 46, dents: 0.07, n: 5 })
  lathe(made, [0, 0, 0], [1, 0, 0], PROFILE.filter(([x]) => x > 0.2 && x < 12).map(([x, r]) => [Math.min(x, 11.9), r - 0.1] as const).concat([[11.95, 0.02]]), (_u, _v, p) => mul(DULL, 0.86 + 0.16 * hills(p[0] * 0.9, p[1] * 0.9 + p[2] * 0.7, 4)), ALP.tin, { segs: 46, inside: true })
  lathe(made, [0, 0, 0], [1, 0, 0], [[0.2, 2.68], [0.02, 2.84], [0, 2.98]], TIN, ALP.tin, { segs: 46, inside: true })
  for (const q of [1, -1]) cord(made, Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [3.5 + 1.75 * Math.cos(a), q * 1.6, q * (2.95 + 1.15 * Math.sin(a))] as V3 }), 0.2, mul(TIN, 0.9), ALP.tin, 7)
  return made
}
const lieFrame = (roll: number) => turned(LIES.at, LIES.yaw, roll, 0)
const F = lieFrame(0)
const at = (x: number, y: number, z: number): V3 => add(add(add(F.o, F.x, x), F.y, y), F.z, z)

/** In along its floor, round its belly once, and out again: he comes out where he went in, the other way round. */
const N = 26, OUT = 5.2
const round = Array.from({ length: N + 1 }, (_, i) => {
  const u = i / N, a = 2 * Math.PI * rise(0, 1, u) * 0.86 + 2 * Math.PI * 0.14 * u, deep = 2.6 + 6 * Math.sin(Math.PI * u) ** 0.8, r = 0.1 + (deep < 4.4 ? LIES.neck + (LIES.belly - LIES.neck) * rise(2.2, 4.4, deep) : LIES.belly) - 0.2
  return { at: at(deep, -Math.cos(a) * r, Math.sin(a) * r), up: unit(sub(at(deep, 0, 0), at(deep, -Math.cos(a) * r, Math.sin(a) * r))) }
})
const GROUND = 22.35
const outside = (x: number, z: number): V3 => { const p = at(x, 0, z); return [p[0], x < -1 ? GROUND : GROUND + 0.35 * rise(-1, 0.6, x), p[2]] }
export const BELLY: Rail = {
  id: 'yard.can', kind: 'loop', reach: 2.4, speed: 1, push: 9.4, floor: 'metal',
  points: [outside(-OUT, -0.4), outside(-2.4, -0.3), at(0.7, -LIES.neck + 0.12, -0.15), ...round.map((p) => p.at), at(0.7, -LIES.neck + 0.12, 0.3), outside(-2.4, 0.7), outside(-OUT - 1, 1.4)],
  ups: [[0, 1, 0], [0, 1, 0], [0, 1, 0], ...round.map((p) => p.up), [0, 1, 0], [0, 1, 0], [0, 1, 0]],
}

export interface CanMe { roll: number; v: number; last: number; /** He came backwards, a tick ago. */ back: boolean }
const CAN: Prop = { id: 'yard.can.lies', draw: (s) => stamp(s, lying(), WORLD), seen: 260, plain: 160 }, AT = new Float32Array(12)
const drum: Actor<CanMe> = {
  id: 'yard.drum', at: LIES.at, wakes: 90, seen: 260,
  begin: () => ({ roll: 0, v: 0, last: 0, back: false }),
  step(me, s) {
    // Nobody backs into it: it would turn him round on the spot and throw him in.
    if (s.rail?.id === BELLY.id && s.tick - s.rail.since < 2 && me.back) {
      s.rail = null
      s.ride.v = -1
      say(s, 'off', 1, s.ride.at, 1, BELLY.id)
    }
    me.back = s.ride.v < 0
    const on = s.rail?.id === BELLY.id ? s.rail : null
    if (on) {
      const u = clamp((on.along - 6) / (lineOf(BELLY).long - 14))
      // Whoever goes up one side of it turns it to that side; and it thunders.
      if (u > 0 && u < 1) me.v += Math.cos(u * 2 * Math.PI + 1.1) * 0.011
      if (s.tick - me.last > 11 && u > 0.02 && u < 0.98) {
        me.last = s.tick
        say(s, 'canRoll', 2, onLine(lineOf(BELLY), on.along).at, 0.75 + 0.25 * Math.sin(u * 40))
      }
    }
    me.v += -me.roll * 0.035 - me.v * 0.045
    me.roll = clamp(me.roll + me.v, -0.2, 0.2)
  },
  // A copy, or it would have no dents (door.ts).
  draw() {},
  copies(me) {
    const f = lieFrame(me.roll)
    AT.set([...add(LIES.at, F.z, -me.roll * LIES.belly), ...f.x, ...f.y, ...f.z])
    return [{ prop: CAN, at: AT, n: 1 }]
  },
}
/** Before its mouth, low: one looks in after him, and he comes out into one's lap. */
const HALF: V3 = [9.5, 6, 6.5]
export function cans(site: Site): void {
  thing(site, 'can.a', [29.6, 22.3, 52.3], 0.5, { draw: (s) => can(s, 1, 11), solid: (s) => lathe(s, [0, 0, 0], [0, 1, 0], [[0, 2.3], [4.9, 2.25], [6.2, 1.5], [7.4, 1.8], [8.2, 0.05]], TIN, 0, { segs: 12 }), floor: 'metal', seen: 420 })
  thing(site, 'can.b', [34.9, 22.3, 52], 1.9, { draw: (s) => can(s, 0.94, 12), solid: (s) => lathe(s, [0, 0, 0], [0, 1, 0], [[0, 2.2], [4.6, 2.1], [5.9, 1.4], [7, 1.7], [7.8, 0.05]], TIN, 0, { segs: 12 }), floor: 'metal', seen: 420 }, [0.01, 0.015])
  // The lid of the large one lies beside it on its grip, as it rolled there.
  thing(site, 'can.lid', [38.6, 23.7, 69.6], 0.7, { draw: (s) => hood(s, 0, 1.55), solid: true, floor: 'metal', seen: 240 }, [2.62, 0.12])
  site.draw((s) => {
    // Plain, and open at its mouth.
    const p = (x: number, r: number, i: number): V3 => { const a = (i / 14) * 2 * Math.PI; return at(x, Math.cos(a) * r, Math.sin(a) * r) }
    for (let i = 0; i < 14; i++) for (const [x0, r0, x1, r1] of [[0.4, LIES.neck + 0.1, 2.3, LIES.neck + 0.1], [2.3, LIES.neck + 0.1, 4.3, LIES.belly], [4.3, LIES.belly, 12.3, LIES.belly], [12.3, LIES.belly, 12.35, 0.02]] as const) {
      const [a, b, c, d] = [p(x0, r0, i), p(x0, r0, i + 1), p(x1, r1, i + 1), p(x1, r1, i)]
      s.quad(a, b, c, d, unit(cross(sub(b, a), sub(d, a))), TIN, 0)
    }
  }, { solid: 'only', floor: 'metal', airy: true })
  site.rail(BELLY)
  site.actor(drum)
  site.lens({
    id: 'yard.can', at: at(4, 0, 0), half: HALF, blend: 0.5,
    eye(s): Eye | null {
      if (s.rail?.id !== BELLY.id) return null
      // Behind him, and there it stays when he is in: where it waits he comes past, and it had whipped round after him, and looked into an empty can when he came out again.
      const [, y, z] = s.ride.at, o = at(0, 0, 0), e = at(1, 0, 0), deep = (s.ride.at[0] - o[0]) * (e[0] - o[0]) + (z - o[2]) * (e[2] - o[2])
      return { at: at(Math.min(-4.6, deep - 5.6), -0.7, -1.5), aim: at(6, 0.2 + 0.12 * (y - LIES.at[1]), 0.1 * (z - LIES.at[2])), up: [0, 1, 0], wide: 1.02, both: true }
    },
  })
}
