import { add, atIn, clamp, Sink, stamp, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { ease, wrap } from '../../../roll/math'
import { say } from '../../ride/moments'
import { bittenSun, sun as wholeSun } from '../../things/card'
import type { Actor, Body, Car, State, V3 } from '../../types'
import { LANE, LANES, PLATE, turnOf } from './lanes'
import { front, pen, string, PEN } from './paper'
import type { Plan } from './plan'

// The SUN: a disc of cardboard, nine metres across, on a string. It has hung over the start since the first round. In some
// rounds the string snaps, and it rolls after him through all three lanes.

export const SUN = 'sun'
const R = 4.5, HANGS: V3 = [-41, PLATE.top + 10.6, 277.5], G = 20, DT = 1 / 60
const SPEED = { first: 11, more: 0.5, room: 6.4 }

export interface SunNow {
  how: 'hangs' | 'falls' | 'rolls' | 'goes' | 'gone'
  since: number
  /** The middle of the disc, how fast up, and how far along the way it has come. */
  at: [number, number, number]
  vy: number
  along: number
  aside: number
  yaw: number
  turn: number
  v: number
  bitten: boolean
}

// ---- the way it takes: down the middle of the lanes, and round the turns

const WAY: V3[] = (() => {
  const rough: V3[] = LANES.flatMap((l, i): V3[] => {
    const t = turnOf(i)
    const out = [l.at(i ? 14 : 14, 0), l.at(98, 0)]
    return i < 2 ? [...out, l.at(106, 5 * t), l.at(109, 14.5 * t), l.at(106, 24 * t)] : [...out, l.at(LANE.long + 26, 0)]
  })
  return rough.slice(1).flatMap((b, k): V3[] => {
    const a = rough[k]!, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2])))
    return Array.from({ length: n }, (_, m): V3 => [a[0] + ((b[0] - a[0]) * m) / n, a[1], a[2] + ((b[2] - a[2]) * m) / n])
  })
})()
/** How far along it a point is, near where it was before. */
function nearest(p: V3, from: number, to: number): number {
  let [best, d] = [from, Infinity]
  for (let i = Math.max(0, Math.floor(from)); i < Math.min(WAY.length, to); i++) {
    const e = Math.hypot(WAY[i]![0] - p[0], WAY[i]![2] - p[2])
    if (e < d) [d, best] = [e, i]
  }
  return best
}
const pointAt = (along: number): { at: V3; yaw: number } => {
  const i = clamp(Math.floor(along), 0, WAY.length - 2)
  const [a, b] = [WAY[i]!, WAY[Math.min(WAY.length - 1, i + 3)]!]
  const u = along - i, c = WAY[i + 1]!
  return { at: [a[0] + (c[0] - a[0]) * u, a[1], a[2] + (c[2] - a[2]) * u], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) }
}

/** Where on its way the shark waits for it. */
const POOL = (plan: Plan): number | null => {
  const p = plan.pools[0]
  return p ? nearest(LANES[p.lane]!.at(52, 0), 0, WAY.length) : null
}

