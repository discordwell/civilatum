import { turned } from '../../deadwatch/ending/mesh'
import { seagull } from '../cast'
import { lives } from '../cast/craft/alive'
import { say } from '../ride/moments'
import type { Actor, V3 } from '../types'

// Gulls on posts (cast/seagull.ts). They turn their heads after him, as whoever has seen what somebody has there, and look away when he looks; when he comes by fast they all but
// fall off.

/** Where one sits: its feet, and which way it looks when nobody is about. */
export interface Seat { at: V3; yaw: number }
interface Gull { look: number; up: number }
/** Metres within which they watch him; and how near and how fast he has to come by. */
const SEES = 45, NEAR = 6.5, FAST = 7

export function gulls(id: string, seats: readonly Seat[]): Actor<Gull[]> {
  const n = seats.length, mid = [0, 1, 2].map((k) => seats.reduce((sum, { at }) => sum + at[k]! / n, 0)) as unknown as V3
  return {
    id, at: mid, wakes: 120, seen: 150,
    begin: () => seats.map(() => ({ look: 0, up: 0 })),
    step(me, s) {
      const r = s.ride
      for (const [i, g] of me.entries()) {
        const { at, yaw } = seats[i]!, d: V3 = [r.at[0] - at[0], r.at[1] + 2 - at[1], r.at[2] - at[2]], far = Math.hypot(...d)
        const want = far < SEES ? Math.atan2(-d[2], d[0]) - yaw : Math.sin(s.tick / 140 + i * 2) * 0.7
        g.look += (Math.max(-2.7, Math.min(2.7, Math.atan2(Math.sin(want), Math.cos(want)))) - g.look) * 0.16
        const near = far < NEAR && Math.abs(r.v) > FAST
        if (near && g.up < 0.05) say(s, 'gull', 1, at, 0.7)
        g.up += ((near ? 1 : 0) - g.up) * (near ? 0.3 : 0.05)
      }
    },
    draw(me, sink, s, shot) {
      for (const [i, g] of me.entries()) {
        const { at, yaw } = seats[i]!
        if (Math.hypot(at[0] - shot.at[0], at[1] - shot.at[1], at[2] - shot.at[2]) > 130) continue
        const flap = g.up > 0.08 ? g.up * (0.5 + 0.5 * Math.sin(s.tick * 0.62)) : 0
        seagull(sink, turned([at[0], at[1] + g.up * 0.5, at[2]], yaw, 0, g.up * 0.25), { look: g.look, flap, live: lives(s, me, i) })
      }
    },
  }
}
