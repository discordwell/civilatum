import { add, box, hex, turned } from '../../../../deadwatch/ending/mesh'
import { stormWall } from '../../../cast'
import { say } from '../../../ride'
import type { Actor, Site, V3 } from '../../../types'
import { ACTS, hard, refereeOf } from './acts'
import { beside, locate } from './route'

// The last bit of the storm lives up here. It is glad that somebody has come, and keeps right over him. Where it has rained the road is slippery:
// he slides where he leans.

const K = ACTS.findIndex((a) => a.id === 'cloud')
const HOME = beside(ACTS[K]!.from + 7, -5, 2.4)
const T = { high: 7, grip: 0.16, slides: 5.5, wet: 1.9 }
interface Me { at: V3; v: V3; yaw: number; with: number }
const cloud: Actor<Me> = {
  id: 'heap.way.cloud', at: [-14, 38, -36], wakes: 80, seen: 170, begin: () => ({ at: HOME, v: [0, 0, 0], yaw: 0, with: 0 }),
  step(me, s) {
    const r = s.ride
    const here = r.kind === 'wheel' ? locate(r.at) : null
    const glad = !!here && !s.held && here.d > ACTS[K]!.from - 9 && here.d < ACTS[K]!.to + 1 && refereeOf(s)?.act !== undefined
    if (glad && !me.with) say(s, 'purr', 2, me.at)
    me.with = glad ? me.with + 1 : 0
    // On a spring: it overshoots, for joy.
    const to: V3 = glad ? [r.at[0], r.at[1] + T.high, r.at[2]] : HOME
    me.v = [0, 1, 2].map((k) => me.v[k]! + ((to[k]! - me.at[k]!) * (glad ? 9 : 3) - me.v[k]! * (glad ? 4.4 : 3)) / 60) as unknown as V3
    me.at = add(me.at, me.v, 1 / 60)
    const wants = glad ? r.yaw : Math.PI / 2
    me.yaw += Math.atan2(Math.sin(wants - me.yaw), Math.cos(wants - me.yaw)) * 0.06
    if (!glad || !here || here.d < ACTS[K]!.from || r.kind !== 'wheel') return
    // It rains on him.
    if (s.tick % 10 === 0) {
      const at: V3 = [me.at[0], r.at[1], me.at[2]]
      s.slick = [...(s.slick ?? []).filter((p) => s.tick < p.till), { at, r: T.wet, grip: T.grip + 0.5 * Math.max(0, 1 - hard(s, K)), till: s.tick + 600 }]
    }
    if (!r.air && !s.fall && Math.hypot(me.at[0] - r.at[0], me.at[2] - r.at[2]) < 3) r.side += (Math.sin(r.lean) * T.slides * hard(s, K)) / 60
  },
  draw(me, sink, s) {
    const f = turned(add(me.at, [0, -1.4, 0]), me.yaw)
    stormWall(sink, f, { small: 1, time: s.tick / 60, target: s.fall ? s.fall.him.at : add(s.ride.at, [0, 2.6, 0]) })
    for (const p of s.slick ?? []) box(sink, turned(add(p.at, [0, 0.03, 0]), 0), [p.r * 0.7, 0.01, p.r * 0.7], hex(0x5c6f9c), 4)
    if (me.with) for (let i = 0; i < 40; i++) {
      const u = (i * 0.618 + s.tick * 0.028) % 1
      const a = i * 2.4, q = Math.sqrt(((i * 0.37) % 1)) * 1.7
      box(sink, turned([me.at[0] + Math.cos(a) * q, me.at[1] - 0.6 - u * 6, me.at[2] + Math.sin(a) * q], 0), [0.025, 0.22, 0.025], hex(0xbfe0ff))
    }
  },
}
export const raining = (site: Site): void => site.actor(cloud)