export interface Prey {
  /** He may be caught now; he holds the pedal down; he has something else to look at, and it waits to one side; it may go past. */
  open: boolean
  runs: boolean
  busy: boolean
  won: boolean
  /** Ticks since he set off, or null. */
  off: number | null
}
/** `caught` is told once for each time it gets him. */
export const sunActor = (plan: Plan, prey: (s: State) => Prey, caught: (s: State) => void, over: (s: State) => void): Actor<SunNow> => ({
  id: SUN, at: [PLATE.x, PLATE.top, PLATE.z], wakes: 400, seen: 400,
  begin: () => ({ how: 'hangs', since: 0, at: [...HANGS], vy: 0, along: 0, aside: 0, yaw: Math.PI, turn: 0, v: 0, bitten: false }),
  step(me, s) {
    if (!plan.sun || me.how === 'gone') return
    const he = prey(s), t = s.tick - me.since
    const enter = (how: SunNow['how']) => Object.assign(me, { how, since: s.tick })
    const land = PLATE.top + R
    switch (me.how) {
      case 'hangs':
        if (he.off === null || he.off < 20) return
        enter('falls')
        say(s, 'plink', 3, me.at)
        return
      case 'falls': {
        me.vy -= G * DT
        me.at[1] += me.vy * DT
        // It turns its face along the lane while it comes down.
        me.yaw += wrap(Math.PI / 2 - me.yaw) * 0.06
        if (me.at[1] < land) {
          me.at[1] = land
          if (me.vy < -3) say(s, 'thud', 2, me.at, clamp(-me.vy / 16))
          me.vy = me.vy < -4 ? -me.vy * 0.42 : 0
        }
        // It waits until he is past, and the eye with him.
        if (t < 80 || s.ride.at[0] < me.at[0] + 14) return
        enter('rolls')
        me.along = nearest(me.at, 0, 60)
        me.aside = 11
        return
      }
      case 'rolls': {
        const car = s.ride as Car
        const his = nearest(s.fall?.him.at ?? car.at, me.along - 20, me.along + 75)
        const lane = me.along > 260 ? 2 : me.along > 125 ? 1 : 0
        // Never nearer than that to somebody who keeps his foot down.
        const room = his - me.along - R
        const want = SPEED.first + SPEED.more * lane + clamp((room - 24) * 0.35, 0, 7)
        me.v += (Math.min(want, he.runs || !he.open ? Math.max(0, (room - (he.busy ? 13 : SPEED.room)) * 1.6 + Math.max(0, car.v)) : want) - me.v) * 0.09
        me.along = Math.min(WAY.length - 30, me.along + me.v * DT)
        me.turn += (me.v * DT) / R
        // Straight after him, as far as the lane is wide.
        const p = pointAt(me.along)
        const right: V3 = [Math.sin(p.yaw), 0, Math.cos(p.yaw)]
        const off = clamp((car.at[0] - p.at[0]) * right[0] + (car.at[2] - p.at[2]) * right[2], -8, 8)
        me.aside += clamp((he.busy ? 7.5 : off) - me.aside, -5 * DT, 5 * DT)
        const last = me.at[1]
        me.vy -= G * DT
        me.at[1] = last + me.vy * DT
        if (me.at[1] < land) {
          me.at[1] = land
          me.vy = me.vy < -4 ? -me.vy * 0.4 : 0
        }
        // A wedge is missing: once a turn it drops.
        if (me.bitten && me.v > 2 && Math.floor(me.turn / (2 * Math.PI)) !== Math.floor((me.turn - (me.v * DT) / R) / (2 * Math.PI))) {
          me.vy = 2.4
          say(s, 'fwump', 1, me.at, 0.6)
        }
        me.at[0] = p.at[0] + right[0] * me.aside
        me.at[2] = p.at[2] + right[2] * me.aside
        me.yaw = wrap(me.yaw + clamp(wrap(p.yaw + Math.PI / 2 - me.yaw), -3 * DT, 3 * DT))
        const pool = POOL(plan)
        if (!me.bitten && pool !== null && me.along > pool) {
          me.bitten = true
          me.vy = 5
          say(s, 'nom', 4, me.at, 1, 'sun')
        }
        if (he.won) return void enter('goes')
        if (he.open && Math.hypot(car.at[0] - me.at[0], car.at[2] - me.at[2]) < R + 1.6 && !car.air) {
          caught(s)
          me.along = Math.max(8, me.along - 25)
          me.vy = 9
          me.v = 0
          say(s, 'caught', 4, car.at)
        }
        return
      }
      case 'goes': {
        // Past him, slowly, and over the edge. It is very tired.
        me.v += ((me.along > WAY.length - 34 ? 9 : 14) - me.v) * 0.03
        me.along = Math.min(WAY.length - 2, me.along + me.v * DT)
        me.turn += (me.v * DT) / R
        const p = pointAt(me.along)
        me.aside += (7 - me.aside) * 0.03
        me.at[0] = p.at[0] + Math.sin(p.yaw) * me.aside
        me.at[2] = p.at[2] + Math.cos(p.yaw) * me.aside
        me.yaw = p.yaw + Math.PI / 2
        if (me.at[0] > PLATE.rx + 0.5) {
          me.vy -= G * 0.45 * DT
          me.at[1] += me.vy * DT
        } else me.at[1] += (land - me.at[1]) * 0.2
        if (me.at[1] < PLATE.top - 9) {
          enter('gone')
          say(s, 'tsss', 4, me.at)
          over(s)
        }
      }
    }
  },
  /** What lies in its way flies. For the car the rules have a word of their own. */
  body(me): readonly Body[] {
    if (me.how !== 'rolls' && me.how !== 'goes') return []
    const f = turned([me.at[0], me.at[1] - 1.5, me.at[2]], me.yaw)
    const p = pointAt(me.along)
    return [{ shape: 'box', f, half: [0.5, 2.8, 3.2], floor: 'card', v: [Math.cos(p.yaw) * me.v, 0, -Math.sin(p.yaw) * me.v] }]
  },
  draw(me, sink) {
    if (me.how === 'gone') return
    const part = drawn(me.bitten, me.how === 'hangs')
    // Its face to whoever looks at it from the side it hangs or rolls on; the disc turns about its middle.
    const f: Frame = turned(me.at, me.yaw)
    const g = turned([0, 0, 0], 0, me.how === 'hangs' ? 0 : me.turn, 0)
    const h: Frame = { o: me.at, x: f.x, y: atIn({ ...f, o: [0, 0, 0] }, g.y), z: atIn({ ...f, o: [0, 0, 0] }, g.z) }
    stamp(sink, part, { ...h, o: add(me.at, h.y, -R) })
    if (me.how === 'hangs') string(sink, add(me.at, [0, 1, 0], R - 0.4), add(me.at, [0, 1, 0], 70), 0.08, PEN)
  },
})

