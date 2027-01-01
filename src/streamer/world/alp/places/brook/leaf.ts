import { add, mix3, tube, turned, type Frame, type V3 } from '../../../../deadwatch/ending/mesh'
import { splash } from '../../../isle/pocket/smoke'
import { clamp, mix } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { wrap } from '../../../ride/tuning'
import type { Prop, Site, State } from '../../../types'
import { metreAt, middle } from '../../stream'
import { ALP } from '../../stuff'
import { butter, sheet } from './plants'
import { STONES } from './stones'

// The second ride: a leaf of butterbur, as large as a boat, that has come loose and lies at the shore of the mill's pool. Whoever rolls onto it goes with it, down five steps and through the pools between them; A and D lean it to one side, Space hops off.

const ID = 'brook.leaf', SIZE = 3.5
/** From the shore of the mill's pool to the gravel of the last one, in metres of the run. */
const FROM = metreAt(215, -59), TO = metreAt(271.4, 69)
interface Boat { tick: number; i: number; v: number; /** How far it is from the middle to the left, and how fast that changes. */ side: number; slip: number; yaw: number; spin: number; tilt: number; rides: boolean; since: number; bump: number; ends: number }
const moored = (): Boat => ({ tick: 0, i: FROM, v: 0, side: -(middle(1, FROM).wide - 3.1), slip: 0, yaw: -0.9, spin: 0, tilt: 0, rides: false, since: 0, bump: 0, ends: 0 })
/** Where it lies: just over the water, and how far that goes down there. */
function lies({ i, side }: Boat): { at: V3; way: number; nose: number } {
  const m = middle(1, i), [wx, wz] = m.way, a = middle(1, i - 1.6), b = middle(1, i + 1.6)
  return { at: [m.x + wz * side, m.y + 0.42, m.z - wx * side], way: Math.atan2(-wz, wx), nose: Math.atan2(b.y - a.y, 3.2) }
}
/** Where it lies and waits. */
export const leafAt = (): V3 => lies(moored()).at
export function leaf(site: Site): void {
  site.actor<Boat>({
    id: ID, at: [218, 42, -40], wakes: 260, seen: 260,
    begin: moored,
    step(me, s) {
      me.tick = s.tick
      const r = s.ride, { at, way, nose } = lies(me), m = middle(1, me.i), on = me.rides && s.held === ID
      if (!me.rides) {
        me.bump = Math.sin(s.tick / 47) * 0.04
        if (me.ends) {
          // Nobody looks: another one has come down to the shore.
          if (Math.hypot(r.at[0] - at[0], r.at[2] - at[2]) > 60 || s.tick - me.ends > 2400) Object.assign(me, moored())
          return
        }
        if (r.kind !== 'wheel' || s.held || s.fall || s.rail || s.tick - me.since < 90 || Math.hypot(r.at[0] - at[0], r.at[2] - at[2]) > 2.5 || Math.abs(r.at[1] - at[1]) > 1.6) return
        Object.assign(me, { rides: true, since: s.tick, v: 1 })
        s.held = ID
        say(s, 'splash', 2, r.at, 0.35)
        return
      }
      const u = clamp((s.tick - me.since) / 50), lean = on ? s.input.lean : 0, falls = Math.max(0, -nose)
      // As fast as the water, faster over each step; it goes round what lies in its way, and where he leans.
      me.v += (4.6 + falls * 13 - me.v) * 0.05
      let push = -me.side * 0.55 - lean * 9
      for (const o of STONES) {
        const dx = o.x - at[0], dz = o.z - at[2], go = dx * m.way[0] + dz * m.way[1]
        if (go < -1.5 || go > 9 || o.top < m.y - 0.6) continue
        const off = me.side - (dx * m.way[1] - dz * m.way[0] + me.side), room = o.r + SIZE * 0.72
        if (Math.abs(off) < room) push += (off >= 0 ? 1 : -1) * (room - Math.abs(off)) * 9 * (1 - clamp(go / 9))
        if (go < o.r + 1.4 && go > -1 && Math.abs(off) < o.r + 1.5 && s.tick - me.ends > 30 && me.v > 2.5 && Math.abs(dx) + Math.abs(dz) < o.r + SIZE * 0.7) { me.spin += (off >= 0 ? 1 : -1) * 1.5; me.slip += (off >= 0 ? 1 : -1) * 2.4; me.v *= 0.8; me.ends = s.tick; say(s, 'bump', 1, at, 0.5) }
      }
      me.slip += (push - me.slip * 2.6) / 60
      const most = Math.max(1, m.wide - 2.6)
      me.side = clamp(me.side + me.slip / 60, -most, most)
      if (Math.abs(me.side) === most) me.slip *= -0.3
      me.i += me.v * Math.min(1, 0.2 + u) / 60
      me.spin += (wrap(way - me.slip * 0.08 - me.yaw) * 1.6 - me.spin * 1.4) / 60
      me.yaw = wrap(me.yaw + me.spin / 60)
      me.tilt += (nose - me.tilt) * 0.16
      if (falls > 0.35 && s.tick % 9 === 0) say(s, 'water', 0, at, 0.8)
      const done = me.i >= TO
      if (on && r.kind === 'wheel') {
        const k = Math.min(1, u * 2), to: V3 = [at[0], at[1] + 0.02 + me.bump, at[2]]
        r.at = mix3(r.at, to, k < 1 ? 0.18 : 1) as V3
        // He balances on it: against the bend, and back when it dips.
        Object.assign(r, { yaw: wrap(r.yaw + wrap(me.yaw - r.yaw) * 0.12), v: 0, side: 0, vy: 0, air: 0, lean: mix(r.lean, clamp(me.slip * 0.07 + Math.sin(s.tick / 19) * 0.07, -0.5, 0.5), 0.1), leanV: 0, danger: 0, trouble: 0, wet: 0, help: 40, up: [Math.sin(me.tilt) * -Math.cos(me.yaw), 1, Math.sin(me.tilt) * Math.sin(me.yaw)] })
        if (done || (s.input.jump && s.tick - me.since > 40)) {
          s.held = null
          // At the end it runs onto the gravel, and he off it.
          Object.assign(r, { v: 5, vy: done ? 3.2 : 6.5, air: 1, up: [0, 1, 0], ...(done ? { yaw: wrap(way - Math.PI / 2) } : {}) })
          say(s, 'jump', 2, r.at, 0.7)
          if (!done) return
        }
      }
      if (done || s.tick - me.since > 60 * 60) Object.assign(me, { rides: false, since: s.tick, ends: s.tick, v: 0, spin: 0 })
    },
    copies: (me) => { const f = frame(me); return [{ prop: boats[me.rides ? 1 : 0]!, at: Float32Array.of(...f.o, ...f.x, ...f.y, ...f.z), n: 1 }] },
    draw(me, _sink, s) { spray(me, s) },
    lure: (me) => (me.rides || me.ends ? null : lies(me).at),
  })
}
/** It as it lies there, and with him in the middle of it: its stalk trails behind it. */
const boats = [0, 1].map((k): Prop => ({
  id: `leaf.boat.${k}`, seen: 260,
  draw(s) {
    const shape = butter(SIZE, 4, 0.2)
    sheet(s, (u, v) => { const [x, y, z] = shape((u + 1) / 2, v); return [x, y - 0.1 - k * 0.12 * Math.exp(-(x * x + z * z) / 1.6), z] }, 7, 44, (u, v) => mix3(mix3([0.24, 0.42, 0.14], [0.42, 0.55, 0.2], (u + 1) / 2), [0.56, 0.62, 0.32], 0.5 * Math.max(0, Math.cos((v * 2 - 1) * 2.86 * 7.5)) ** 6), ALP.leaf)
    tube(s, [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) => ({ o: [-0.4 - 5.2 * u, -0.05 - 0.25 * u * u, 0.8 * Math.sin(u * 2.7) * u] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: 0.2 - 0.08 * u, rz: 0.2 - 0.08 * u })), { c: [0.45, 0.33, 0.22], stuff: ALP.stalk, segs: 7 })
  },
}))
const frame = (me: Boat): Frame => turned(add(lies(me).at, [0, 1, 0], me.bump), me.yaw, me.slip * 0.03 + 0.03 * Math.sin(me.tick / 31), me.tilt)
/** What it throws up where it comes down a step. */
function spray(me: Boat, s: State): void {
  if (!me.rides || me.tilt > -0.25) return
  const f = frame(me)
  for (let i = 0; i < 14; i++) { const t = s.tick / 60 + i * 0.071, u = (t * 2.3) % 1, a = ((i * 2.4 + Math.floor(t * 2.3)) % 6.283), v: V3 = [Math.cos(a) * 3, 4 - 12 * u, Math.sin(a) * 3]; splash(add(add(f.o, f.x, 1.5), [Math.cos(a) * (1.6 + 1.6 * u), 2.2 * u - 2.6 * u * u, Math.sin(a) * (1.6 + 1.6 * u)]), v, 0.3 + 0.4 * u, 0.9 * (1 - u), i) }
}
