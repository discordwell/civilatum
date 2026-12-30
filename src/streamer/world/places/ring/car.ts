import { hex, turned, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, orange, puff } from '../../../roll/props/kit'
import { oldCar } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { tinDoor } from '../../cast/figures'
import { cursorOf } from '../../isle/cursor/state'
import { say } from '../../ride'
import { STUFF, type Actor, type Body, type Site, type State, type V3, type World } from '../../types'
import { along, LONG } from './road'

// The empty old car keeps every traffic rule there is. It stops at BUS and opens its door for four seconds, while Grandma looks the
// other way. It stops at ROAD CLOSED, waits, honks once, turns round and drives the whole ring back to the other side of it.
// Whoever lands on its roof is taken along.

const FAST = 7, WALL = [612, 644] as const, BUS = [-4, 9] as const
export const CAR = 'old-car'
export interface CarMe {
  /** With the bug carLoose it has left the road and is after him: where it is by now. */
  free: { at: V3; yaw: number; v: number; rest: number; /** How often it has had him. */ hits?: number } | null
  s: number; side: number; yaw: number; v: number; way: 1 | -1; stop: number; why: '' | 'bus' | 'wall' | 'him'; honk: number; hit: number; turn: number; blink: number; served: number; y: number
}

export function car(site: Site): void {
  const first = along(120)
  const me: Actor<CarMe> = {
    id: CAR, at: [0, 5, 0], wakes: 1e4, seen: 1e4, traffic: true,
    begin: () => ({ free: null, s: 120, side: 2, yaw: first.yaw, v: 0, way: 1, stop: 0, why: '', honk: 0, hit: 0, turn: 0, blink: 0, served: 0, y: site.land(first.x, first.z) }),
    step(m, s, w) {
      if (s.bugs.includes('carLoose')) return hunt(m, s, w)
      m.free = null
      const here = along(m.s, m.side)
      const o: V3 = [here.x, m.y, here.z]
      m.honk = Math.max(0, m.honk - 1 / 14)
      m.hit = Math.max(0, m.hit - 1 / 20)
      let want = FAST
      // To keep right it goes on the inner side one way and on the outer side the other; at the pins it makes room.
      let lane = m.way * 2.1
      // Whoever is being chased has right of way: it pulls over and waits.
      const yields = !!cursorOf(s)?.chase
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
      if (yields) [lane, want, m.blink] = [m.way * 9, Math.abs(m.side) < 8.4 ? 6 : 0, 60]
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
      // Over a hole it drives on: nobody has told it.
      const g = w.solid.under(p.x, m.y + 1.6, p.z)?.y, y = g !== undefined && g > m.y - 3 ? g : m.y
      m.y += Math.max(-0.12, Math.min(0.12, y - m.y))
    },
    body(m) {
      const { f, speed } = where(m)
      const v: V3 = [f.x[0] * speed, 0, f.x[2] * speed]
      return [
        { shape: 'box', f: at(f, [0, 0.95, 0]), half: [2.95, 0.72, 1.5], floor: 'metal', v },
        { shape: 'box', f: at(f, [-0.25, 2.2, 0]), half: [1.6, 0.58, 1.38], floor: 'metal', v },
      ] as Body[]
    },
    hit(m, _i, hard, s) {
      if (hard <= 1.5) return
      m.hit = Math.min(1, hard / 7)
      honk(m, s, where(m).f.o)
      m.blink = 160
    },
    hears: 40,
    heard(m, s) { honk(m, s, where(m).f.o) },
    draw(m, sink, s, shot) {
      const { f } = where(m)
      const far = Math.hypot(f.o[0] - shot.at[0], f.o[2] - shot.at[2])
      if (far > 330) return
      oldCar(sink, f, { turn: m.turn, honk: m.honk, hit: m.hit, tired: m.free ? 0.42 : m.why === 'bus' ? 0.5 : 0.28, live: lives(s, m) })
      if (far > 90) return
      lights(sink, s.tick, m)
      function lights(k: Sink, tick: number, c: CarMe): void {
        const on = c.blink > 0 && tick % 30 < 15
        // It indicates to the side it is going to; when it waits, to both.
        for (const side of [-1, 1]) for (const x of [-2.95, 2.95]) {
          const lit = on && (c.stop > 0 || side === c.way)
          puff(k, at(f, [x, 0.96, side * 1.36]), [0.07, 0.085, 0.1], lit ? hex(0xffd23a) : orange, 10, lit ? STUFF.glow : 1)
        }
        // Its door, for whoever wants to get on.
        if (c.why !== 'bus') return
        const u = Math.min(1, (300 - c.stop) / 30, c.stop / 30)
        const hinge = at(f, [0.9, 0.62, c.way * 1.46], c.way * u * 1.15)
        tinDoor(k, hinge)
      }
    },
  }
  const honk = (m: CarMe, s: Parameters<Actor<CarMe>['step']>[1], o: V3): void => {
    m.honk = 1
    say(s, 'honk', 2, o, 0.8, CAR)
  }
  site.actor(me)

  /** It keeps every traffic rule and is after him: it indicates, honks, and throws him over its roof. */
  function hunt(m: CarMe, s: State, w: World): void {
    const p = along(m.s, m.side)
    const him = s.fall?.him.at ?? s.ride.at
    const c = (m.free ??= { at: [p.x, m.y, p.z], yaw: m.yaw, v: m.v, rest: 0 })
    let far = Math.hypot(him[0] - c.at[0], him[2] - c.at[2])
    // It never takes long to find him: round the next bend it comes towards him.
    if (far > 90) {
      const a = s.ride.yaw + (s.tick % 2 ? 0.16 : -0.16)
      const [x, z] = [him[0] + Math.cos(a) * 62, him[2] - Math.sin(a) * 62]
      const y = w.solid.under(x, him[1] + 12, z)?.y
      if (y !== undefined && y > 0.3) [c.at, c.yaw, far] = [[x, y, z], a + Math.PI, 62]
    }
    m.honk = Math.max(0, m.honk - 1 / 14)
    m.hit = Math.max(0, m.hit - 1 / 20)
    m.blink = 60
    c.rest = Math.max(0, c.rest - 1)
    const off = Math.atan2(Math.sin(Math.atan2(c.at[2] - him[2], him[0] - c.at[0]) - c.yaw), Math.cos(Math.atan2(c.at[2] - him[2], him[0] - c.at[0]) - c.yaw))
    m.way = off < 0 ? 1 : -1
    // After it has had him it waits politely until he is up again.
    const want = c.rest || s.fall ? 0 : Math.abs(off) > 0.8 ? 5 : 13
    c.v += Math.max(-0.3, Math.min(0.12, want - c.v))
    c.yaw += Math.max(-0.035, Math.min(0.035, off * 0.09)) * Math.min(1, c.v / 4)
    m.turn += c.v / 60 / 0.67
    const [x, z] = [c.at[0] + Math.cos(c.yaw) * c.v / 60, c.at[2] - Math.sin(c.yaw) * c.v / 60]
    const y = w.solid.under(x, c.at[1] + 2.2, z)?.y ?? c.at[1]
    c.at = [x, c.at[1] + Math.max(-0.2, Math.min(0.2, Math.max(y, 0.1) - c.at[1])), z]
    if (far < 20 && s.tick % 50 === 0) honk(m, s, c.at)
    const r = s.ride
    if (far > 4 || c.v < 5 || s.fall || c.rest || r.kind !== 'wheel' || r.at[1] > c.at[1] + 1.6) return
    // Each time it waits longer for him; and over its roof he goes on the way he was going. It had turned him round every time, and whoever only held W never left the
    // first plate (2026-12-29).
    c.hits = (c.hits ?? 0) + 1
    c.rest = Math.min(900, 60 + 150 * c.hits)
    m.hit = 1
    r.at = [r.at[0], c.at[1] + 2.9, r.at[2]]
    Object.assign(r, { v: Math.max(5, Math.abs(r.v)), vy: 8.5, air: 1, help: 30 })
    say(s, 'crash', 4, c.at, 1, CAR)
  }
}
/** Where it is and how fast, on the ring or off it. */
function where(m: CarMe): { f: Frame; speed: number } {
  if (m.free) return { f: turned(m.free.at, m.free.yaw), speed: m.free.v }
  const p = along(m.s, m.side)
  return { f: turned([p.x, m.y, p.z], m.yaw), speed: m.v }
}
