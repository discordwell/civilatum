import { clamp, turned, type V3 } from '../../../../deadwatch/ending/mesh'
import { soft } from '../../../fx/memory'
import { lastSaid, say } from '../../../ride/moments'
import { DT, wrap } from '../../../ride/tuning'
import type { Actor, Body, State } from '../../../types'
import { COCK, COCK_SIZE, hen, type HenPose } from './hen'
import { COCK_AT, HOUSE, RIDGE, ROOF } from './plan'

// The cock on the ridge. It is his. He makes no room; but when he crows he does it with his whole body, on the tips of his toes and with his eyes shut, and then there is a way between his legs. (A stand-in for the one of alp/folk/hens.ts.)

/** In seconds: he breathes in, he crows, he comes down again and looks where the other one has got to. */
const T = { in: 0.55, crow: 2.5, down: 0.5, again: 4.2 } as const
export interface CockMe { crows: number; next: number; rise: number; turn: number; /** Ticks somebody has stood before him. */ waits: number; under: number }
export const COCK_ID = 'hens.cock'
const FOOT: V3 = [COCK_AT.x, ROOF.ridge + RIDGE + 0.02, COCK_AT.z]
/** Since when he crows, in seconds; below 0 he does not. */
const since = (me: CockMe, s: State): number => (me.crows ? (s.tick - me.crows) * DT : -1)
/** So high on his toes he is, 0 to 1. */
const tall = (t: number): number => (t < 0 ? 0 : clamp(t / T.in) * clamp((T.in + T.crow + T.down - t) / T.down))

export const cock: Actor<CockMe> = {
  id: COCK_ID, at: FOOT, wakes: 150, seen: 420, hears: 40,
  begin: () => ({ crows: 0, next: 400, rise: 0, turn: 0, waits: 0, under: 0 }),
  step(me, s) {
    const [x, y, z] = s.ride.at, up = y > ROOF.ridge - 3 && Math.abs(z - HOUSE.z) < 6, far = Math.abs(x - FOOT[0]), t = since(me, s)
    if (t > T.in + T.crow + T.down) { me.crows = 0; me.next = s.tick + T.again * 60 }
    // He stands there, and nobody gets past: whoever comes along stops before him, and is looked at with one eye and then with the other.
    const r = s.ride, comes = up && !s.fall && (FOOT[0] - x) * Math.cos(r.yaw) * Math.sign(r.v || 1) > 0
    if (comes && me.rise < 0.5 && far < 10) { const most = Math.max(0, (far - 3.1) * 1.6); if (Math.abs(r.v) > most) r.v += (Math.sign(r.v) * most - r.v) * 0.22 }
    me.waits = up && far < 5 && Math.abs(r.v) < 1.2 ? me.waits + 1 : 0
    // The sun has come up; a bell has rung; or somebody has stood before him long enough: that is a morning too.
    const rang = lastSaid(s, 'bell')
    if (!me.crows && (s.tick > me.next || me.waits > 84 || (rang && s.tick - rang.tick === 40))) me.crows = s.tick
    if (me.crows && Math.abs(t - T.in) < DT / 2 + 1e-6) say(s, 'crow', 4, [FOOT[0] + 3, FOOT[1] + 9, FOOT[2]], 1)
    me.rise += (tall(t) - me.rise) * 0.3
    if (far < 1.5 && up && me.rise > 0.5) me.under = s.tick
    const to = up && far < 20 ? wrap(Math.atan2(FOOT[2] - z, x - FOOT[0])) : 0.5 * Math.sin(s.tick * 0.004)
    me.turn += clamp(to - me.turn, -0.05, 0.05)
  },
  // Whoever squeaks before him is answered.
  heard(me, s) { if (!me.crows) me.crows = s.tick },
  draw(me, sink, s) {
    const now = s.tick * DT, t = since(me, s), crowing = t > T.in && t < T.in + T.crow, r = me.rise, lost = me.under && s.tick - me.under < 200 && !me.crows
    const eye = Math.floor(s.tick / 64) % 2 ? 1 : -1, passed = s.ride.at[0] < FOOT[0], shake = crowing ? Math.sin(now * 52) * 0.02 : 0
    const p: HenPose = {
      at: [FOOT[0], FOOT[1], FOOT[2]], yaw: 0, step: 0.35, stride: 0.5, size: COCK_SIZE,
      // Drawn up from his toes to his comb, his neck stretched, his beak to the sky.
      low: -1.05 * r + (lost ? 0.5 : 0), rear: 0.42 * r - (lost ? 0.5 : 0), head: lost ? [-1.2, -3.6] : [0.25 * r + shake, 0.95 * r + shake],
      turn: crowing || r > 0.4 ? 0 : lost ? Math.PI * 0.92 : clamp(me.turn - eye * 1.05, -1.7, 1.7), nod: lost ? 0.6 : -0.62 * r + (r < 0.2 && s.ride.at[1] > ROOF.ridge - 3 && !passed ? 0.3 : 0), cock: r > 0.3 ? 0 : eye * 0.3,
      open: crowing ? 0.75 + 0.25 * Math.sin(now * 31) : 0, shut: r > 0.5 ? 1 : 0, wings: 0.75 * r + (t >= 0 && t < T.in ? 0.5 * Math.sin((t / T.in) * Math.PI) : 0), flap: t >= 0 && t < T.in ? 0.5 * Math.sin(t * 34) : 0.05 * Math.sin(now * 20) * r, tail: 0.12 * Math.sin(now * 0.9) - 0.3 * r,
    }
    const head = hen(sink, COCK(), p, 7, now)
    // It is cold up there: one sees what he says.
    if (crowing) for (let i = 0; i < 6; i++) { const u = ((now * 1.6 + i / 6) % 1), o = head.o; soft({ at: [o[0] + 1.6 + u * 4.5, o[1] + 0.7 + u * 2.6, o[2] + 0.5 * Math.sin(i * 2 + now)], size: 0.35 + 1.5 * u, tint: [1, 0.95, 0.88], thick: 0.26 * (1 - u) * clamp((t - T.in) * 4), odd: i / 6 }) }
  },
  body(me): readonly Body[] {
    // On his toes there is room under him, as high as a mouse with his helmet on.
    const o = turned([FOOT[0], FOOT[1] + (me.rise > 0.45 ? 9.5 : 4.4), FOOT[2] + 0.45], 0)
    return [{ shape: 'box', f: o, half: [1.5, me.rise > 0.45 ? 2 : 4.4, 2], floor: 'cloth' }]
  },
  where: () => FOOT,
}
