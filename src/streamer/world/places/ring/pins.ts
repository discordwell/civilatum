import { add, dice } from '../../../deadwatch/ending/mesh'
import { cheer } from '../../isle/finds'
import { whatFor } from '../../isle/whatfor'
import { say } from '../../ride'
import { PIN } from '../../ride/things'
import { about } from '../../ride/turns'
import type { Actor, Loose, LooseKind, Site, State, V3, World } from '../../types'
import { along } from './road'

// At the foot of the long hill, on the outer half of the road: ten pins, twice as high as he is. In the middle and fast it is
// all ten, or nine: then the last one totters for two seconds and makes up its mind. Squeak at it, and it falls.

const APEX = 826, SIDE = -4.2, ROW = 2.1, GAP = 2.4
const TEN: LooseKind = { ...PIN, id: 'ring pin', mass: 0.07, back: 30 }

interface PinsMe {
  /** The tick of the first hit, 0 while all ten stand; how fast he was; and the tick at which the tenth lay down. */
  hit: number
  v: number
  strike: number
  /** Which ones go over when, and with what speed. */
  plan: { i: number; at: number; v: V3 }[]
  /** The one that cannot make up its mind (-1 none), and since when. */
  totters: number
  since: number
}

export function pins(site: Site): void {
  const spots: { x: number; z: number; row: number; off: number }[] = []
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) {
    const off = (i - row / 2) * GAP
    const p = along(APEX + row * ROW, SIDE + off)
    spots.push({ x: p.x, z: p.z, row, off })
    site.loose(TEN, p.x, p.z, {})
  }
  const mid = along(APEX, SIDE)
  const [fx, fz] = [Math.cos(mid.yaw), -Math.sin(mid.yaw)]
  const y = site.land(mid.x, mid.z)
  const centre: V3 = [mid.x + fx * 3.2, y, mid.z + fz * 3.2]
  let from = -1
  const stands = ({ q }: Loose): boolean => 1 - 2 * (q[0] * q[0] + q[2] * q[2]) > 0.8
  const entry = (s: State, w: World, i: number): Loose => {
    let l = s.loose.find((e) => e.i === i)
    if (!l) s.loose.push(l = { i, at: w.loose[i].at, q: w.loose[i].q, v: [0, 0, 0], w: [0, 0, 0], quiet: 0 })
    return l
  }
  /** Who falls: those on his line by themselves, the others by those, the more the nearer he came to the middle. */
  const plan = (me: PinsMe, s: State): void => {
    const r = s.ride
    const [dx, dz] = [r.at[0] - mid.x, r.at[2] - mid.z]
    const [ahead, aside] = [dx * fx + dz * fz, -dx * fz + dz * fx]
    const go = Math.cos(r.yaw - mid.yaw) * r.v
    me.hit = s.tick
    me.v = Math.abs(r.v)
    const roll = (n: number): number => dice(s.tick * 3 + n * 17)
    const good = Math.abs(go) * Math.max(0, 1 - Math.abs(aside) / 3.6)
    // One is left over every second time, in one of the back corners.
    const spared = good > 5.4 ? (roll(1) < 0.5 ? (roll(2) < 0.5 ? 6 : 9) : -1) : -2
    spots.forEach((p, k) => {
      const near = Math.abs(p.off - aside)
      const falls = near < 0.95 || (spared !== -2 ? k !== spared : near < 1.4 + good * 0.45 && roll(k + 5) < 0.8)
      if (!falls) return
      const wait = Math.max(0, (p.row * ROW - ahead * Math.sign(go || 1)) / Math.max(4, Math.abs(go))) * 40 + near * 5
      const push = Math.min(12, Math.abs(go)) * (near < 0.95 ? 0.95 : 0.5)
      const side = (Math.sign(p.off - aside) || 1) * (1.5 + roll(k + 20) * 3)
      const up = near < 0.95 ? 3.5 + roll(k + 30) * 4 : 0.8 + roll(k + 30) * 1.6
      const f = Math.sign(go || 1) * push
      me.plan.push({ i: from + k, at: s.tick + Math.round(wait), v: [fx * f - fz * side, up, fz * f + fx * side] })
    })
    if (spared >= 0) {
      me.totters = from + spared
      me.since = s.tick + 34
    }
  }
  const me: Actor<PinsMe> = {
    id: 'pins', at: centre, wakes: 150, seen: 150,
    begin: () => ({ hit: 0, v: 0, strike: 0, plan: [], totters: -1, since: 0 }),
    step(m, s, w) {
      if (from < 0) from = w.loose.findIndex((l) => l.kind === TEN)
      const r = s.ride
      if (!m.hit) {
        const [dx, dz] = [r.at[0] - centre[0], r.at[2] - centre[2]]
        const [ahead, aside] = [dx * fx + dz * fz, -dx * fz + dz * fx]
        const half = 1.4 + (ahead + 3.2) * 0.55
        if (s.fall || Math.abs(r.v) < 5 || Math.abs(r.at[1] - y) > 2 || ahead < -4.4 || ahead > 4.6 || Math.abs(aside) > half) return
        plan(m, s)
        return say(s, 'pins', 3, centre, Math.min(1, m.v / 12))
      }
      // He goes through them like a cannonball.
      if (s.tick - m.hit < 34 && !s.fall) r.v = Math.sign(r.v || 1) * Math.max(Math.abs(r.v), m.v * 0.85)
      for (const p of m.plan) if (p.at === s.tick) {
        const l = entry(s, w, p.i)
        const turn = 0.55 + dice(p.i + s.tick) * 0.7
        Object.assign(l, { v: p.v, w: [p.v[2] * turn, (dice(p.i * 3) - 0.5) * 6, -p.v[0] * turn], quiet: 0 })
        say(s, 'knock', 2, l.at, Math.min(1, Math.hypot(...p.v) / 9), 'pin')
      }
      // One that only slid gets another push.
      for (const p of m.plan) if (s.tick === p.at + 26 || s.tick === p.at + 44) {
        const l = entry(s, w, p.i)
        if (stands(l)) Object.assign(l, { w: [fz * 4.6 + 1, 0, -fx * 4.6], v: [l.v[0] + fx, 1.4, l.v[2] + fz], quiet: 0 })
      }
      if (m.totters >= 0) totter(m, s, w)
      if (!m.strike && m.totters < 0 && s.tick - m.hit === 74 && spots.every((_, k) => !stands(entry(s, w, from + k)))) {
        m.strike = s.tick
        say(s, 'strike', 5, add(centre, [0, 1, 0], 2), 1, 'pins')
      }
      const there = s.loose.some((l) => l.i >= from && l.i < from + 10)
      if (!there && s.tick - m.hit > 200) Object.assign(m, { hit: 0, strike: 0, plan: [], totters: -1, since: 0 })
    },
    draw(m, sink, s, shot) {
      if (!m.strike) return
      cheer(sink, s, shot, (s.tick - m.strike) / 110, m.strike, 6, 50)
      whatFor(sink, s, shot, 'all ten', (s.tick - m.strike) / 110)
    },
  }
  const totter = (m: PinsMe, s: State, w: World): void => {
    const t = (s.tick - m.since) / 60
    if (t < 0) return
    const l = entry(s, w, m.totters)
    if (t === 0) say(s, 'totter', 2, l.at, 1, 'pin')
    const loud = s.input.squeak && Math.hypot(s.ride.at[0] - centre[0], s.ride.at[2] - centre[2]) < 30
    if (t < 2.4 && !loud) {
      // Round and round on the edge of its foot, further and further, and then it thinks better of it.
      const a = 0.27 * Math.min(1, t * 1.6) * (t > 1.9 ? (2.4 - t) / 0.5 : 1)
      const way = t * 5.4
      l.q = about([Math.cos(way), 0, Math.sin(way)], a)
      l.at = add(w.loose[l.i].at, [0, 1, 0], Math.sin(a) * TEN.half[0])
      l.quiet = 1e6
      return
    }
    if (loud) {
      // That was too much for it.
      Object.assign(l, { v: [fx * 1.6, 1.2, fz * 1.6], w: [fz * 2.4, 0, -fx * 2.4], quiet: 0 })
      m.plan.push({ i: l.i, at: s.tick, v: [0, 0, 0] })
      m.hit = s.tick - 20
    } else Object.assign(l, { at: w.loose[l.i].at, q: w.loose[l.i].q, quiet: 0 })
    m.totters = -1
  }
  site.actor(me)
  const p = along(730)
  site.spot('hill', p.x, p.z, p.yaw)
}
