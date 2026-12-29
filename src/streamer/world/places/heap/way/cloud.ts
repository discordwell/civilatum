import { add, box, hex, mix3, mul, type Sink, turned } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride'
import { wrap } from '../../../ride/tuning'
import type { Actor, Site, V3 } from '../../../types'
import { ACTS, hard, lively } from './acts'
import { pup } from './pup'
import { beside, locate } from './route'

// The last bit of the storm lives up here. It is glad that somebody has come, and keeps right over him. Where it has rained the road is slippery:
// he slides where he leans.

const K = ACTS.findIndex((a) => a.id === 'cloud')
const HOME = beside(ACTS[K]!.from + 9, -4.6, 1.6)
const T = { ahead: 3, aside: 1.9, high: 6.3, grip: 0.35, slides: 8, carries: 0.13, wet: 1.5, every: 7 }
interface Me { at: V3; v: V3; yaw: number; glad: number; since: number; flash: number }
const cloud: Actor<Me> = {
  id: 'heap.way.cloud', at: [-14, 38, -36], wakes: 80, seen: 170, begin: () => ({ at: HOME, v: [0, 0, 0], yaw: 0.6, glad: 0, since: 0, flash: -99 }),
  step(me, s) {
    const r = s.ride
    const here = r.kind === 'wheel' ? locate(r.at) : null
    const comes = !!here && !s.held && here.d > ACTS[K]!.from - 8 && here.d < ACTS[K]!.to + 1
    if (comes && !me.since) say(s, 'purr', 2, me.at)
    me.since = comes ? me.since || s.tick : 0
    me.glad += ((comes ? 1 : 0) - me.glad) * (comes ? 0.06 : 0.02)
    // Before him and over him, its face to him, and it hops along on a spring.
    const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
    const by: V3 = comes ? [c * r.v, 0, -n * r.v] : [0, 0, 0]
    const to: V3 = comes ? [r.at[0] + c * T.ahead - n * T.aside, r.at[1] + T.high, r.at[2] - n * T.ahead - c * T.aside] : HOME
    const [stiff, damp] = comes ? [46, 9.5] : [3, 3]
    me.v = [0, 1, 2].map((k) => me.v[k]! + ((to[k]! - me.at[k]!) * stiff - (me.v[k]! - by[k]!) * damp) / 60) as unknown as V3
    me.at = add(me.at, me.v, 1 / 60)
    const face = comes ? Math.atan2(me.at[2] - r.at[2], r.at[0] - me.at[0]) : 0.6
    me.yaw += wrap(face - me.yaw) * 0.1
    if (comes && s.tick - me.since > 60 && (s.tick - me.since) % 150 === 0) {
      me.flash = s.tick
      say(s, 'thunder', 2, me.at, 0.4)
    }
    if (!comes || !here || here.d < ACTS[K]!.from || r.kind !== 'wheel' || r.air || s.fall) return
    // It rains on him.
    if (s.tick % T.every === 0 && Math.abs(here.aside) < 3.4) {
      const at = add(r.at, by, 0.12)
      s.slick = [...(s.slick ?? []).filter((p) => s.tick < p.till), { at, r: T.wet, grip: T.grip + 0.5 * Math.max(0, 1 - hard(s, K)), till: s.tick + 540 }]
    }
    // On ice a lean is a slide: it shows at once, and there he goes.
    lively(s, r, 3)
    r.side += (Math.sin(r.lean) * T.slides) / 60
    // And the bend of the road carries him out.
    r.side += (T.carries * hard(s, K) * Math.max(0, r.v - 2)) / 60
  },
  draw(me, sink, s) {
    const t = s.tick / 60
    const him: V3 = s.fall ? s.fall.him.at : add(s.ride.at, [0, 2.6, 0])
    for (const p of s.slick ?? []) puddle(sink, p.at, p.r, Math.min(1, (p.till - s.tick) / 90))
    const f = turned(me.at, me.yaw)
    const size = 1.35
    pup(sink, { o: f.o, x: mul(f.x, size), y: mul(f.y, size), z: mul(f.z, size) }, { t, target: me.glad > 0.1 ? him : undefined, glad: me.glad, sleeps: Math.max(0, 1 - me.glad * 6), flash: Math.max(0, 1 - (s.tick - me.flash) / 14) })
    if (me.glad < 0.2) return
    for (let i = 0; i < 46; i++) {
      const u = (i * 0.618 + s.tick * 0.03) % 1
      const a = i * 2.4, q = Math.sqrt((i * 0.37) % 1) * 1.9
      const mid = mix3(me.at, s.ride.at, u * 0.8)
      box(sink, turned([mid[0] + Math.cos(a) * q, me.at[1] - 0.8 - u * (me.at[1] - s.ride.at[1] - 0.7), mid[2] + Math.sin(a) * q], 0), [0.022, 0.2, 0.022], drop, 3)
    }
  },
}
const drop = hex(0xcfeaff), wet = hex(0x4f629c), shine = hex(0xa9c4f2)
/** A puddle that lies as the road lies. */
function puddle(s: Sink, at: V3, r: number, u: number): void {
  const here = locate(at)
  const go = here?.go ?? [1, 0, 0]
  const y = (x: number, z: number, up: number): V3 => [at[0] + x, at[1] + up + ((x * go[0] + z * go[2]) * go[1]) / (go[0] ** 2 + go[2] ** 2 || 1), at[2] + z]
  for (const [k, c, up] of [[1, wet, 0.05], [0.62, shine, 0.07]] as const) for (let i = 0; i < 9; i++) {
    const p = (j: number): V3 => {
      const a = (j % 9) * 0.698 + at[0], q = r * k * u * (0.86 + 0.22 * Math.sin((j % 9) * 2.3 + at[2]))
      return y(Math.cos(a) * q, Math.sin(a) * q * 0.86 + (k < 1 ? -0.2 : 0), up)
    }
    s.room(3)
    for (const v of [y(0, k < 1 ? -0.2 : 0, up), p(i + 1), p(i)]) s.corner(v[0], v[1], v[2], 0, 1, 0, c, 1)
  }
}
export const raining = (site: Site): void => site.actor(cloud)
