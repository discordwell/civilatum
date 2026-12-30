import { along, box, hex, mix3, tube, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { honey, lathe, line as rod, sides } from '../../../roll/props/kit'
import { playing, lineOf } from '../../isle/lines'
import { groove } from '../../isle/lines/soft'
import { say } from '../../ride'
import { STUFF, type Actor, type Body } from '../../types'
import { at, part, put } from './bake'
import { canvas } from './town'

// What the line of this place (line.ts) needs in the river: a raft to come down on, and three logs that will not lie still.

const DT = 1 / 60
/** Where he comes down: on a raft off the beach. A jetty goes out to it, for whoever has fallen into the river and wants to go on from here. */
/** Its middle line, from the beach to the raft; and how wide it is. */
export const JETTY: readonly [V3, V3] = [[-222.4, 1.75, 77.4], [-222.4, 0.72, 62.2]]
export const JETTY_WIDE = 3.4
export const RAFT = { at: [-222.5, 0.62, 58.4] as V3, yaw: 0.06, half: [3.4, 0.3, 2.7] as V3 }
/** Three logs up the river, past Greg, end to end but not quite: middle, the way they lie, half their length, and how far and how fast each swings. */
export const LOGS: readonly { at: V3; yaw: number; long: number; swings: number; beat: number }[] = [
  { at: [-213.9, 0.72, 58.3], yaw: 0.03, long: 4.7, swings: 0.25, beat: 0.6 },
  { at: [-203.5, 0.72, 58.4], yaw: -0.04, long: 4.6, swings: 0.4, beat: 0.74 },
  { at: [-193.5, 0.72, 58], yaw: 0.07, long: 4.3, swings: 0.3, beat: 0.66 },
]
const WIDE = 1
export interface RiverMe { t: number; load: number[]; turn: number[] }
export const logAt = (me: RiverMe, i: number): { f: Frame; v: V3 } => {
  const { at: o, yaw, swings, beat } = LOGS[i]!
  const a = me.t * DT * beat + i * 2.1
  const f = turned(o, yaw)
  const k = swings * Math.sin(a), dv = swings * Math.cos(a) * beat
  return { f: turned([o[0] + f.z[0] * k, o[1] + 0.07 * Math.sin(me.t * 0.05 + i) - 0.16 * (me.load[i] ?? 0), o[2] + f.z[2] * k], yaw + 0.03 * Math.sin(a * 1.3)), v: [f.z[0] * dv, 0, f.z[2] * dv] }
}
export const raftAt = (me: RiverMe): Frame => turned([RAFT.at[0], RAFT.at[1] - RAFT.half[1] - 0.02 + 0.06 * Math.sin(me.t * 0.04) - 0.1 * (me.load[3] ?? 0), RAFT.at[2]], RAFT.yaw, 0.012 * Math.sin(me.t * 0.031), 0.012 * Math.sin(me.t * 0.027))
export const river: Actor<RiverMe> = {
  id: 'trail.logs', at: [-200, 0, 57], wakes: 110, seen: 260,
  begin: () => ({ t: 0, load: [0, 0, 0, 0], turn: [0, 0, 0] }),
  step(me, s) {
    me.t = s.tick
    const r = s.ride, on = !s.fall && !r.air
    // The jetty is worn in the middle, by everybody who has gone back for another try.
    if (on && s.input.drive && r.at[1] > 0.3 && Math.abs(r.at[0] - JETTY[0][0]) < JETTY_WIDE / 2 + 0.2 && r.at[2] < JETTY[0][2] && r.at[2] > JETTY[1][2]) groove(s, [1, 0, 0], r.at[0] - JETTY[0][0])
    for (let i = 0; i < 4; i++) {
      const f = i < 3 ? logAt(me, i).f : raftAt(me)
      const [dx, dz] = [r.at[0] - f.o[0], r.at[2] - f.o[2]]
      const a = Math.abs(dx * f.x[0] + dz * f.x[2]), b = Math.abs(dx * f.z[0] + dz * f.z[2])
      const mine = on && r.at[1] > f.o[1] - 0.4 && r.at[1] < f.o[1] + 1.4 && a < (i < 3 ? LOGS[i]!.long : RAFT.half[0]) + 0.3 && b < (i < 3 ? 1.3 : RAFT.half[2])
      // Somebody has hollowed them out a little, for a boat, and has given it up.
      if (mine && i < 3 && playing(lineOf(s, 'trail'))) groove(s, f.z, dx * f.z[0] + dz * f.z[2], 1.2)
      if (mine && me.load[i]! < 0.15) say(s, 'splash', 1, [r.at[0], 0.3, r.at[2]], 0.25)
      me.load[i]! += ((mine ? 1 : 0) - me.load[i]!) * 0.12
      if (i < 3) me.turn[i]! += (mine ? 0.6 * Math.sin(me.t * 0.05) : 0.25 * Math.sin(me.t * 0.012 + i)) * DT
    }
  },
  body(me) {
    const { half } = RAFT
    return [...LOGS.map(({ long }, i): Body => {
      const { f, v } = logAt(me, i)
      return { shape: 'box', f: at(f, [0, -0.35, 0]), half: [long, 0.4, WIDE], floor: 'wood', v }
    }), { shape: 'box', f: raftAt(me), half, floor: 'wood' }]
  },
  draw(me, s) {
    LOGS.forEach(({ long }, i) => {
      const { f } = logAt(me, i)
      put(s, part(`river log ${i}`, (k) => log(k, long)), at(at(f, [0, -1.08, 0]), [0, 0, 0], 0, me.turn[i]!))
    })
    put(s, part('raft', raft), raftAt(me))
  },
}
const bark = hex(0x8a4f33), cut = hex(0xf0c07c)
/** Along x, round, with rings at both ends and the stubs of two branches. */
function log(s: Sink, long: number): void {
  const n = 9
  tube(s, along(Array.from({ length: n }, (_, i): V3 => [-long + (2 * long * i) / (n - 1), 0.03 * Math.sin(i * 2.4), 0]), (u) => 1.13 + 0.03 * Math.sin(u * 17), [0, 0, 1]), { c: bark, segs: 11, stuff: STUFF.matt, caps: false })
  for (const x of sides) for (const [r, c, d] of [[1.13, cut, 0], [0.8, mix3(cut, bark, 0.35), 0.006], [0.68, cut, 0.012], [0.22, mix3(cut, bark, 0.4), 0.018]] as const) lathe(s, at(WORLD, [x * long, 0, 0], 0, 0, x * -Math.PI / 2), [[d, r], [d + 0.004, r]], c, 12, 0, 'top')
  rod(s, WORLD, [long * 0.4, 0.2, 0.95], [long * 0.46, 0.3, 1.45], 0.13, bark, 6)
  rod(s, WORLD, [-long * 0.5, 0.1, -0.95], [-long * 0.54, 0.12, -1.4], 0.1, bark, 6)
  // Where it has lost its bark it is pale.
  for (const [x, a] of [[-1.4, 0.4], [1.9, 2.6], [0.2, 4.4]] as const) box(s, at(at(WORLD, [x, 0, 0], 0, a), [0, 1.145, 0]), [0.7, 0.012, 0.18], cut, 0)
}
function raft(s: Sink): void {
  const { half } = RAFT, n = 6
  for (let i = 0; i < n; i++) {
    const z = -half[2] + ((i + 0.5) * 2 * half[2]) / n, long = half[0] + 0.18 * Math.sin(i * 7)
    tube(s, along([[-long, -0.12, z], [0, -0.1 + 0.02 * Math.sin(i * 3), z], [long, -0.12, z]], () => 0.42, [0, 0, 1]), { c: i % 2 ? bark : mix3(bark, honey, 0.25), segs: 9, caps: true })
    for (const x of sides) lathe(s, at(WORLD, [x * long, -0.12, z], 0, 0, x * -Math.PI / 2), [[0.01, 0.36], [0.014, 0.36]], cut, 10, 0, 'top')
  }
  // Straw, for soft landings.
  for (let i = 0; i < 46; i++) box(s, at(WORLD, [2.3 * Math.sin(i * 2.4) * Math.sqrt((i + 1) / 46), 0.29 + 0.03 * (i % 3), 1.9 * Math.cos(i * 2.4) * Math.sqrt((i + 1) / 46)], i * 1.3, 0.1 * Math.sin(i)), [0.62, 0.03, 0.12], mix3(hex(0xf0b63e), canvas, (i * 7) % 10 / 22), 0)
  for (const x of [-2.9, 2.9]) box(s, at(WORLD, [x, 0.27, 0], 0.03 * x), [0.16, 0.06, half[2] - 0.1], honey, STUFF.wood)
}
