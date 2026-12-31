import { box, hex, mix3, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { raftOf, riverLog } from '../../cast/figures/log'
import { playing, lineOf } from '../../isle/lines'
import { groove } from '../../isle/lines/soft'
import { say } from '../../ride'
import type { Actor, Body } from '../../types'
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
    // Between the raft and the head of the jetty there is half as much room as a cheese takes: the water presses it out to one side. The raft had pressed it in between the legs, one swimmer in fifteen (2026-12-31).
    const [aside, on_] = [r.at[0] - JETTY[1][0], r.at[2] - JETTY[1][2]]
    if (on && r.kind === 'wheel' && r.wet > 0.3 && Math.abs(aside) < 2.6 && on_ > -1.6 && on_ < 0.9)
      r.at = [r.at[0] + (aside < 0 ? -1 : 1) * 1.3 * DT, r.at[1], Math.abs(aside) < JETTY_WIDE / 2 ? Math.min(r.at[2], JETTY[1][2] - 0.15) : r.at[2]]
    for (let i = 0; i < 4; i++) {
      const f = i < 3 ? logAt(me, i).f : raftAt(me)
      const [dx, dz] = [r.at[0] - f.o[0], r.at[2] - f.o[2]]
      const a = Math.abs(dx * f.x[0] + dz * f.x[2]), b = Math.abs(dx * f.z[0] + dz * f.z[2])
      const mine = on && r.at[1] > f.o[1] - 0.4 && r.at[1] < f.o[1] + 1.4 && a < (i < 3 ? LOGS[i]!.long : RAFT.half[0]) + 0.3 && b < (i < 3 ? 1.3 : RAFT.half[2])
      // Somebody has hollowed them out a little, for a boat, and has given it up.
      if (mine && i < 3 && playing(lineOf(s, 'trail'))) groove(s, f.z, dx * f.z[0] + dz * f.z[2], 1.2)
      if (mine && me.load[i]! < 0.15) say(s, 'splash', 1, [r.at[0], 0.3, r.at[2]], 0.25)
      me.load[i]! += ((mine ? 1 : 0) - me.load[i]!) * 0.12
      // It is flat on top: it only rocks.
      if (i < 3) me.turn[i]! += ((mine ? 0.07 * Math.sin(me.t * 0.05) : 0.035 * Math.sin(me.t * 0.012 + i)) - me.turn[i]!) * 0.05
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
      riverLog(s, at(f, [0, 0.05, 0], 0, me.turn[i]!), long)
    })
    const f = at(raftAt(me), [0, RAFT.half[1], 0])
    raftOf(s, f)
    put(s, part('raft straw', straw), f)
  },
}
/** Straw, for soft landings. */
function straw(s: Sink): void {
  for (let i = 0; i < 170; i++) {
    const far = Math.sqrt((i + 1) / 170)
    box(s, at(WORLD, [2.4 * Math.sin(i * 2.4) * far, 0.03 + 0.03 * (i % 4), 2 * Math.cos(i * 2.4) * far], i * 1.3, 0.12 * Math.sin(i), 0.1 * Math.cos(i * 1.7)), [0.3 + 0.1 * Math.sin(i * 5), 0.012, 0.022], mix3(hex(0xf0b63e), canvas, ((i * 7) % 10) / 22), 0)
  }
}
