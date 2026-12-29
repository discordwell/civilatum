import { box, hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { at, gold, orange } from '../../../roll/props/kit'
import { oldCar } from '../../cast'
import { say } from '../../ride'
import { STUFF, type Actor, type Body, type Site, type V3 } from '../../types'
import { along, LONG } from './road'

// The empty old car keeps every traffic rule there is. It stops at BUS and opens its door for four seconds, while Grandma looks the
// other way. It stops at ROAD CLOSED, waits, honks once, turns round and drives the whole ring back to the other side of it.
// Whoever lands on its roof is taken along.

const FAST = 7, WALL = [612, 644] as const, BUS = [-4, 9] as const
export const CAR = 'old-car'
interface CarMe { s: number; side: number; yaw: number; v: number; way: 1 | -1; stop: number; why: '' | 'bus' | 'wall' | 'him'; honk: number; hit: number; turn: number; blink: number; served: number; y: number }

export function car(site: Site): void {
  const first = along(120)
  const me: Actor<CarMe> = {
    id: CAR, at: [0, 5, 0], wakes: 1e4, seen: 1e4,
    begin: () => ({ s: 120, side: 2, yaw: first.yaw, v: 0, way: 1, stop: 0, why: '', honk: 0, hit: 0, turn: 0, blink: 0, served: 0, y: site.land(first.x, first.z) }),
    step(m, s, w) {
      const here = along(m.s, m.side)
      const o: V3 = [here.x, m.y, here.z]
      m.honk = Math.max(0, m.honk - 1 / 14)
      m.hit = Math.max(0, m.hit - 1 / 20)
      let want = FAST
      // To keep right it goes on the inner side one way and on the outer side the other; at the pins it makes room.
      let lane = m.way * 2.1
      if (Math.abs(m.s - 832) < 26) lane = 4.4
      const him = s.fall?.him.at ?? s.ride.at
      const gap = Math.hypot(him[0] - o[0], him[2] - o[2])
      const ahead = (Math.cos(m.yaw) * (him[0] - o[0]) - Math.sin(m.yaw) * (him[2] - o[2])) / (gap || 1)
      const low = him[1] < m.y + 2
      if (m.stop > 0) {
        want = 0
        m.stop--
        if (m.stop === 0) {
          if (m.why === 'wall') {
            m.way = m.way > 0 ? -1 : 1
            m.blink = 150
          }
          m.why = ''
        } else if (m.why === 'wall' && m.stop === 60) honk(m, s, o)
      } else {
        const wall = m.way > 0 ? WALL[0] : WALL[1]
        const left = (wall - m.s) * m.way
        if (left < 1 && left > -6) [m.stop, m.why, m.blink] = [260, 'wall', 300]
        const bus = m.way > 0 ? BUS[0] + LONG : BUS[1]
        if (Math.abs(m.s - bus) < 1 && s.tick - m.served > 1200) [m.stop, m.why, m.served] = [300, 'bus', s.tick]
        // Somebody in front of it: it honks, indicates, and drives round him with a wide berth.
        if (gap < 13 && ahead > 0.7 && low) {
          if (m.honk <= 0 && s.tick % 70 === 0) honk(m, s, o)
          lane += Math.sign(lane) * -3.4
          m.blink = Math.max(m.blink, 40)
          if (gap < 6) want = 1.5
        }
      }
      m.blink = Math.max(0, m.blink - 1)
      m.v += Math.max(-0.12, Math.min(0.06, want - m.v))
      m.side += Math.max(-0.05, Math.min(0.05, lane - m.side)) * (m.v / FAST)
      m.s = (m.s + (m.way * m.v) / 60 + LONG) % LONG
      m.turn += m.v / 60 / 0.67
      const p = along(m.s, m.side)
      const to = p.yaw + (m.way < 0 ? Math.PI : 0)
      const off = Math.atan2(Math.sin(to - m.yaw), Math.cos(to - m.yaw))
      m.yaw += Math.max(-0.03, Math.min(0.03, off * 0.08))
      // While it turns round it does not go.
      if (Math.abs(off) > 0.5) m.v = Math.min(m.v, 1.2)
      const y = w.solid.under(p.x, m.y + 1.6, p.z)?.y ?? m.y
      m.y += Math.max(-0.12, Math.min(0.12, y - m.y))
    },
    body(m) {
      const p = along(m.s, m.side)
      const f = turned([p.x, m.y, p.z], m.yaw)
      const v: V3 = [Math.cos(m.yaw) * m.v, 0, -Math.sin(m.yaw) * m.v]
      return [
        { shape: 'box', f: at(f, [0, 0.95, 0]), half: [2.95, 0.72, 1.5], floor: 'metal', v },
        { shape: 'box', f: at(f, [-0.25, 2.2, 0]), half: [1.6, 0.58, 1.38], floor: 'metal', v },
      ] as Body[]
    },
    hit(m, _i, hard, s) {
      const p = along(m.s, m.side)
      if (hard > 1.5) {
        m.hit = Math.min(1, hard / 7)
        honk(m, s, [p.x, m.y, p.z])
        m.blink = 160
      }
    },
    heard(m, s) {
      const p = along(m.s, m.side)
      if (Math.hypot(p.x - s.ride.at[0], p.z - s.ride.at[2]) < 40) honk(m, s, [p.x, m.y, p.z])
    },
    draw(m, sink, s, shot) {
      const p = along(m.s, m.side)
      const far = Math.hypot(p.x - shot.at[0], p.z - shot.at[2])
      if (far > 330) return
      const f = turned([p.x, m.y, p.z], m.yaw)
      oldCar(sink, f, { turn: m.turn, honk: m.honk, hit: m.hit, far: Number(far > 60) })
      if (far > 90) return
      lights(sink, s.tick, m)
      function lights(k: Sink, tick: number, c: CarMe): void {
        const on = c.blink > 0 && tick % 30 < 15
        // It indicates to the side it is going to; when it waits, to both.
        for (const side of [-1, 1]) for (const x of [-2.95, 2.95]) {
          const lit = on && (c.stop > 0 || side === c.way)
          box(k, at(f, [x, 1.12, side * 1.42]), [0.06, 0.13, 0.13], lit ? hex(0xffd23a) : orange, lit ? STUFF.glow : 1)
        }
        // Its door, for whoever wants to get on.
        if (c.why !== 'bus') return
        const u = Math.min(1, (300 - c.stop) / 30, c.stop / 30)
        const hinge = at(f, [0.9, 0.62, c.way * 1.46], c.way * u * 1.15)
        box(k, at(hinge, [-0.75, 0.42, 0]), [0.72, 0.4, 0.05], hex(0xef273a), 1)
        box(k, at(hinge, [-1.2, 0.6, c.way * 0.06]), [0.12, 0.03, 0.03], gold, 1)
      }
    },
  }
  const honk = (m: CarMe, s: Parameters<Actor<CarMe>['step']>[1], o: V3): void => {
    m.honk = 1
    say(s, 'honk', 2, o, 0.8, CAR)
  }
  site.actor(me)
}