const parts = new Map<string, Sink>()
/** With its name on both sides. */
function drawn(bitten: boolean, whole: boolean): Sink {
  const name = `${bitten} ${whole}`
  let s = parts.get(name)
  if (s) return s
  parts.set(name, (s = new Sink()))
  ;(bitten ? bittenSun : whole ? wholeSun : { draw: (m: Sink) => cutString(m) }).draw(s)
  const f = turned([0, R, 0], 0)
  for (const side of [front(f, -0.2, 0, 0.27), { ...front(f, 0, 0, 0.27), o: add(f.o, f.x, -0.14), x: f.z, z: [-f.x[0], -f.x[1], -f.x[2]] as V3 }])
    pen(s, side, 'SUN', { high: 2.1, seed: 5, fat: 0.62 })
  return s
}
/** Without the string it hung on: everything over its topmost ray. */
function cutString(m: Sink): void {
  const all = new Sink()
  wholeSun.draw(all)
  for (let i = 0; i < all.n; i += 30) {
    if (Math.max(all.data[i + 1]!, all.data[i + 11]!, all.data[i + 21]!) > 9.05) continue
    m.room(3)
    m.data.set(all.data.subarray(i, i + 30), m.n)
    m.n += 30
  }
}

/** Where its light comes from while it rolls: from behind him, low. */
export function lowSun(me: SunNow): V3 {
  const { yaw } = pointAt(clamp(me.along + 12, 0, WAY.length - 3))
  return [-Math.cos(yaw), 0.42, Math.sin(yaw) + 0.25]
}
/** How far down it has come, for the light: 0 it hangs there at noon, 1 it is on the ground behind him. */
export const evening = (me: SunNow | undefined, tick: number): number =>
  !me || me.how === 'hangs' ? 0 : me.how === 'falls' ? ease((tick - me.since) / 70) : me.how === 'gone' ? 1 - ease((tick - me.since) / 40) : 1
